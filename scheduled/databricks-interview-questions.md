---
title: "Databricks and Delta Lake Interview Questions"
description: "Databricks and Delta Lake interview questions with concise model answers on transactions, time travel, MERGE, Unity Catalog, Photon, and streaming."
pubDate: 2027-05-12
author: "nitendratech"
category: "AI & ML Platforms"
subcategory: "Databricks"
draft: false
tags: ["interview-questions", "data-engineering", "apache-spark", "data-lake", "streaming"]
image: "/images/featured/databricks-interview-questions.jpg"
imageAlt: "Databricks and Delta Lake Interview Questions"
---

Databricks interviews are rarely about notebook tricks. They test whether you understand the lakehouse model: Spark for compute, Delta Lake for reliable storage, and Unity Catalog for governance. These are the questions that separate "has used Databricks" from "understands Databricks."

## Delta Lake fundamentals

### 1. What is Delta Lake, and what does it add to Parquet?

**Transactions over Parquet files.** Delta Lake is an open-source storage layer on top of Parquet files. It adds a transaction log (the `_delta_log`) that records every change as an atomic commit. That log is what gives a data lake the properties of a warehouse table: ACID transactions, schema enforcement, and time travel — without moving data into a proprietary format.

### 2. How does the transaction log provide ACID guarantees?

**Commit log decides truth.** Every write is a new version: data files are written first, then a JSON commit file is added to `_delta_log` atomically. Readers only see versions with a commit, so a failed job that wrote partial files leaves no visible trace — retrying the write starts from the last committed version. Concurrency is handled with optimistic concurrency control: two writers can work in parallel, and the one that commits second validates that it didn't conflict with the first.

### 3. What is time travel, and when is it genuinely useful?

**Version history enables recovery.** Every version of a Delta table is queryable: `SELECT * FROM t VERSION AS OF 12` or `TIMESTAMP AS OF '...'`. Real uses: auditing ("what did this table look like when the report ran?"), reproducing an ML training set, and instantly rolling back a bad load by restoring the previous version. Retention is bounded by `VACUUM` settings — time travel is not an infinite archive.

### 4. Schema enforcement vs schema evolution

**Enforcement protects table integrity.** - **Enforcement** (default): a write whose schema doesn't match the table is rejected. This is a feature — it stops a broken upstream change from silently corrupting a table.
- **Evolution**: with `mergeSchema`, new columns can be added deliberately. The interview-ready answer: enforcement protects you by default; evolution is an explicit, reviewed choice.

### 5. How does MERGE work, and why does it matter?

**Atomic upserts simplify CDC.** `MERGE INTO` performs upserts — update when matched, insert when not — in one atomic operation. It's the standard pattern for slowly changing dimensions and Change Data Capture (CDC) loads: apply a batch of source changes to a Delta table without rewriting the table or hand-managing deletes and inserts.

## Performance on Databricks

### 6. OPTIMIZE, Z-ORDER, and Liquid Clustering

**Layout determines scan cost.** Small files accumulate from streaming and frequent appends, and reads slow down. `OPTIMIZE` compacts small files into larger ones. Co-locating related data improves skipping:

- **Z-ORDER** — clusters rows by up to a few high-cardinality filter columns.
- **Liquid Clustering** — the newer replacement: clustering keys you can change without rewriting the whole table, and it incrementally reclusters as data arrives. Prefer it for new tables.

### 7. What is the Photon engine?

**Vectorized execution accelerates queries.** Photon is Databricks' vectorized query engine, written in C++, that accelerates SQL and DataFrame workloads by processing data in batches rather than row-by-row. It changes cost/performance, not semantics — the same query returns the same result, faster.

### 8. Partitioning a Delta table: when does it help, and when does it hurt?

**Partition selectively, cluster thoughtfully.** Partition by a column you filter on frequently with low-to-moderate cardinality (date is the classic). Over-partitioning (e.g., by a near-unique ID) creates millions of tiny directories and files and makes everything slower. With Liquid Clustering available, many tables need no physical partitioning at all.

## Platform and governance

### 9. What is Unity Catalog?

**Governance centralizes across workspaces.** Unity Catalog is Databricks' unified governance layer across workspaces: a three-level namespace (`catalog.schema.table`), centralized access control, auditing, and lineage for tables, files, and models. It replaces per-workspace Hive metastores with one governed view of all data assets — including row- and column-level security.

### 10. Jobs vs interactive clusters vs serverless

**Match compute to workload.** - **Interactive (all-purpose) clusters** — for development and exploration; you pay while they idle.
- **Job clusters** — spin up for a scheduled job, terminate when it ends. The production default: isolation and cost control.
- **Serverless** — Databricks manages the compute entirely; fastest startup, least tuning, good fit for SQL workloads and many jobs.

### 11. What are Lakeflow / Delta Live Tables pipelines?

**Declare tables, not tasks.** A declarative pipeline framework: you define tables and transformations (SQL or Python), and the platform handles orchestration order, incremental processing, retries, and data-quality expectations (constraints checked as data flows). It trades some manual control for far less pipeline plumbing — a good fit for bronze → silver → gold medallion pipelines.

## Streaming and the medallion architecture

### 12. How does Structured Streaming achieve exactly-once with Delta?

**Checkpoints plus idempotent writes.** Two pieces: checkpointing records offsets/progress durably, and Delta writes are idempotent transactions. Together, a restarted stream resumes from its checkpoint and re-processed batches don't duplicate committed data. Mention watermarks when late-arriving events and state size matter — unbounded state is the classic streaming design mistake.

### 13. Explain the medallion architecture in one minute

**Refine data in layers.** - **Bronze** — raw data, as ingested, append-only. The replayable source of truth.
- **Silver** — cleaned, deduplicated, conformed tables. Reliable joins live here.
- **Gold** — business-level aggregates and marts shaped for consumption.

Each layer trades rawness for trust. Most production quality problems are solved by enforcing contracts at the bronze → silver boundary instead of patching gold tables.

### 14. Two jobs update the same Delta table at the same time. What happens?

**Optimistic concurrency resolves conflicts.** Optimistic concurrency control: both read a version and prepare commits. The first commit wins; the second detects that the table changed underneath it. If the changes touch different files, Delta can often rebase and commit cleanly; if they conflict (e.g., both updated the same records), the second transaction fails with a concurrent-modification error and should be retried — which is why idempotent job design matters.

## Related Reading

- [Apache Spark Interview Questions](/blog/apache-spark-interview-questions/) — The engine questions Databricks interviews build on.
- [What Is Lakehouse Architecture?](/blog/what-is-lakehouse-architecture/) — Architecture context for Delta Lake answers.
- [Data Engineering Interview Questions](/blog/data-engineering-interview-questions/) — Broader data engineering preparation.
- [Technical Interviews](/blog/technical-interviews/) — How to structure technical answers.
- [Apache Spark](/blog/apache-spark/) — Spark fundamentals behind the platform.
- [Learn Data Lake](/blog/learn-datalake/) — Lake storage beneath Delta tables.

## Key Takeaways

- Delta Lake = Parquet + a transaction log; almost every deep question (ACID, time travel, concurrency) is really a question about that log.
- Performance answers should name the mechanism: compaction, clustering, Photon, partitioning discipline.
- Governance is part of the platform answer now — Unity Catalog belongs in any senior-level response.

## Resources

- Databricks documentation — https://docs.databricks.com/
- Delta Lake documentation — https://docs.delta.io/latest/
- Unity Catalog documentation — https://docs.databricks.com/en/data-governance/unity-catalog/
