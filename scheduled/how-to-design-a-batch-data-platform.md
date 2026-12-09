---
title: "How to Design a Batch Data Platform: Architecture and Trade-offs"
description: "A practical design walkthrough for a batch data platform, covering ingestion, storage layers, orchestration, reliability, and the trade-offs that matter at Lead and Principal level."
pubDate: 2027-03-10
category: "Data Engineering"
subcategory: "System Design"
author: "nitendratech"
tags: ["system-design", "data-engineering", "batch-processing", "data-pipeline", "distributed-systems"]
image: "/images/featured/how-to-design-a-batch-data-platform.jpg"
imageAlt: "How to Design a Batch Data Platform: Architecture and Trade-offs"
draft: false
---

A batch data platform collects data from many source systems, processes it on a schedule, and publishes clean and modeled datasets that analysts and applications can trust. The design looks simple on a whiteboard because the components are familiar. The difficult part is making the platform recover cleanly when a source is late, a schema changes, a job fails halfway through a run, or a historical window must be rebuilt. A strong design therefore starts with requirements and failure behavior, not with a list of tools.

## The Problem and Requirements

Design a batch data platform for a company that collects data from dozens of source systems, including transactional databases, software-as-a-service applications, log files, and partner feeds. The platform must deliver clean and modeled data to analysts every morning before business hours. This is a common data engineering system design prompt, and it tests whether an engineer can build the reliable system that most companies actually operate every day.

State the assumptions clearly before drawing the architecture. Suppose the platform ingests a few terabytes per day, runs most processing inside a nightly window of a few hours, and serves a few hundred analysts through a warehouse or lakehouse query engine. The freshness requirement is that data is complete and validated by a fixed morning deadline. Sources change schemas without warning, jobs fail in the middle of a run, and late-arriving records are normal rather than exceptional.

Clarify the service-level objective before choosing redundancy and retry budgets. A hard business commitment, such as regulatory reporting, needs stronger guarantees than a soft dashboard target. The answer also determines what the platform should do when the deadline is at risk. It may publish the previous complete dataset with a clear freshness warning, or it may hold publication until every required source has arrived. That policy should be agreed with consumers before an incident forces the decision.

## High-Level Architecture

The platform has four main stages: ingestion, storage, processing, and serving. Each stage needs a clear contract with the next stage so that failures can be isolated and runs can be repeated safely. The overall flow is a [data pipeline](/blog/data-pipeline/) in the practical sense: data moves through controlled stages, and every stage records what it received, what it produced, and whether the result passed validation.

### Ingestion

Pull data from sources on a schedule by using managed connectors or custom extraction jobs. Land everything in its raw form, exactly as received, in object storage partitioned by source and ingestion date. Do not transform data during extraction, because a transformation bug would then require another extraction from a source that may no longer hold the same data. A raw copy makes reprocessing possible and gives the platform a recovery point that does not depend on the source system.

Track every extraction in a manifest or control table that records the source, logical date, row counts, file counts, checksums where available, start and finish times, and completion status. The manifest is what allows downstream jobs to distinguish an empty source from a missing source. That distinction matters because an empty partition can be valid, while a missing delivery usually means the pipeline must wait or alert. Sound data ingestion design makes that state explicit instead of leaving operators to infer it from file listings.

### Storage

Use a layered layout with raw, cleaned and conformed, and business-modeled zones. These layers are often called bronze, silver, and gold. Store the data on object storage in an open table format such as Apache Iceberg or Delta Lake. The table format provides atomic commits, schema evolution, and snapshot history, which are the features that make batch reprocessing and rollback safer than overwriting folders of files.

Keep raw data for as long as retention policy and storage cost allow, because raw data is the recovery mechanism for logic errors. The cleaned layer should apply consistent types, deduplication, conformed keys, and basic validation. The modeled layer should present business-ready tables with stable names and documented definitions. This layered approach fits naturally inside a [lakehouse architecture](/blog/what-is-lakehouse-architecture/), where storage and compute are separated and several engines can read the same governed tables.

### Processing

A workflow orchestrator such as Apache Airflow schedules a directed acyclic graph of extraction, validation, transformation, modeling, and publication tasks. Large transformations can run on [Apache Spark](/blog/apache-spark/), while modeled warehouse layers can use SQL-based transformation tools. The engine choice matters less than the execution contract. Each task must be idempotent for a given logical date, which means that running it again produces the same output instead of appending duplicate rows.

Idempotency is what makes retries and backfills safe. A task should read a defined input window, write to a defined output partition or merge by a stable key, and commit the result atomically. It should not read the wall clock to decide which data belongs to the run, because a retry after midnight would then process a different window. The logical date must travel through the pipeline as a parameter from the orchestrator to every task.

### Serving

Analysts query the modeled layer through the warehouse or lakehouse engine. Publish datasets as versioned and documented products with named owners, not as an undifferentiated collection of tables. A semantic layer, or at minimum a curated set of certified tables, keeps metric definitions consistent across dashboards. The serving layer should also expose freshness information so that consumers can see which logical date a table represents and when it was last validated.

## Key Design Decisions and Trade-Offs

The first decision is extract, load, and transform versus extract, transform, and load. Landing raw data first and transforming it inside the platform is the usual default for batch systems because compute is elastic and reprocessing is comparatively cheap. The trade-off is higher storage use and a need for discipline so that the raw zone does not become an ungoverned swamp. The older [ETL process](/blog/etl-process/) pattern still fits when data must be masked or reduced before it can land, or when a source cannot be copied in raw form for legal or contractual reasons.

