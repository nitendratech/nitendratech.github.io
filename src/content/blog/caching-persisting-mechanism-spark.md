---
title: "Caching and Persisting Mechanism in Spark"
description: "How Spark's cache() and persist() operations store RDDs for reuse in later stages, and the persistence storage levels from MEMORY_ONLY to DISK_ONLY, with guidance on when caching helps and when it hurts."
pubDate: 2019-10-01
author: "nitendratech"
updatedDate: 2026-12-08
category: "Data Engineering"
subcategory: "Spark"
draft: false
tags: ["apache-spark", "caching", "distributed-systems", "batch-processing"]
image: "/images/featured/caching-persisting-mechanism-spark.jpg"
imageAlt: "Caching and Persisting Mechanism in Spark"
---

Caching and persistence are optimization techniques for iterative and interactive [Apache Spark](/blog/apache-spark/) computations. A Spark job builds a lineage of transformations, and by default Spark recomputes that lineage every time an action needs the data. When the same intermediate result feeds several actions, recomputation wastes cluster time. Caching stores the intermediate partitions so later stages read them directly instead of replaying the transformations that produced them.

## Cache and Persist

Spark exposes two operations for marking data for reuse. The `cache()` operation stores the dataset with a default storage level. The `persist()` operation does the same work but lets the developer choose the storage level explicitly. For RDDs, the default level is `MEMORY_ONLY`. For DataFrames and Datasets, the default is `MEMORY_AND_DISK`, because the structured APIs can spill partitions to disk when memory runs short rather than dropping them.

Calling either operation marks each partition for storage on the executor that computes it. The marking itself is lazy. Nothing is materialized until an action triggers computation, at which point Spark stores the partitions as it produces them. A common consequence is that the first action after a [cache](/blog/cache/) call still pays the full computation cost, and only subsequent actions benefit. Engineers who measure a single action and see no improvement often conclude incorrectly that caching does not work.

If an executor does not have enough memory to hold a partition under a memory-only level, Spark does not fail the job. It simply does not store that partition, and it recomputes the partition from lineage when a later stage needs it. This behavior makes caching safe to apply, but it also means a cache that does not fit delivers partial benefit at best. The Spark web UI storage tab shows which partitions are actually cached, and checking it is the fastest way to confirm that a cache call achieved its purpose.

```python
from pyspark.sql import SparkSession

spark = SparkSession.builder.appName("cache-example").getOrCreate()

orders = spark.read.parquet("s3://example-bucket/orders/")
enriched = orders.filter("status = 'COMPLETED'").cache()

# First action materializes the cache.
print(enriched.count())

# Later actions reuse the stored partitions.
enriched.groupBy("region").sum("amount").show()
enriched.groupBy("channel").sum("amount").show()

enriched.unpersist()
```

## Storage Levels

Spark provides a set of storage levels that trade memory consumption against CPU cost and fault tolerance. The levels differ along four dimensions: whether partitions live in memory, on disk, or both; whether they are stored as deserialized objects or as serialized bytes; whether each partition is replicated to a second executor; and whether storage uses JVM heap or off-heap memory.

| Storage level | Where partitions live | Form |
| --- | --- | --- |
| `MEMORY_ONLY` | Executor memory | Deserialized objects |
| `MEMORY_AND_DISK` | Memory, spilling to disk | Deserialized objects |
| `MEMORY_ONLY_SER` | Executor memory | Serialized bytes |
| `MEMORY_AND_DISK_SER` | Memory, spilling to disk | Serialized bytes |
| `DISK_ONLY` | Local disk | Serialized bytes |
| `OFF_HEAP` | Off-heap memory | Serialized bytes |

### MEMORY_ONLY

Under `MEMORY_ONLY`, Spark stores each partition as deserialized Java objects in the executor JVM heap. Access is fast because no deserialization step stands between the stored data and the next transformation. The cost is space. Deserialized objects carry per-object overhead, so this level consumes the most memory of the available options. When a partition does not fit, Spark recomputes it on demand rather than spilling it.

### MEMORY_AND_DISK

Under `MEMORY_AND_DISK`, partitions that fit stay in memory as deserialized objects, and partitions that do not fit are written to the executor's local disk. Reading a spilled partition costs disk I/O, but it still avoids replaying the full lineage, which is usually the more expensive path when the lineage includes shuffles or expensive joins. This level is the default for DataFrames and Datasets for exactly that reason: it degrades gracefully instead of dropping data.

### Serialized Levels

The serialized levels, `MEMORY_ONLY_SER` and `MEMORY_AND_DISK_SER`, store partitions as serialized byte arrays. Serialization makes each partition considerably smaller, so more of the dataset fits in the same memory budget. The trade-off is CPU time spent serializing on write and deserializing on every read. These levels suit large datasets that are reused a moderate number of times, where memory pressure is the binding constraint and CPU headroom exists. For RDDs of custom objects, the choice of serializer matters, and Kryo generally produces smaller and faster output than Java serialization when it is configured for the classes involved.

### DISK_ONLY and OFF_HEAP

