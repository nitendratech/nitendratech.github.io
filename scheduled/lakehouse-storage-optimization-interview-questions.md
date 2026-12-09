---
title: "Lakehouse Storage Optimization Interview Questions and Answers"
description: "Lakehouse storage optimization interview questions on small files, compaction, clustering, partitioning, copy-on-write, merge-on-read, and cost."
pubDate: 2028-09-18
author: "nitendratech"
category: "Data Engineering"
subcategory: "Lakehouse"
draft: false
tags: ["data-engineering", "interview-questions", "data-lake", "data-storage"]
image: "/images/featured/lakehouse-storage-optimization-interview-questions.jpg"
imageAlt: "Lakehouse Storage Optimization Interview Questions and Answers"
---

These questions cover how physical layout decides lakehouse performance and cost. Strong answers connect file size, clustering, and partitioning to scan behaviour, explain maintenance as a scheduled engineering responsibility, and quantify decisions with query patterns rather than repeating vendor defaults.

## Interview Questions

Why do small files hurt lakehouse query performance?

**Metadata and overhead dominate.** Every file costs listing, opening, and scheduling work before useful bytes are read, so thousands of tiny files turn a scan into overhead with data attached. Compaction rewrites them into fewer, larger files sized for parallel reads. The trap is compacting blindly on a schedule that fights streaming ingestion and wastes compute.

When would you use Z-ordering, and when liquid clustering?

**Cluster by query filters.** Z-ordering colocates data across several columns in Delta Lake, while liquid clustering maintains layout incrementally and adapts as patterns change. Choose based on platform support and how stable the filter columns are. Clustering on columns nobody filters by is maintenance spend with no scan benefit.

How does partition evolution differ from traditional partitioning?

**Change layout without rewriting history.** Traditional partitioning bakes directory structure into every query and forces rewrites when the scheme changes. Table formats such as Iceberg record partition specifications in metadata, so new data can follow a new scheme while old data remains readable. Over-partitioning by high-cardinality columns remains the classic self-inflicted wound.

Queries slow down after a new source is onboarded. What do you check first?

**Layout before engine tuning.** Inspect file counts and sizes, partition distribution, clustering health, and whether the new source changed data volume or key skew. Compare scan bytes and files pruned against a healthy baseline. Adding compute to a layout problem rents a faster way to read the wrong files.

Copy-on-write or merge-on-read: how do you choose?

**Price reads against writes.** Copy-on-write rewrites files on update, making reads fast and writes expensive. Merge-on-read records changes separately, making writes cheap and reads pay reconciliation cost until compaction. Frequent small updates favour merge-on-read; read-heavy reporting favours copy-on-write. Choosing without knowing the update pattern is guessing.

How does storage optimization affect price-performance?

**Fewer bytes scanned, repeatedly.** Right-sized files, effective clustering, and partition pruning reduce the data every query reads, which lowers compute time on each run rather than once. In the lakehouse evaluation I led, layout discipline was one contributor among several to a 3x price-performance gain. Claiming layout alone produced the whole gain would overstate it.

What file size should lakehouse tables target?

**Large enough to amortise overhead.** Targets commonly sit in the hundreds of megabytes per file, balanced against parallelism: too few huge files starve executors, too many small files drown in metadata. The right size follows table volume and query concurrency. Copying a default without measuring scan behaviour is cargo-cult tuning.

How often should compaction and vacuum jobs run?

**By churn, not calendar habit.** Tables with frequent small writes need regular compaction; stable reference tables need almost none. Vacuum or snapshot expiry must respect retention and time-travel requirements before deleting old files. Aggressive cleanup that destroys recovery options converts a storage saving into an audit and rollback failure.

What is data skipping, and what makes it work?

**Statistics prune before reading.** Engines store minimum and maximum values per file or row group, then skip files whose ranges cannot match the filter. Skipping works only when related values are physically colocated through clustering or sorting. Randomly ordered data makes every range span everything, and pruning quietly stops helping.

How do you choose partition columns for a large table?

**Filter frequency meets cardinality.** Good partition columns appear in most queries, divide data into manageable chunks, and grow predictably, as dates usually do. High-cardinality identifiers create file explosions; rarely filtered columns add layout cost without pruning benefit. Partitioning by a column because it feels important is not an access pattern.

How do you handle a table with conflicting query patterns?

**Optimise for the expensive majority.** Cluster for the dominant filters, accept that secondary patterns scan more, and consider a separate curated copy when a second pattern is both heavy and incompatible. Storage is cheaper than repeated full scans. One layout forced to serve every pattern usually serves the important ones badly.

What role do table statistics and metadata play in optimization?

**Metadata decides what gets read.** File lists, partition values, and column statistics let engines plan scans, prune files, and estimate join sizes before touching data. Stale or missing statistics produce poor plans even on well-laid-out tables. Treating metadata maintenance as optional undermines every other optimization layered on top.

How do you measure whether an optimization worked?

**Compare scans, not feelings.** Measure bytes and files scanned, query duration, and compute cost for representative queries before and after, under comparable concurrency. Include the maintenance job's own cost in the ledger. Reporting only the fastest query after compaction is marketing, not engineering evidence.

When is storage optimization the wrong investment?

**Queries are not bottleneck.** If ingestion reliability, data quality, or modelling errors dominate incidents, layout tuning polishes the wrong layer. Optimise where measured cost and pain concentrate. A perfectly clustered table of wrong data is still wrong, only faster to read.

How do deletion and retention requirements affect storage layout?

**Design deletion into layout early.** Partitioning or clustering by a date or tenant key lets retention jobs expire whole files instead of rewriting scattered records, and snapshot expiry must respect legal holds. Privacy deletion requests need a tested path through every copy. Layout chosen without retention in mind makes compliance deletes expensive rewrites.

## Related Reading

- [lakehouse architecture](/blog/what-is-lakehouse-architecture/) — the storage pattern being optimised.
- [data lake fundamentals](/blog/learn-datalake/) — object storage beneath the lakehouse.
- [big data storage formats](/blog/big-data-storage-formats/) — columnar formats and their trade-offs.
- [columnar data storage](/blog/columnar-data-storage/) — why layout drives scan cost.
- [big data file formats](/blog/file-format-big-data/) — Parquet and related format choices.
- [data engineering interview questions](/blog/data-engineering-interview-questions/) — core concepts around the platform.

## Key Takeaways

- Every file costs the query engine overhead, so small files are a performance problem — compact on a schedule tied to how each table is queried.
- Z-ordering suits stable, heavily filtered tables; liquid clustering suits evolving access patterns.
- Partition for how data is read, and let the layout evolve as data ages.
- Copy-on-write favors correctness and read speed; merge-on-read favors write speed. Choose from the workload.
- Storage layout is a price-performance lever: fewer bytes scanned means less compute per query.

## Resources

- Delta Lake documentation — https://docs.delta.io/latest/index.html
- Apache Iceberg documentation — https://iceberg.apache.org/docs/latest/
- Databricks documentation — https://docs.databricks.com/