The second decision is incremental processing versus full refresh. Incremental processing costs less at scale, but it depends on reliable change capture or trustworthy watermark columns. Watermarks can mislead the pipeline when sources update old records, clocks skew between systems, or deletes are not represented as events. A mature design uses incremental loads for large fact tables, merge semantics for corrections, and periodic reconciliation against the source to detect drift. Small dimension tables often cost less to rebuild completely than to maintain with fragile incremental logic.

The third decision is orchestration granularity. One large nightly graph is simple to understand, but a single failure can block every dataset and make retries expensive. Domain-aligned pipelines isolate failures and let teams own their schedules, at the cost of more moving parts and cross-domain dependency management. Backfill support should settle the argument. Whatever structure is chosen, the platform must rerun any historical window without manual file surgery, so partitions, parameters, and dependencies must be designed around logical dates from the beginning.

Partitioning deserves the same care as engine selection. Partition by the date or key that queries and backfills actually use, and avoid creating very large numbers of tiny files that slow down planning and listing. File size, compaction, and snapshot retention are operational concerns, not afterthoughts, because they determine whether the nightly window stays predictable as data grows. Choosing an appropriate big data storage format helps, but layout discipline is what keeps reads efficient over time.

## Reliability, Quality, Governance, and Cost

Reliability comes from task-level retries with backoff, alerting on deadline risk rather than only on individual failures, and a clear policy for partial publication. Operators need to know which source is late, which datasets are blocked, and how much time remains before the deadline. A platform that only reports that a task failed forces people to reconstruct the business impact by hand during the incident.

Data quality must act as a gate rather than a report. Run checks at layer boundaries, including row-count reconciliation against the manifest, schema validation, null and uniqueness checks on keys, referential checks where they apply, and distribution checks on important measures. Quarantine failing data instead of loading it silently into modeled tables. Track freshness, volume, and schema changes for every dataset so that degradation becomes visible before users complain. These controls are the operational core of [data quality](/blog/data-quality/) in a batch platform.

Governance requires a catalog with ownership and classification, access control at the table and column level where sensitive fields require it, and retention policies for each layer. Audit records should show who accessed which dataset and when. Batch platforms move sensitive data in bulk, so access decisions should be enforced by the platform rather than by convention. Cost management follows the same ownership model. Attribute compute and storage cost to pipelines and domains so that expensive jobs are visible to the teams that can optimize them.

Cost is usually dominated by compute during the batch window and by steady storage growth. Right-size clusters for the window, because finishing in half the time at twice the cost is rarely worth it unless the deadline requires the headroom. Use incremental processing where it is safe, expire old snapshots deliberately, and compact small files on a schedule. The cheapest platform is not the goal. The goal is a predictable cost for a deadline that the business can rely on.

## Failure Modes

The classic failures should be named in the design rather than discovered in production. A source may deliver the same file twice, and an idempotent merge should absorb the duplicate without double counting. A source may deliver nothing, and the manifest check should catch the missing delivery before transformations run against an empty partition. A schema change may add a column, which the table format can evolve, or rename a column, which validation should reject loudly while quarantine engages.

A job may die halfway through a run, and task-level retry should resume from the last committed partition instead of restarting the whole night. A bad transformation may publish wrong numbers, and snapshot history should allow the table to roll back while the team fixes the logic and adds a quality gate. A late correction may arrive for a closed period, and the design must state whether that period is restated, adjusted in the next period, or handled through a controlled backfill. Naming these cases explicitly is a senior signal because it shows that the design has been operated, not merely drawn.

## Lead and Principal Depth

A Lead Data Engineer is expected to produce this architecture end to end, size the batch window, and reason about failure modes, retries, and data quality gates. A Principal Data Engineer is additionally expected to discuss multi-year evolution. That discussion includes when specific use cases justify streaming, how to migrate between table formats or engines without a flag-day cutover, and how build-versus-buy choices for ingestion and orchestration change over time.

Principal depth also includes cost attribution and chargeback models, data product ownership, and the organizational design that keeps the platform usable as it scales. A central platform team can provide shared ingestion, orchestration, and governance services, while domain teams own their datasets and quality rules. The balance between those responsibilities determines whether the platform accelerates delivery or becomes a ticket queue. Technology choices that ignore that operating model usually fail for organizational reasons long before they fail for technical reasons.

## Related Reading

- [What is a Data Platform?](/blog/data-platform/) — the platform capabilities that sit underneath individual pipelines.
- [Enterprise Data Warehouse Layers](/blog/enterprise-data-warehouse-layers/) — how layered storage supports reporting and analysis.
- [Data Observability in the Modern Data Tech Stack](/blog/data-observability-modern-data-tech-stack/) — monitoring freshness, volume, and schema change across datasets.

## Key Takeaways

- Land raw data first and treat the raw layer as the recovery mechanism for logic errors.
- Idempotent and date-partitioned tasks make retries, backfills, and late corrections safe.
- Quality checks must gate publication instead of merely reporting failures after consumers see them.
- Design explicitly for duplicate delivery, missing delivery, schema drift, and mid-run failure.
- At Principal level, the conversation expands to evolution, migration, cost ownership, and team topology.

## Resources

- Apache Airflow documentation — https://airflow.apache.org/docs/
- Apache Spark documentation — https://spark.apache.org/docs/latest/
- Apache Iceberg documentation — https://iceberg.apache.org/docs/latest/
- Delta Lake documentation — https://docs.delta.io/latest/index.html
