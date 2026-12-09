---
title: "Lakeflow Declarative Pipelines (Delta Live Tables) for Data Engineers"
description: "Lakeflow Declarative Pipelines explained: streaming tables, materialized views, expectations, AUTO CDC, medallion layering, and Unity Catalog governance."
pubDate: 2027-05-05
author: "nitendratech"
category: "Data Engineering"
subcategory: "Databricks"
draft: false
tags: ["data-engineering", "data-pipeline", "data-quality", "etl", "apache-spark"]
image: "/images/featured/lakeflow-declarative-pipelines.jpg"
imageAlt: "Lakeflow Declarative Pipelines (Delta Live Tables) for Data Engineers"
---

Lakeflow Declarative Pipelines — formerly Delta Live Tables (DLT) — is Databricks' framework for building data pipelines by declaring what the tables should contain, instead of writing the code that moves the data. You describe the tables, their transformations, and their quality rules; the framework works out the dependency order, runs the tables incrementally, retries failures, checkpoints progress, and enforces the quality rules. It is the single most-tested Databricks depth topic in current principal data engineer interviews, because it sits at the intersection of pipeline design, data quality, and streaming.

The naming changed at the 2025 Data + AI Summit: DLT became Lakeflow Declarative Pipelines, its engine was open-sourced into Apache Spark as Spark Declarative Pipelines, Workflows became Lakeflow Jobs, and managed connectors became Lakeflow Connect. Existing DLT pipelines keep running with no changes, and the older `import dlt` API still works — but new code uses `from pyspark import pipelines as dp`.

## Key Concepts

### Declarative vs imperative pipelines

A hand-written Spark job is imperative: it says *how* — read this file, transform it, write that table, in this order, with this retry logic. A declarative pipeline says *what* — this table is the cleaned version of that source, with these quality rules — and the framework decides the order, the incremental processing, and the recovery. The practical difference is maintenance: when a source schema changes or a step fails, a declarative pipeline re-runs only what is affected, while an imperative job usually re-runs everything or needs hand-written checkpoint logic. The interview point is not that declarative is always better — it is that you know what the framework takes over and what it does not: you still own the grain, the business logic, and the quality rules.

### The three dataset types

Every table in a pipeline is one of three types, and choosing the wrong one is the most common source of wasted compute:

- **Streaming tables** process each input row exactly once and keep state. They are the right choice for ingestion from cloud storage or message buses and for CDC targets — anything append-only or event-driven, where you never need to look backward and recompute. Cost tracks new data rather than table size.
- **Materialized views** keep a query's result correct, recomputing when it cannot be processed incrementally. They are the right choice for aggregations and joins that need to stay fresh — the gold layer of a medallion pipeline, for example.
- **Views** are temporary, non-materialized transformations inside a pipeline: useful for shared logic that several tables build on, without paying to store an intermediate result.

### Expectations: quality rules that emit metrics

Expectations are boolean SQL conditions checked on every row, and they are the framework's data-quality mechanism. Each expectation has one of three actions on violation:

- `expect` — warn: the row passes through, the violation is recorded in the metrics. Use it for soft rules you want to watch before you enforce.
- `expect_or_drop` — drop the row from the output and count the drop. Use it for records that are genuinely unusable, as long as somebody watches the drop rate.
- `expect_or_fail` — halt the table update so nothing downstream publishes. Use it only for violations that make the output wrong rather than incomplete, such as a missing business key.

All three write pass and fail counts into the pipeline event log, which is itself a queryable Delta table — so expectation results become dashboards and alerts, not just log lines. The pattern many teams land on is quarantine: a negated expectation routes failing rows into their own table, so the main pipeline keeps its SLA and the bad rows are still recoverable.

### AUTO CDC: stop hand-writing merge logic

Change data capture used to mean hand-rolled MERGE statements: ordering, deduplication, partial updates, and schema drift, all solved separately in fragile SQL. AUTO CDC — formerly `APPLY CHANGES INTO` / `apply_changes()` — handles it declaratively. You describe the change feed and the target: the keys that identify a row, the `sequence_by` column that orders events (usually a log sequence number), which operation marks a delete, and whether history is kept. The pipeline handles out-of-order events, deletes, and SCD bookkeeping:

- **SCD Type 1** — overwrite in place; the target always shows the latest state.
- **SCD Type 2** — keep history, with validity columns marking when each version was current.

If a team is still writing custom MERGE logic for CDC, migrating to AUTO CDC is usually the biggest single improvement available, because it removes the most error-prone code in the pipeline.

