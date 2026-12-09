---
title: "What is Apache Hudi?"
description: "Apache Hudi brings upserts, deletes, and incremental reads to a data lake. We explain its table types, indexing, and how it compares with other formats."
pubDate: 2029-05-02
author: "nitendratech"
category: "Cloud & Architecture"
subcategory: "Data Lakehouse"
draft: false
tags: ["data-lake", "big-data", "data-storage", "apache-hadoop"]
image: "/images/featured/what-is-apache-hudi.jpg"
imageAlt: "What is Apache Hudi?"
---

Before open table formats had names and foundations, Uber had a problem: its data lake needed warehouse-style updates, correcting records, applying late changes, deleting for compliance, at a scale and speed plain files could not deliver. Apache Hudi (Hadoop Upserts Deletes and Incrementals) is the system Uber built for that problem and later open-sourced.

## What is Apache Hudi?

Hudi is an open-source table format and data lake platform that brings database-style operations to files on cloud storage and HDFS: **upserts, deletes, and incremental queries** as first-class operations, with transactions and time travel over Parquet/ORC data files. It is one of the three major open table formats, alongside Delta Lake and Apache Iceberg.

Where the formats differ is emphasis. Delta Lake grew from the Spark/Databricks ecosystem; Iceberg prioritized engine neutrality; **Hudi's signature is record-level operations and streaming-friendly ingestion**, indexing that locates individual records quickly, so updates touch the fewest files possible.

## The two table types

Hudi's defining design choice is offering two physical layouts, because reads and writes trade off differently:

### Copy-on-Write (CoW)

Updates rewrite the affected files immediately, producing a new version. Reads are as fast as plain Parquet, there is nothing to merge, while writes pay the rewrite cost. **Best for:** read-heavy tables, dashboards, workloads where updates are moderate.

### Merge-on-Read (MoR)

Updates are appended to log files alongside the base data, keeping writes fast and cheap. Readers merge base and log data at query time (engines handle this transparently), and background compaction periodically folds the logs into new base files. **Best for:** write-heavy, streaming, and CDC workloads where ingestion latency matters more than the last increment of read speed.

Choosing per table, CoW for serving tables, MoR for ingestion tables, is normal Hudi practice.

## Core concepts

- **Record keys and indexing**, every record has a key; Hudi's indexes (including a bloom-filter index and the newer record-level index) find a record's file group quickly, so an upsert of one million records doesn't rewrite a billion-record table.
- **Timeline**, Hudi's metadata is an active/archived timeline of actions (commits, compactions, cleanups), which powers time travel, incremental queries, and rollback.
- **Incremental queries**, consumers can ask "what changed since commit X?", the foundation of incremental ETL between lakehouse layers and a Hudi specialty since its earliest days.
- **Table services**, background operations run as first-class citizens: **compaction** (MoR merging), **clustering** (reorganizing files by useful keys), and **cleaning** (retiring old file versions per retention policy).
- **Multi-writer support and metadata table**, concurrent writers with optimistic concurrency, and an internal metadata table that avoids expensive file listings on large lakes.

## Where Hudi is used

- **CDC ingestion at scale**, database change streams landing as continuously upserted lake tables (its original Uber use case, now common via Kafka + Hudi streaming sinks).
- **Streaming upserts into lakehouses** on AWS in particular, Hudi has deep integration across AWS analytics services (EMR, Glue, Athena, Redshift Spectrum), alongside Spark, Flink, Presto/Trino, and Hive engines.
- **Late-arriving data and corrections**, workloads where records genuinely change after landing, and incremental downstream processing keeps recomputation cheap.

## Hudi vs Delta Lake vs Iceberg, briefly

| Aspect | Apache Hudi | Delta Lake | Apache Iceberg |
| --- | --- | --- | --- |
| Origin | Uber (streaming upserts) | Databricks (Spark ecosystem) | Netflix (engine neutrality) |
| Signature strength | Record-level upserts, incremental queries, MoR ingestion | Databricks integration, Unity Catalog, Liquid Clustering | Multi-engine sharing, partition evolution |
| Layout choice | Copy-on-Write or Merge-on-Read | Single layout with clustering | Single layout with partition evolution |
| Common home | AWS-centric and streaming-heavy stacks | Databricks platforms | Multi-engine, multi-cloud estates |

All three provide ACID transactions, schema evolution, and time travel over open files. The practical choice is usually made by ecosystem and workload shape, not by feature checklists.

## A worked example with late-arriving updates

Suppose a pipeline loads orders into a lake table every hour. Most orders arrive once and never change. A small share change later. A customer cancels an order. An address is corrected. A payment status moves from pending to paid, two days after the order first landed.

With plain Parquet files, we have two bad options. We can rewrite the whole partition to fix a few rows, which is slow and costly. Or we can append the corrected rows and make every reader deduplicate the table, which pushes the problem to every dashboard and report.

Hudi gives us a third option. We upsert the changed rows by their record key. Hudi uses its index to find the files that hold those keys and updates only those files, or writes log files that readers merge at query time. The table then shows one current row per order. Readers write simple queries again.

The same pattern helps with deletes. When a privacy request asks us to remove a person's records, we need a real delete, not a note in a side table. A table format with delete support makes that request a normal operation instead of a full table rewrite.

## Operating points we should plan for

Plan for compaction and cleaning from day one. Merge-on-read tables collect log files, and someone must merge them into base files on a schedule. Old file versions also need cleaning, or storage cost grows without bound. These are normal jobs, but they need owners and alerts like any other pipeline.

Also test reader support before we commit. Check that our query engine reads the Hudi table type we plan to use, with the features we need. A format is only useful if the tools our analysts use can read it well.

Finally, keep the record key stable. If the key changes between loads, upserts create duplicates instead of updates. Pick a key from the source system that does not change, and write that choice down in the table documentation.

## Related Reading

- [Learn Data Lake](/blog/learn-datalake/) - the lake Hudi tables live on.
- [What Is Lakehouse Architecture?](/blog/what-is-lakehouse-architecture/) - the lakehouse idea behind table formats.
- [Hadoop HDFS](/blog/hadoop-hdfs/) - the file system Hudi first ran on.
- [Apache Hive Tables](/blog/apache-hive-tables/) - table concepts Hudi builds on.
- [Partitions in Apache Hive](/blog/partitions-apache-hive/) - partitioning, which Hudi also depends on.
- [Data Migration](/blog/data-migration/) - moving tables into a new format safely.

## Key Takeaways

- Hudi is the open table format built for upserts: record-level indexing makes updates cheap on very large tables.
- Its two table types, Copy-on-Write for read speed, Merge-on-Read for write speed, let each table pick its trade-off.
- Timeline-based incremental queries and built-in table services (compaction, clustering, cleaning) make it a natural fit for streaming and CDC-heavy lakehouses.

## Resources

- Apache Hudi documentation — https://hudi.apache.org/docs/overview/
- Apache Hudi, table types — https://hudi.apache.org/docs/table_types/