`DISK_ONLY` stores partitions only on local disk. It helps when recomputation is very expensive but memory must stay free for shuffle and execution, for example when a wide join follows the cached stage. `OFF_HEAP` stores serialized partitions in off-heap memory managed outside the JVM heap, which reduces garbage-collection pressure. Off-heap storage requires the corresponding Spark memory configuration to be enabled, so it is a deliberate platform decision rather than a per-job default.

```python
from pyspark import StorageLevel

# Explicit level for an RDD that is large but reused several times.
rdd = spark.sparkContext.textFile("s3://example-bucket/events/")
filtered = rdd.filter(lambda line: "ERROR" in line)
filtered.persist(StorageLevel.MEMORY_AND_DISK_SER)

print(filtered.count())
print(filtered.take(5))
filtered.unpersist()
```

## When Caching Helps

Caching pays off when three conditions hold together. The dataset is reused by more than one action or by an iterative algorithm, the computation that produces it is expensive relative to reading it from storage, and the dataset fits comfortably in the storage tier chosen for it. Iterative machine learning algorithms are the classic case, because each iteration scans the same training data. Interactive analysis is another, because an analyst runs many queries against one prepared dataset. A pipeline that branches into several aggregations from one cleaned intermediate result is a third.

## Interaction With Execution Memory

Cached partitions compete with the memory Spark needs for shuffles, joins, sorts, and aggregations. Spark manages this through unified memory management, where storage and execution share a region of the executor heap and can borrow from each other within limits. Execution can evict cached blocks when it needs room, which protects the job from failing but silently discards the benefit the cache was supposed to provide. A job that caches aggressively and then runs a large shuffle join often spends its time evicting and recomputing the very data it stored.

## Common Pitfalls

Several mistakes recur in production Spark code. Each one is easy to make and each one has a straightforward correction.

- Caching before filtering, which stores rows and columns the job never uses.
- Caching a dataset that only one action consumes, which adds storage overhead with no reuse benefit.
- Forgetting that caching is lazy, then measuring the first action and concluding the cache had no effect.
- Choosing a memory-only level for a dataset that does not fit, which leads to repeated recomputation of the partitions that were dropped.
- Never calling `unpersist()`, which leaves cached blocks occupying executor memory for the rest of the application.
- Caching inside a loop without releasing the previous iteration, which accumulates a new cached dataset on every pass.

## Where This Fits in Production Pipelines

In production data engineering, caching is a targeted tool rather than a default. Batch pipelines that read, transform, and write in a single pass rarely need it, because each intermediate result has exactly one consumer. Pipelines that fan out into multiple outputs, quality checks that scan a prepared dataset several times, and iterative model training are where persistence earns its place. Even there, materializing an intermediate result to durable storage is sometimes the better engineering choice, because it survives application restarts, supports debugging, and decouples pipeline stages. The decision between caching in memory and writing to a table is a decision about reuse distance: minutes within one application favor cache, while hours across applications favor storage.

## Related Reading

- [Spark Tutorials](/blog/spark-tutorials/) — An index of Apache Spark tutorials — basic concepts like Spark Streaming, Spark SQL, and cluster managers, plus advanced topics like RDDs, caching…
- [Caching and CDNs Interview Questions and Answers](/blog/caching-and-cdns-for-system-design-interview-questions/) — Interview questions and answers on caching and CDNs — distributed cache design, eviction, stampede, consistency, and CDN failure modes.
- [Caching and CDNs: Distributed Cache, Eviction, and Content Delivery](/blog/caching-and-cdns-for-system-design/) — How distributed caches and CDNs work, when data goes stale, and how to design caching that survives real traffic — with data engineering examples.
- [Apache Hive 3 Architecture](/blog/apache-hive-3-architecture/) — The architectural changes in Apache Hive 3 — the move from MapReduce to Apache Tez as the default execution engine, security and ACID transaction…

## Key Takeaways

- Caching stores computed partitions so later actions avoid replaying the lineage that produced them.
- `cache()` uses a default storage level, while `persist()` lets the developer choose the level explicitly.
- The default level is `MEMORY_ONLY` for RDDs and `MEMORY_AND_DISK` for DataFrames and Datasets.
- Serialized levels save memory at the cost of CPU, disk levels trade speed for capacity, and replicated levels trade space for fault tolerance.
- Caching is lazy, so the first action materializes the data and later actions receive the benefit.
- Cache small, filtered, frequently reused datasets, release them with `unpersist()`, and verify the result in the Spark web UI.

## Resources

- Apache Spark Programming Guide, RDD Persistence — https://spark.apache.org/docs/latest/rdd-programming-guide.html#rdd-persistence
- Apache Spark SQL Guide, Caching Data In Memory — https://spark.apache.org/docs/latest/sql-programming-guide.html#caching-data-in-memory
- Apache Spark Configuration, Memory Management — https://spark.apache.org/docs/latest/configuration.html#memory-management
- Apache Spark Tuning Guide — https://spark.apache.org/docs/latest/tuning.html
