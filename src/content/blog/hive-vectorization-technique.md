---
title: "Hive Vectorization Technique"
description: "How Hive vectorized query execution processes blocks of 1024 rows at a time to reduce CPU usage for scans, filters, aggregates, and joins, and how to enable it using ORC-format tables."
pubDate: 2019-10-17
author: "nitendratech"
updatedDate: 2026-12-08
category: "Data Engineering"
subcategory: "Hive"
draft: false
tags: ["apache-hive", "batch-processing", "data-engineering"]
image: "/images/featured/hive-vectorization-technique.jpg"
imageAlt: "Hive Vectorization Technique"
---

Hive vectorization cuts CPU usage for scans, filters, aggregates, and joins in both the MapReduce and Tez engines. A standard engine processes one row at a time, running long code paths with heavy metadata interpretation in the inner loop. Vectorized execution processes a block of 1024 rows at a time instead.

Vectorization is one of the highest-return performance settings in Hive: a single configuration change can cut the CPU time of scan-heavy queries by a large factor, with no change to the SQL itself. It works only when several conditions are met at once: the right file format, the right settings, and operators that support vectorized execution. This post explains how it works, how to enable it, and how to tell whether your queries are actually using it.

## Row-at-a-Time vs Vectorized Execution

A traditional query engine processes data one row at a time. For every row, it runs through the same long code path: read the row, interpret its schema, evaluate the filter expression, pass the row to the next operator, and repeat. The per-row overhead — function calls, type checks, object creation — dominates the CPU cost, especially for simple operations such as scanning a column or applying a filter.

Vectorized execution changes the unit of work. Instead of one row, each operator processes a batch of 1024 rows at once, stored as columns rather than rows. The operator loops over the batch in a tight loop, applying the same operation to every value in the column. Because the data is columnar, the CPU can use SIMD instructions — single instructions that operate on several values simultaneously — and the per-row overhead of interpretation and function calls is paid once per batch instead of once per row.

The effect is largest on the operations Hive spends most of its time on: full table scans, filters, projections, and simple aggregations such as `SUM` and `COUNT`. Joins benefit too, when the join operator supports vectorization. Complex operations that need row-by-row logic, such as some user-defined functions, fall back to the regular row-based path for those expressions.

## Enabling Vectorization

Older Hive versions ship vectorization off by default, so queries use it only when you enable it. (In Hive 3.x the main setting defaults to enabled, but setting it explicitly costs nothing and states the intent.) Store the data in ORC format and set these variables:

```sql
set hive.vectorized.execution.enabled = true;
set hive.vectorized.execution.reduce.enabled = true;
```

The first setting enables vectorization for map-side operations — scans, filters, and map-side aggregations. The second enables it for reduce-side operations, which matters for queries with a `GROUP BY` or a join that shuffles data. Enable both unless you have a specific reason not to.

Additional settings fine-tune the behaviour:

```sql
set hive.vectorized.execution.reduce.groupby.enabled = true;
set hive.vectorized.use.vectorized.groupby = true;
set hive.vectorized.execution.mapjoin.native.enabled = true;
```

The first two extend vectorization to grouping operations, and the third enables the native vectorized map join. As with any performance setting, test them on a representative query before rolling them out to a production workload.

Create an ORC table with this statement:

```sql
CREATE DATABASE IF NOT EXISTS test_database;
CREATE TABLE IF NOT EXISTS test_database.test_table
(first_name String,
last_name String,
address String)
ROW FORMAT DELIMITED
FIELDS TERMINATED BY '\t'
 LINES TERMINATED BY '\n'
STORED AS ORC;
```

ORC is a requirement because vectorization operates on columnar batches, and ORC stores data column by column with lightweight compression and built-in indexes. A text-format table cannot be vectorized, no matter what settings you enable. If an existing table is stored as text, convert it with a statement such as `INSERT INTO TABLE orc_table SELECT * FROM text_table` — a one-time cost that pays for itself on every subsequent query.

## Why Use Hive Vectorization?

Vectorization also helps custom mapper and reducer scripts: instead of streaming one record at a time through standard input, Hive sends batches of 1024 rows at once and cuts the per-record overhead in the scripts too.

