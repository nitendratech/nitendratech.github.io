---
title: "Spark Structured Streaming in Production"
description: "Spark Structured Streaming in production: event time, watermarks, triggers, output modes, state stores, exactly-once delivery, and schema evolution."
pubDate: 2027-04-26
author: "nitendratech"
category: "Data Engineering"
subcategory: "Spark"
draft: false
tags: ["apache-spark", "streaming", "data-pipeline", "apache-kafka", "distributed-systems"]
image: "/images/featured/spark-structured-streaming-in-production.jpg"
imageAlt: "Spark Structured Streaming in Production"
---

Spark Structured Streaming is the streaming engine built on the Spark SQL and DataFrame APIs: you write a query against a streaming source as if it were a table, and Spark runs it continuously as new data arrives. It replaced the old DStream API as the way to build production streaming pipelines in Spark, and it is the pragmatic default for stream processing in a Spark shop. A streaming job that works in a demo is not a production system — this post covers the parts interviewers ask about when they want to know whether you have run one: event time, watermarks, state, delivery guarantees, and failure recovery.

## Key Concepts

### Structured Streaming vs the old DStream API

The old Spark Streaming API (DStreams) processed data in small batches of RDDs, with a separate API for windows and state. Structured Streaming treats a stream as an unbounded table: every new record is a row appended to that table, and your query is a standard DataFrame query. The advantages are the same ones the batch API has — the Catalyst optimizer, Tungsten execution, and one API for batch and streaming. A practical consequence interviewers care about: the same code can run in batch mode against a file and in streaming mode against Kafka, which makes testing a streaming pipeline far easier than testing a DStream job.

### Event time vs processing time

Every streaming event has two clocks. **Event time** is when the event actually happened, stamped on the record by the source system. **Processing time** is when your job sees the record. The two diverge whenever data arrives late — a phone uploads buffered events hours after they occurred, a producer retries, a partition lags. Aggregations grouped by processing time answer "what did we see in the last five minutes", which is rarely the question anyone wants answered. Aggregations grouped by event time answer "what happened in each five-minute window", which is the question dashboards and downstream models actually ask. Always aggregate on event time; processing time is a debugging signal, not a business dimension.

### Watermarks and late data

A watermark is the job's statement about how late data is allowed to be: "I will wait this long for late events, then close the window." With a watermark of 10 minutes, a window ending at 12:00 stays open until the job has seen an event timestamped after 12:10, then its results are emitted and its state is dropped. The watermark is a trade-off, not a setting to guess: a short watermark emits results sooner but drops more late data; a long watermark keeps results accurate longer but holds state longer and delays output. Interviewers want the reasoning: a payments feed where a late event changes a total needs a long watermark; a live dashboard counting page views can live with a short one. Late data that arrives after the watermark is dropped by default in most sinks — say that out loud, and say how you would know it happened (a dropped-records metric), because silent data loss is the failure mode that matters.

### Triggers: when the query runs

A trigger controls how often the streaming query executes. The default trigger runs micro-batches back to back as fast as possible. A fixed-interval trigger (`Trigger.ProcessingTime("30 seconds")`) runs on a schedule, which is the right choice when the sink is expensive to write to or the downstream consumer only needs a refresh every minute. A one-time trigger (`Trigger.Once()`) runs a single micro-batch and stops, which is how you run a streaming query as a scheduled batch job — useful for backfills and for pipelines that only need to catch up once an hour. Continuous processing (`Trigger.Continuous`) processes records one at a time with millisecond latency, but it supports only a subset of operations and is rarely the right default. The rule of thumb: default trigger for low latency, fixed interval for cost control, once for scheduled catch-up.

### Output modes: append, update, complete

The output mode decides which rows the query writes on each micro-batch. **Append** writes only new rows — the only mode that works with sinks that cannot update, such as plain files and Kafka topics. **Update** writes rows that changed since the last batch — the mode for aggregations with watermarks, where a window's result can be revised while the window is still open. **Complete** rewrites the entire result table on every batch — workable only for small result sets, such as a top-ten list. The common interview mistake is proposing append mode for a windowed aggregation: append cannot emit a window result until the watermark has passed and the window is final, so results arrive late; update mode is the correct answer there.

### State management and state stores

Any stateful operation — a windowed aggregation, a stream-stream join, a deduplication — keeps state between micro-batches. Spark stores that state in a state store, backed by memory with a write-ahead log and periodic snapshots to the checkpoint location. Two things interviewers check. First, **state grows**: without a watermark, a windowed aggregation keeps every window's state forever, and the job eventually runs out of memory. The watermark is what lets Spark evict old state. Second, **state is versioned with your code**: changing the query's stateful logic (a different grouping key, a different watermark) against an existing checkpoint location can fail or silently produce wrong results. The standard practice is to treat the checkpoint location as part of the deployment — a new query shape gets a new checkpoint location, and a backfill replays from the source.

### Exactly-once: what it really means

