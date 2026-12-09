---
title: "Lambda vs Kappa Architecture"
description: "Lambda runs batch and streaming paths side by side, while Kappa replays one stream. Compare duplication, reprocessing, serving layers, and operating cost."
pubDate: 2027-06-23
author: "nitendratech"
category: "Data Engineering"
subcategory: "Streaming"
draft: false
tags: ["data-engineering", "streaming", "batch-processing", "data-pipeline", "distributed-systems"]
image: "/images/featured/lambda-vs-kappa-architecture.jpg"
imageAlt: "Lambda vs Kappa Architecture"
---

A data platform needs two things that pull in opposite directions. It needs low-latency results for dashboards, alerts, and serving. It also needs complete, correct results over all historical data. Lambda and Kappa are the two architectures that resolve this tension, and they differ in how much duplication they accept to do it.

## The Lambda Architecture

Lambda architecture, described by Nathan Marz, runs two parallel paths. The batch layer processes the full dataset, usually in a data lake or warehouse, and produces complete, accurate views. The speed layer processes recent events in a stream processor and produces fast, approximate views. The serving layer merges the two: recent data comes from the speed layer, historical data comes from the batch layer, and the query layer stitches them together.

The strength of Lambda is that each layer does what it is good at. The batch layer is simple, fault-tolerant, and easy to reason about, because it recomputes from immutable input. The speed layer is fast, because it processes only the recent window. The architecture works, and many large systems have run it in production for years.

The weakness is duplication. The same transformation logic is implemented twice, once in the batch framework and once in the stream framework. The two implementations drift apart. A bug fixed in one layer is forgotten in the other. A new field added to the batch job is missing from the speed layer. The serving layer must reconcile two different answers to the same question, and the reconciliation logic is itself a source of bugs.

## The Dual-Codebase Cost

The cost of Lambda is not the initial build. It is the ongoing operation. Two systems must be monitored, tuned, upgraded, and debugged. Two codebases must be kept in sync. An engineer debugging a discrepancy must determine whether the batch layer, the speed layer, or the serving layer is wrong, and the answer is often that two of them are right and the third is stale.

The cost grows with the team, not with the data. A small team running Lambda spends a disproportionate share of its time on the speed layer, which is the harder system to operate. A large team can afford the duplication, but it pays for it in coordination: every change to the transformation logic becomes a change in two places, reviewed by two sets of owners, deployed on two schedules.

Jay Kreps, writing from experience building real-time systems at LinkedIn, made the case that this duplication is not fixable. Frameworks that compile one program to both a batch and a stream target only provide the features supported by the intersection of the two systems, and they add a leaky abstraction on top of two already complex frameworks. The operational burden of running two systems remains regardless of how the code is written.

## The Kappa Architecture

Kappa architecture, proposed by Kreps as the alternative, removes the batch layer entirely. There is one log of immutable events, typically a Kafka topic with long retention, and one stream processing framework. The live job processes the stream continuously. When the logic changes or a bug is found, a second instance of the same job replays the retained log from the beginning, writes to a new output table, and the application switches to the new table when the replay catches up.

Kappa works because the stream processor is a generalization of the batch processor. A data-flow graph with checkpointing and continual output can process historical data as well as live data, given enough parallelism. The reprocessing job is the same code, on the same framework, reading the same input. There is nothing to keep in sync, because there is only one implementation.

The requirement is retention. The log must hold the full history that reprocessing needs, which means configuring retention for days or weeks instead of hours. Kafka stores data cheaply on commodity disks, so long retention is practical for most workloads. The trade-off is storage cost against the operational cost of a second system.

## Unified Streaming and Incremental Architectures

Modern lakehouse platforms have blurred the line further. A streaming job that writes to a Delta Lake or Iceberg table produces an incrementally updated table that also serves batch queries. Structured streaming with watermarking and state management handles the late-data problem that once required a separate batch pass. The table format provides ACID transactions, time travel, and schema enforcement, which removes the need for a separate batch system to guarantee correctness.

The unified pattern is: one ingestion path, one processing framework, one table format, and multiple consumers. A dashboard reads the gold table. A machine learning job reads the same table. A backfill is a replay of the log into a new table. The architecture is Kappa in spirit, with the table format providing the guarantees that Lambda once assigned to the batch layer.

## Low-Latency Serving Layers

The serving layer is where the two architectures converge. Both need a store that answers queries in milliseconds. The common choices are ClickHouse, Apache Pinot, and Apache Druid. All three are columnar, distributed, and designed for analytical queries over large datasets with low latency.

ClickHouse is a columnar database with strong compression and fast aggregations, and it is a good fit for log analytics and ad hoc queries. Apache Pinot is built for user-facing analytics, with real-time ingestion from Kafka and sub-second query latency on high-cardinality data. Apache Druid is designed for interactive exploration over event data, with fast ingestion and approximate aggregations.

The serving layer is chosen by query pattern, not by the upstream architecture. A Lambda system and a Kappa system can serve from the same Pinot cluster. The difference is in how the data gets there, not in where it lands.

## When Each Architecture Still Makes Sense

Lambda still makes sense when the batch and stream workloads genuinely differ. A system that runs heavy machine learning training over years of history and separately serves real-time recommendations may need two engines, because no single framework is best at both. A system with regulatory requirements for a separate, auditable batch computation may need the batch layer as a control, not as a convenience.

Kappa makes sense when the transformation logic is the same for history and for live data, which is the common case for event-driven pipelines. If the same aggregation, the same enrichment, and the same validation apply to an event whether it arrived a second ago or a month ago, there is no reason to implement them twice.

The decision is about operational cost, not about fashion. Lambda costs two systems and two codebases. Kappa costs log retention and a replay discipline. A team should choose the cost it is willing to pay, and it should revisit the choice when the workload changes.

## Related Reading

- [Apache Kafka](/blog/apache-kafka/) — the log that makes stream replay practical.
- [Apache Spark Streaming](/blog/apache-spark-streaming/) — stream processing on the Spark engine.
- [Apache Flink vs Apache Spark](/blog/apache-flink-vs-apache-spark/) — choosing a streaming engine.
- [Data Pipeline](/blog/data-pipeline/) — pipeline design fundamentals.
- [What Is Lakehouse Architecture?](/blog/what-is-lakehouse-architecture/) — the storage layer under both patterns.
- [Complex Event Processing](/blog/complex-event-processing/) — event-driven processing concepts.

## Key Takeaways

- Lambda architecture runs a batch layer for complete, accurate views and a speed layer for fast, approximate views, with a serving layer that merges them.
- The cost of Lambda is duplication: the same logic implemented twice, in two frameworks, operated as two systems, and kept in sync by hand.
- Kappa architecture removes the batch layer and replays a retained event log through the same stream processing job when logic changes or history must be recomputed.
- Unified streaming on a lakehouse table format provides the guarantees that Lambda once assigned to the batch layer, including ACID transactions and time travel.
- ClickHouse, Apache Pinot, and Apache Druid are the common low-latency serving layers, and the choice depends on query pattern rather than on the upstream architecture.
- Lambda still fits workloads where batch and stream genuinely differ, or where a separate batch computation is a regulatory control. Kappa fits the common case where the same logic applies to history and to live data.

## Resources

- Questioning the Lambda Architecture (Jay Kreps) — https://www.oreilly.com/radar/questioning-the-lambda-architecture/
- Lambda Architecture Glossary (Databricks) — https://databricks.com/glossary/lambda-architecture
- ClickHouse Documentation — https://clickhouse.com/docs
- Apache Pinot — https://pinot.apache.org/
- Apache Druid — https://druid.apache.org/
