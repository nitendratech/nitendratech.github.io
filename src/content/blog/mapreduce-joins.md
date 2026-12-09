---
title: "Joins using MapReduce Framework"
description: "The three types of joins in the MapReduce framework — map-side joins, reduce-side joins, and memory-backed joins — how each one works, and the advantages of map-side joins."
pubDate: 2017-09-25
author: "nitendratech"
updatedDate: 2026-12-08
category: "Data Engineering"
subcategory: "MapReduce"
draft: false
tags: ["apache-hadoop", "batch-processing", "data-engineering"]
image: "/images/featured/mapreduce-joins.jpg"
imageAlt: "Joins using MapReduce Framework"
---

A join in the [MapReduce](/blog/hadoop-mapreduce-framework/) framework is a data movement problem before it is a matching problem. Two tables hold rows that belong together, and those rows start out scattered across different machines. Before any comparison can happen, rows with the same join key have to arrive at the same task. The three classic strategies — reduce-side, map-side, and memory-backed joins — are three answers to the question of who moves, and how much. The same answers still govern join performance in Hive and Spark today, under newer names.

## The Core Problem: Co-Locating Matching Keys

Every distributed join pays one of three costs. It can shuffle both tables across the network so matching keys land together. It can copy one table to every machine holding the other. Or it can rely on the data already being laid out so matching keys are co-located, and pay almost nothing. The shuffle is the expensive option: it moves every row, sorts the output, and writes intermediate data to disk. Avoiding the shuffle is the entire motivation for map-side and memory-backed joins, and it is why the choice of strategy, not the join condition, usually decides whether a job finishes in minutes or hours.

## Reduce-Side Join

A reduce-side join, also called a repartitioned join or repartitioned sort-merge join, is the general-purpose strategy and the most commonly used join type in MapReduce. Each mapper reads one input table, extracts the join key, and tags every record with which table it came from. The shuffle then partitions records by key and sorts them, so all records sharing a key, from both tables, arrive at the same reducer. The reducer walks the grouped records and emits the joined output.

The strength of the reduce-side join is that it has no preconditions. Neither table needs to fit in memory, neither needs a particular layout, and it supports inner, outer, and multi-table joins. The weakness is cost: both tables cross the network in full, the sort is paid on every run, and the slowest reducer sets the job time. A single hot key, such as a null or a default customer ID appearing in millions of rows, sends all of those rows to one reducer while the rest of the cluster sits idle. That skew failure mode is the signature problem of reduce-side joins, and it survives unchanged in every engine that shuffles.

## Map-Side Join

A map-side join performs the join inside the mapper, before any shuffle. In its strict form it expects the inputs to be prepared in advance:

- Both datasets are partitioned and sorted by the join key.
- Each dataset is divided into the same number of partitions.
- All records for a particular key reside in the same partition number in both datasets.

When those conditions hold, the mapper handling partition *n* of one table reads partition *n* of the other, merges the two sorted streams, and emits joined rows with no network shuffle and no reducer phase at all. This is the fastest join MapReduce can execute, and the advantage compounds: minimizing the sorting and merging cost of the shuffle and reduce stages also shortens the whole job, because the reduce phase is where stragglers and skew usually dominate.

The cost is paid earlier, at write time. Somebody has to bucket and sort both tables by the join key and keep that layout true as data changes. That investment only pays back when the same join runs repeatedly, which is why pre-partitioned layouts belong to curated warehouse tables, not ad hoc analysis.

## Memory-Backed Join

A memory-backed join is the map-side idea applied to a small table. When one table is small enough to fit in the memory of each data node, the framework copies that table to every mapper, loads it into a hash table, and streams the large table past it. Each mapper probes the hash table with the join key and emits matches immediately. The large table never shuffles, and the only network cost is distributing the small table once.

This is the right strategy for the classic fact-to-dimension join, where a billion-row fact table joins a thousand-row lookup table. The constraint is hard, though: the small table, plus its hash table overhead, must fit in the memory available to every task. Push past that limit and tasks fail with out-of-memory errors or spill so heavily that the advantage disappears. A memory-backed join also cannot produce a full or right outer join against the streamed table, because rows of the small table that match nothing are never visited as a stream.

## Choosing a Join Strategy

