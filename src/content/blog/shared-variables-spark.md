---
title: "What is  Spark Shared Variables?"
description: "What Spark shared variables are and how broadcast variables and accumulators let tasks share data across nodes in parallel operations."
pubDate: 2017-09-05
author: "nitendratech"
updatedDate: 2026-12-08
category: "Data Engineering"
subcategory: "Spark"
draft: false
tags: ["apache-spark", "distributed-systems", "batch-processing"]
image: "/images/featured/shared-variables-spark.jpg"
imageAlt: "What is  Spark Shared Variables?"
---

Shared variables are an abstraction in [Apache Spark](/blog/apache-spark/) which is used in parallel operations in different nodes. When Spark runs a function in parallel as a set of tasks on different nodes, it ships a copy of each variable used in the function to each task. Sometimes, a variable needs to be shared across tasks, or between tasks and the driver program.

Spark supports two types of shared variables: broadcast variables and accumulators.

## Broadcast Variables

A broadcast variable is used to cache a value in memory on all nodes. It is serialized and sent to each executor, where it is cached so that later tasks can access it if needed.

Broadcast variables play a similar role to distributed caches in MapReduce. In Spark, the broadcasted variable is first stored in memory and spilled to disk only when memory is exhausted. It is created by passing the variable to be broadcast to the `broadcast()` method on Spark Context.

A broadcast variable is read-only after creation. Tasks can read its value, but they cannot change it. That immutability is what makes broadcasting safe across thousands of parallel tasks. No task can corrupt the shared copy for the others, and no locking or coordination is required at read time. If the value must change, the driver creates a new broadcast variable and destroys the old one.

### How Broadcast Distribution Works

Spark distributes broadcast variables with a peer-to-peer protocol called TorrentBroadcast. The driver splits the serialized value into blocks and sends different blocks to different executors. Executors then exchange blocks with each other, much like a BitTorrent download. This design avoids the bottleneck of the driver sending a full copy to every executor one at a time. Distribution time grows slowly as the cluster grows, because each new executor also becomes a source for the remaining blocks.

### Broadcast Joins and Lookup Tables

The most common production use of broadcast variables is the lookup join. A small dimension table, such as a country code mapping, is broadcast to every executor. Each task then joins its partition of the large fact table against the local copy without any shuffle. A shuffle join would move the large table across the network and sort it by key. A broadcast join moves only the small table once per executor and keeps the large table in place.

## Accumulator Variables

Accumulators are variables that can be added through associative operations. They are variables that are only "added" to, such as counters and sums. It is a shared variable that tasks can only add to, like counters in MapReduce. After a job has been completed, the accumulator's final value can be retrieved from the driver program.

Spark natively supports accumulators for numeric value types and standard mutable collections. A numeric accumulator holds a sum or a count. A collection accumulator gathers values into a list or set on the driver. Both share the same contract: tasks add, the driver reads, and no task ever reads the current value.

### Creating and Reading Accumulators

The driver creates an accumulator with `sc.accumulator()` for a numeric value, `sc.longAccumulator()` for a long counter, or a custom subclass of `AccumulatorV2` for a specialized type. A custom accumulator defines how values merge, how the accumulator resets, and how it copies itself. A task adds to the accumulator with the `add` method inside a transformation or action. The driver reads the final value with the `value` property, but only after the job completes. Reading the value from inside a task returns the local partial value, not the global total.

Aggregations such as `aggregateByKey()` and `combineByKey()` are transformations, not accumulators. They compute per-key results inside the RDD itself and return a new RDD. They do not write to a shared variable, and they do not expose a counter to the driver.

### The Double-Counting Failure Mode

Accumulators have one failure mode that catches production pipelines by surprise. Spark may retry a task after a failure, a speculative execution, or a stage recomputation. A retried task runs its accumulator updates again, and the accumulator counts the same records twice. A counter that should read 1,000 can read 1,400 after retries, and the driver has no way to tell which increments came from the failed attempt.

This behavior makes accumulators unsuitable for exact accounting. A billing total, a financial sum, or any number that must be exactly right should be computed from the RDD itself, not from an accumulator. Accumulators are safe for approximate diagnostics, data quality counters, and debugging signals, where a small overcount does not change the decision. The rule is simple: use accumulators to observe a job, never to produce its output.

## Choosing Between the Two

Broadcast variables and accumulators solve opposite problems, and the table below summarizes the split.

| Aspect | Broadcast variable | Accumulator |
| --- | --- | --- |
| Direction | Driver to tasks | Tasks to driver |
| Mutability | Read-only for tasks | Tasks can only add |
| Read by | Any task, any time | Driver, after the job completes |
| Best use | Lookup tables, models, configuration | Counters, sums, diagnostics |
| Main risk | Broadcasting a value that is too large | Double-counting after task retries |

## Related Reading

- [Spark Tutorials](/blog/spark-tutorials/) — An index of Apache Spark tutorials — basic concepts like Spark Streaming, Spark SQL, and cluster managers, plus advanced topics like RDDs, caching…
- [Top and Essential Apache Spark Interview Questions](/blog/apache-spark-interview-questions/) — Essential Apache Spark interview questions and answers — what Spark is, RDDs, transformations and actions, Spark Core and Spark SQL, cluster…
- [What is Parallelism in Apache Spark?](/blog/parallelism-apache-spark/) — What parallelism means in Apache Spark — splitting data into partitions processed concurrently across cluster nodes via RDDs — and its advantages:…
- [Data Types and Variables in R](/blog/data-types-variables-r/) — An introduction to data types and variables in R, covering numeric, character, factor, and logical types, data structures, vectors, variable…
- [Introduction to Apache Spark SQL](/blog/apache-spark-sql/) — An introduction to Apache Spark SQL — what it is, how to interact with it using SQL and the Dataset API, creating DataFrames with SparkSession,…

## Key Takeaways

- Spark ships a copy of each closure variable to every task, so a large lookup table referenced in a closure is serialized once per task.
- Broadcast variables ship a read-only value once per executor, using the TorrentBroadcast peer-to-peer protocol, and spill from memory to disk only when memory is exhausted.
- Broadcast joins keep the large table in place and avoid a shuffle, but only the small side should ever be broadcast.
- Accumulators are add-only shared variables created with `sc.accumulator()`, `sc.longAccumulator()`, or a custom `AccumulatorV2`, and the driver reads the final value after the job completes.
- `aggregateByKey()` and `combineByKey()` are transformations, not accumulators, and they do not expose a driver-side total.
- Accumulators work well for counters, data quality diagnostics, and debugging, but retried tasks can double-count, so they must never carry exact accounting totals.

## Resources

- Apache Spark RDD Programming Guide, Shared Variables — https://spark.apache.org/docs/latest/rdd-programming-guide.html#shared-variables
- Apache Spark Documentation, Tuning Spark — https://spark.apache.org/docs/latest/tuning.html
- Apache Spark API Documentation, AccumulatorV2 — https://spark.apache.org/docs/latest/api/scala/org/apache/spark/util/AccumulatorV2.html

---

*Originally published on nitendratech.com on 2017-09-05, updated 2024-02-18.*