Structured Streaming offers end-to-end exactly-once semantics, but only when the sink cooperates. The mechanism is: the query writes each micro-batch idempotently and records the batch id in the checkpoint; on recovery it replays from the last committed batch. The sink must therefore support idempotent writes or transactional commits — Delta Lake and JDBC sinks with idempotent upserts do; a plain file sink with append mode can produce duplicates if a batch is retried after a partial write. The honest interview answer is "effectively-once": at-least-once delivery from the source, idempotent writes at the sink, and deduplication on a stable event id as the safety net. If the sink cannot do any of those, say so and name the duplicate risk instead of claiming exactly-once.

### Schema evolution in streams

Streams run for months, and upstream schemas change. Structured Streaming reads the source schema at query start; a new column in Kafka or a new field in JSON does not automatically appear in the output. The patterns that work: parse the raw payload as a string and apply a schema you control, so a new field can be added without restarting the job; or use a Schema Registry with a compatible evolution policy (backward-compatible changes only) and let the consumer tolerate unknown fields. The pattern that fails: letting the query infer the schema from the first batch and hoping the source never changes. Say how you would detect a schema change (a schema-mismatch metric, a dead-letter queue for unparseable records) — detection is the half interviewers forget to ask about, and the half that matters in production.

### Structured Streaming vs Flink vs Kafka Streams

The three are different tools for different shapes of problem. **Structured Streaming** is the right default in a Spark shop: one API and one cluster for batch and streaming, the Catalyst optimizer, and Delta Lake as the sink. Its weakness is stateful streaming at very large scale and sub-second latency, where micro-batch overhead shows. **Flink** is the specialist: true event-time processing, rich stateful operators, and exactly-once with checkpointing built into the runtime — the right choice when the pipeline is a complex stateful application (session windows, CEP, stateful joins) rather than a Spark job that also streams. **Kafka Streams** is a library, not a cluster: it runs inside your application, which makes it the simplest choice for a small transformation close to Kafka, and the wrong choice for anything that needs a shared cluster or SQL. The interview answer is not a ranking; it is the trade-off per use case.

## Common Mistakes

- **Aggregating on processing time.** The totals look right in a demo and are wrong in production, because late events land in the wrong window. Aggregate on event time, always.
- **No watermark on a stateful query.** State grows without bound until the job dies. A watermark is not optional for a windowed aggregation or a stream-stream join.
- **Claiming exactly-once for any sink.** Exactly-once is a property of the query plus the sink. If the sink cannot write idempotently, you have at-least-once with a duplicate risk — say so.
- **Reusing a checkpoint location after changing the query.** Stateful logic changes against an old checkpoint can fail or produce wrong results silently. A new query shape gets a new checkpoint location.
- **Treating a trigger as a latency guarantee.** A fixed-interval trigger of 30 seconds does not mean results are 30 seconds fresh — it means the query runs every 30 seconds, plus the time the batch itself takes. Name both.
- **No dead-letter path for bad records.** One malformed record can stall a stream or be dropped silently. Unparseable records belong in a dead-letter queue with an alert, not in a log line nobody reads.

## Related Reading

- [Apache Spark Streaming](/blog/apache-spark-streaming/) — The earlier streaming model Structured Streaming replaced.
- [Apache Kafka](/blog/apache-kafka/) — The most common streaming source and sink.
- [Apache Flink vs Apache Spark](/blog/apache-flink-vs-apache-spark/) — Choosing a streaming engine on workload fit.
- [Complex Event Processing](/blog/complex-event-processing/) — Event patterns beyond simple aggregation.
- [Apache Spark](/blog/apache-spark/) — The engine underneath the streaming query.
- [Data Pipeline](/blog/data-pipeline/) — Where streaming jobs fit in pipeline design.

## Key Takeaways

- Structured Streaming treats a stream as an unbounded table and runs a normal DataFrame query against it — the same code can run in batch and streaming mode, which makes testing far easier than the old DStream API.
- Aggregate on event time, and use a watermark to bound lateness and evict state: the watermark value comes from the source's measured lateness distribution, and late records dropped after it need a visible metric.
- Append mode is for sinks that cannot update; update mode is for windowed aggregations; complete mode is only for small result sets.
- Exactly-once is effectively-once: at-least-once delivery, idempotent writes, and deduplication on a stable event id — and it only holds if the sink cooperates.
- A checkpoint location is part of the deployment: a new query shape gets a new checkpoint location, and a backfill replays from the source.
- Structured Streaming is the pragmatic default in a Spark shop; Flink is the specialist for complex stateful streaming; Kafka Streams is the simplest choice for a small transformation close to Kafka.

## Resources

- Apache Spark Structured Streaming Programming Guide — https://spark.apache.org/docs/latest/structured-streaming-programming-guide.html
- Apache Spark Structured Streaming + Kafka Integration Guide — https://spark.apache.org/docs/latest/structured-streaming-kafka-integration.html
- Apache Flink: Stateful Stream Processing — https://nightlies.apache.org/flink/flink-docs-stable/docs/concepts/stateful-stream-processing/
- Apache Kafka Streams — https://kafka.apache.org/documentation/streams/
- Delta Lake — https://delta.io/
- Exactly-Once Semantics Are Possible: Here's How Apache Kafka Does It (Confluent) — https://www.confluent.io/blog/exactly-once-semantics-are-possible-heres-how-apache-kafka-does-it/