### Pipeline settings: triggered vs continuous, development vs production

- **Triggered** runs the pipeline once and stops; **continuous** keeps it running, processing new data as it arrives. Triggered fits batch schedules; continuous fits streaming and near-real-time SLAs.
- **Development mode** reuses the cluster and skips retries, which makes iteration fast and cheap. **Production mode** retries and restarts on failure. Running a production pipeline in development mode is a classic interview trap: it works fine until the first transient failure, and then it stops.

### Medallion layering with declarative pipelines

Lakeflow pipelines are purpose-built for the bronze-silver-gold medallion pattern: bronze streaming tables land raw data incrementally, silver tables clean and validate it with expectations and AUTO CDC, and gold materialized views serve aggregated, business-ready data. Databricks recommends separating ingestion (bronze) from transformation (silver and gold) into distinct pipelines, so a failure in a downstream transformation does not block new raw data from landing. That separation is also a cost decision: bronze keeps ingesting cheaply while silver is being fixed.

### Unity Catalog integration

Pipelines publish into Unity Catalog, which means the tables they create carry the same governance as everything else: access control, lineage, and audit. The event log and the lineage graph are the two places to look when a pipeline is green but the data is wrong — the event log shows which expectations dropped or failed rows, and lineage shows which upstream table a wrong value came from.

### When declarative beats hand-written Spark — and when it does not

Declarative wins when the pipeline is a graph of tables with clear dependencies, incremental sources, and quality rules that should be enforced and measured. It wins on CDC, on medallion layering, and on anything that needs reliable retries and checkpointing. Hand-written Spark jobs still win when the logic is genuinely procedural — a one-off migration, a complex custom algorithm, or a job whose control flow does not fit a table graph. A principal engineer is expected to make that call explicitly, not to default to one or the other.

## Common Mistakes

- **Using a materialized view where a streaming table belongs.** Recomputing a full table on every update is the single most common source of wasted compute in declarative pipelines.
- **Silent data loss from `expect_or_drop`.** A drop rule with no alert on the drop rate deletes data nobody notices. Every drop expectation needs a rate alert, or a quarantine table.
- **Using `expect_or_fail` for a soft rule.** Failing the whole update because a non-critical field is missing turns a data-quality issue into an outage. Fail is for invariants only.
- **Running production pipelines in development mode.** No retries means the first transient failure stops the pipeline — and the failure is discovered by the downstream consumer, not by the platform.
- **One pipeline for bronze, silver, and gold.** A failure downstream blocks ingestion upstream. Separate them so raw data keeps landing while transformations are fixed.
- **Treating a green pipeline as correct data.** The framework guarantees execution, not business correctness. Expectations, grain checks, and reconciliation are what guarantee correctness.

## Related Reading

- [What Is Lakehouse Architecture?](/blog/what-is-lakehouse-architecture/) — The platform these pipelines build on.
- [Data Quality](/blog/data-quality/) — Why expectations belong in the pipeline definition.
- [Improving Data Quality](/blog/improving-data-quality/) — Quality practices beyond a single framework.
- [ETL Process](/blog/etl-process/) — The imperative pattern declarative pipelines replace.
- [Data Ingestion](/blog/data-ingestion/) — Getting source data into bronze tables.
- [Apache Spark](/blog/apache-spark/) — The execution engine underneath.

## Key Takeaways

- Declare what tables should contain; the framework owns ordering, incremental processing, retries, and checkpoints.
- Streaming tables for append-only incremental work, materialized views for fresh query results, views for shared logic.
- Expectations are metrics first and actions second: warn, drop, and fail map to monitoring, exclusion, and halting — and every drop needs watching.
- AUTO CDC replaces hand-written MERGE for CDC, with SCD Type 1 and Type 2 built in.
- Separate bronze ingestion from silver and gold transformation, and use triggered mode where the SLA allows it.
- A green pipeline means the run succeeded; the event log and lineage are where you verify the data is right.

## Resources

- Databricks — Data engineering — https://docs.databricks.com/en/data-engineering/
- Databricks — Auto Loader — https://docs.databricks.com/en/ingestion/auto-loader.html
- Databricks — Ingestion — https://docs.databricks.com/en/ingestion/index.html
- Databricks — Unity Catalog — https://docs.databricks.com/en/data-governance/unity-catalog/index.html
- Databricks — Delta Lake best practices — https://docs.databricks.com/en/delta/best-practices.html
- Databricks — Serverless compute — https://docs.databricks.com/en/compute/serverless.html
- Databricks — Lakeflow Jobs — https://docs.databricks.com/en/workflows/
