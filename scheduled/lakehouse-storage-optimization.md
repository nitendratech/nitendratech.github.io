---
title: "Lakehouse Storage Optimization: Z-Ordering, Liquid Clustering, and Compaction"
description: "Lakehouse storage optimization in practice: small files, compaction, Z-ordering, liquid clustering, partition evolution, and copy-on-write trade-offs."
pubDate: 2027-05-10
author: "nitendratech"
category: "Data Engineering"
subcategory: "Lakehouse"
draft: false
tags: ["data-storage", "data-lake", "file-formats", "apache-spark", "data-engineering"]
image: "/images/featured/lakehouse-storage-optimization.jpg"
imageAlt: "Lakehouse Storage Optimization: Z-Ordering, Liquid Clustering, and Compaction"
---

Lakehouse storage optimization is the work of making the files underneath a lakehouse fast and cheap to query: how data is laid out on disk, how small files are merged, and how records are ordered so queries skip what they do not need. It matters because a lakehouse stores data as open files — usually Parquet — and query speed is decided as much by file layout as by the query itself.

I learned this building a petabyte-scale lakehouse on Databricks on AWS. I single-handedly built the data lake foundation on medallion architecture, and the storage decisions — file sizes, compaction, clustering — were part of the platform design I authored in the high-level design document and defended through architecture and security review. The same work fed the technical evaluation that proved 3x price-performance against the system it replaced, and the cost story behind the $3M+ a year saved modernizing regulatory data pipelines. Storage optimization is not a tuning afterthought. It is a design decision with a price tag.

## Key Concepts

### File layout and the small-file problem

A lakehouse table is a collection of Parquet files in object storage, tracked by a transaction log in Delta Lake or a metadata layer in Iceberg. Every file has a minimum size below which it becomes waste: each file costs a metadata lookup, a storage request, and a task slot, even if it holds only a few thousand rows. Streaming ingestion and frequent small writes produce exactly this — thousands of tiny files that make a simple scan slow and expensive.

In the lakehouse I built, the bronze layer took raw data in continuously, and small files were the default outcome of that pattern. The fix was not to slow ingestion down. It was to separate the write path from the read path: land fast, then compact on a schedule. That separation is the core idea of storage optimization.

### Compaction

Compaction rewrites many small files into fewer, larger ones, typically targeting file sizes in the range the query engine reads efficiently. It is a background maintenance job, not something the ingestion pipeline should wait for. The trade-off is real: compaction costs compute, and compacting too aggressively wastes the money it is supposed to save. The discipline is to compact on a schedule tied to how the table is actually queried — hot tables often, cold tables rarely or never.

In the regulatory pipelines I modernized, compaction cadence followed query patterns. Tables read every morning before a 6:00 AM SLA got compacted overnight; archival tables did not. That is the difference between optimization and busywork.

### Z-ordering

Z-ordering is a data-skipping technique. It interleaves the values of two or more columns so that records with similar values sit in the same files. When a query filters on those columns, the engine reads the file statistics, skips the files that cannot match, and reads far less data. It works best on columns that appear together in filters — for example, a customer identifier and a date, or a region and a product code.

The cost is that Z-ordering rewrites data, so it belongs on tables where the same filter columns recur. Z-ordering a column nobody filters on is pure overhead. I used it on the wide fact tables where analysts filtered the same two or three columns in nearly every query, and the 88% faster batch processing we achieved came from this kind of compounding: faster reads, less scanning, less compute per query.

### Liquid clustering

Liquid clustering is the newer, simpler answer to the same problem. Instead of rewriting a whole table to order it, the engine clusters data incrementally as it is written and compacted, and it adapts when the clustering columns change. There is no separate optimize command to schedule and no full-table rewrite when the access pattern shifts.

The practical difference from Z-ordering: Z-ordering is a deliberate, scheduled operation you run; liquid clustering is a table property the engine maintains. For a platform team, that matters — one fewer job to operate, and no penalty for changing your mind about which columns matter. In a lakehouse evaluation, this is the kind of operational simplicity that shows up in the price-performance comparison, not just in query speed.

### Partition evolution

Partitioning divides a table into directories by a column, usually a date. Partition evolution, available in Iceberg, lets the partition layout change over time — daily partitions for recent data, monthly for older data — without rewriting the table or breaking existing queries. Delta Lake approaches the same problem through liquid clustering rather than directory partitioning.

The lesson from the medallion architecture I built: partition for the way data is read, not the way it arrives. Bronze data arrives in whatever order the source sends it; silver and gold tables are organized for the queries that run against them. Partitioning bronze the same way as gold is a common mistake — it optimizes the layer nobody queries.

### Copy-on-write vs merge-on-read

When a record changes, a lakehouse table must handle the update. Copy-on-write rewrites the affected files with the new values — simple to reason about, slower on write-heavy workloads. Merge-on-read writes the change as a small delta file and merges it at query time — faster writes, slower reads, and more small files to compact later.

For the regulatory reporting workloads I worked on, correctness and auditability mattered more than write speed, so copy-on-write was the right default. Merge-on-read suits workloads with frequent small updates and tolerant read latency. The choice is a trade-off, not a preference, and it is exactly the kind of question an interviewer asks to see whether you reason from the workload.

## Common Mistakes

- **Compacting everything on the same schedule.** Cold tables do not need nightly compaction. Compaction costs compute, and optimizing data nobody reads is pure spend.
- **Z-ordering columns nobody filters on.** Z-ordering is a bet on a specific access pattern. If the filter columns change, the benefit evaporates and the rewrite cost stays.
- **Partitioning bronze like gold.** Raw landing data should be cheap to write. Organize for reads at the silver and gold layers, where the queries actually run.
- **Treating storage optimization as a one-time task.** Write patterns change when sources are onboarded or pipelines change. File counts and sizes need monitoring, not a single optimization pass.
- **Optimizing before measuring.** If you have not looked at which tables are scanned most and which files are smallest, you are guessing. Start with file statistics and query patterns.

## Related Reading

- [Big Data Storage Formats](/blog/big-data-storage-formats/) — The file formats underneath lakehouse tables.
- [Columnar Data Storage](/blog/columnar-data-storage/) — Why layout decides scan cost.
- [File Formats in Big Data](/blog/file-format-big-data/) — Choosing formats before optimizing layout.
- [What Is Lakehouse Architecture?](/blog/what-is-lakehouse-architecture/) — The architecture storage layout supports.
- [Apache Spark](/blog/apache-spark/) — The engine reading these files.
- [Learn Data Lake](/blog/learn-datalake/) — Lake storage foundations.

## Key Takeaways

- Storage optimization is a design decision, not tuning: file layout, compaction, and clustering decide how much data every query touches.
- Separate the write path from the read path — land fast, compact on a schedule tied to how each table is queried.
- Z-ordering suits stable, heavily filtered tables; liquid clustering suits evolving access patterns and lower operational overhead.
- Partition for how data is read, and let the layout evolve as data ages.
- Copy-on-write favors correctness and read speed; merge-on-read favors write speed. Choose from the workload.
- In a price-performance evaluation, storage layout is one of the levers that moves the number — fewer bytes scanned means less compute per query.

## Resources

- Apache Iceberg Documentation — https://iceberg.apache.org/docs/latest/
- Delta Lake Documentation — https://docs.delta.io/latest/
- Databricks Documentation: Liquid Clustering — https://docs.databricks.com/en/delta/clustering.html
- Apache Spark Documentation: Parquet Files — https://spark.apache.org/docs/latest/sql-data-sources-parquet.html