| Strategy | Shuffle | Preconditions | Best for |
| --- | --- | --- | --- |
| Reduce-side | Both tables | None | Two large tables, outer joins |
| Map-side (pre-partitioned) | None | Same partitioning and sorting | Repeated joins on curated tables |
| Memory-backed | Small table copy only | Small table fits in memory | Fact table to dimension lookup |

The decision order follows the table from cheapest to most general. If one side fits in memory, broadcast it. If both sides are already bucketed and sorted on the join key, merge them in the mapper. Otherwise, accept the shuffle and use a reduce-side join, with attention to skew. Choosing reduce-side when a broadcast was possible is the most common join performance mistake in production pipelines, and it is invisible in the query text — only the execution plan shows it.

## Handling Skew

Skew breaks the assumption that keys distribute evenly. In a reduce-side join, the reducer owning the hot key processes a disproportionate share of the data, and its memory and runtime grow with the key's frequency. Three remedies cover most cases. Filtering junk keys, such as nulls and sentinel values that carry no join meaning, removes the worst offenders before the shuffle. Salting appends a random suffix to the hot key on the large side and replicates the matching small-side rows across every salt value, spreading one key over many reducers. Hive automates a version of this with its skew join optimization, which detects skewed keys at runtime and joins those rows through a separate map-side path. The durable fix is upstream: a key that dominates a join usually signals a data quality problem in the source.

## How Hive and Spark Implement the Same Ideas

Modern engines renamed these strategies without changing them. In Hive, a MAPJOIN hint or automatic join conversion loads the smaller table into an in-memory hash map — the memory-backed join. Bucket map joins and sort-merge-bucket joins are the pre-partitioned map-side join, requiring tables bucketed, and for sort-merge also sorted, on the join columns. Everything else falls back to a common join, which is the reduce-side shuffle. In Spark SQL, the broadcast hash join is the memory-backed join, the sort-merge join is the reduce-side join with a shuffle and sort, and the shuffle hash join sits between them, shuffling both sides but building a hash table per partition instead of sorting. Spark exposes the choice through hints such as `BROADCAST`, `MERGE`, and `SHUFFLE_HASH`, and Adaptive Query Execution can switch strategies at runtime when the actual data sizes differ from the estimates.

The vocabulary changed; the physics did not. Every join still pays to co-locate matching keys, and the winning strategy is still the one that moves the least data.

## Related Reading

- [What are Joins in SQL?](/blog/sql-joins/) — SQL joins explained — how a join combines data from two or more tables based on a common field, covering INNER JOIN, LEFT JOIN, RIGHT JOIN, and…
- [What is Hadoop Task Tracker?](/blog/hadoop-task-tracker/) — What the Hadoop Task Tracker daemon does — accepting Map, Reduce, and Shuffle tasks from the Job Tracker, running them in separate JVMs, and…
- [Hive Vectorization Technique](/blog/hive-vectorization-technique/) — How Hive vectorized query execution processes blocks of 1024 rows at a time to reduce CPU usage for scans, filters, aggregates, and joins, and how…
- [What is Speculative Execution in Hadoop?](/blog/speculative-execution-hadoop/) — What speculative execution is in Hadoop, why it is needed to handle slow or failing nodes, how to configure it in MapReduce and Spark, and its…
- [What is the Data Ingestion Process? Key Concepts Needed for Data Strategy](/blog/data-ingestion/) — What data ingestion is and how it works — common sources and destinations, batch vs.

## Key Takeaways

- A distributed join is a data movement problem: matching keys must be co-located before they can be matched.
- Reduce-side joins shuffle and sort both tables, need no preconditions, and fail slowly under key skew.
- Map-side joins avoid the shuffle entirely but require both inputs pre-partitioned and sorted by the join key.
- Memory-backed joins copy the small table to every mapper and stream the large table past it, ideal for fact-to-dimension joins.
- Hive MAPJOIN and Spark broadcast hash joins are the memory-backed join; Spark sort-merge is the reduce-side join under a new name.

## Resources

- Apache Hadoop MapReduce Tutorial — https://hadoop.apache.org/docs/r2.6.4/hadoop-mapreduce-client/hadoop-mapreduce-client-core/MapReduceTutorial.html
- Apache Hive Join Optimization — https://cwiki.apache.org/confluence/display/Hive/LanguageManual+JoinOptimization
- Apache Spark SQL Join Hints — https://spark.apache.org/docs/latest/sql-ref-syntax-qry-select-hints.html

---

*Originally published on nitendratech.com on 2017-09-25, updated 2023-07-22.*