The practical payoff shows up in the workloads data engineers run most often: nightly ETL jobs that scan large fact tables, aggregations over billions of rows, and feature extraction for machine learning. In these cases vectorization typically reduces CPU usage significantly, because the bottleneck is per-row interpretation overhead, which is exactly what batching removes. The gain is smaller for queries that are I/O bound or dominated by shuffling, where the CPU was never the limiting factor.

## Checking Whether a Query Is Vectorized

Enabling the settings is not enough. Confirm that a given query takes the vectorized path. The `EXPLAIN` command shows the execution plan, and vectorized operators appear with names such as `Vectorized` in the plan output:

```sql
EXPLAIN SELECT COUNT(*) FROM test_database.test_table WHERE first_name = 'Nitendra';
```

If the plan shows vectorized operators for the scan and filter, the query is benefiting. If it shows regular operators, something is blocking vectorization — the usual suspects are a non-ORC table, an unsupported data type in the query, or a user-defined function that has no vectorized implementation.

## Limitations and Things to Watch

Vectorization does not support every operator or data type. Some complex types, certain windowing functions, and many user-defined functions force the affected expressions back to row-based execution, while the rest of the query can still be vectorized.

Another practical point is that vectorization helps the CPU-bound parts of a query, not the whole query. A query that spends most of its time waiting on a slow join or writing large outputs will improve less than a pure scan-and-aggregate. And because vectorized execution reads data in 1024-row batches, it uses more memory per operator than row-at-a-time processing — rarely a problem on modern clusters, but worth knowing if you run many concurrent queries on small containers.

## Related Reading

- [Hive Tutorials](/blog/hive-tutorials/) — An index of Apache Hive tutorials — basic concepts like Hive Query Language, tables, and partitions, plus advanced topics like vectorization, Hive…
- [Top 60 + Apache Hive Interview Questions](/blog/apache-hive-interview-questions/) — Answers to 60+ Apache Hive interview questions covering the Hive data model, metastore, managed and external tables, partitions and buckets,…
- [Types of Table in Apache Hive](/blog/apache-hive-tables/) — The two types of tables in Apache Hive — managed (internal) tables and external tables — how each one treats the data and schema when the table is…
- [Joins using MapReduce Framework](/blog/mapreduce-joins/) — The three types of joins in the MapReduce framework — map-side joins, reduce-side joins, and memory-backed joins — how each one works, and the…
- [Introduction to Hive Query Language(HQL)](/blog/hive-query-language/) — An introduction to Hive Query Language (HQL) with hands-on examples — changing the default metastore, creating databases and tables, loading CSV…
- [Apache Hive 3 Architecture](/blog/apache-hive-3-architecture/) — The architectural changes in Apache Hive 3 — the move from MapReduce to Apache Tez as the default execution engine, security and ACID transaction…

## Key Takeaways

- Vectorized execution processes data in batches of 1024 rows instead of one row at a time, cutting per-row CPU overhead.
- It requires ORC-format tables and the settings `hive.vectorized.execution.enabled` and `hive.vectorized.execution.reduce.enabled`.
- The biggest gains come on scans, filters, and simple aggregations over large tables.
- Use `EXPLAIN` to confirm a query actually uses vectorized operators.
- Unsupported types, operators, and UDFs fall back to row-based execution for the affected expressions.
- The same idea — columnar batches instead of row-at-a-time processing — powers vectorized execution in Spark SQL and Trino too.

## Resources

- Apache Hive Wiki — Vectorized Query Execution — https://cwiki.apache.org/confluence/display/Hive/Vectorized+Query+Execution
- Apache ORC Documentation — https://orc.apache.org/docs/
- Apache Hive Language Manual — Configuration Properties — https://cwiki.apache.org/confluence/display/Hive/Configuration+Properties
- Cloudera Documentation — Hive Vectorization — https://docs.cloudera.com/cdw-runtime/cloud/hive-vectorization.html

---

*Originally published on nitendratech.com on 2019-10-17, updated 2022-06-05.*
