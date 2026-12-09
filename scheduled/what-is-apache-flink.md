---
title: "What is Apache Flink?"
description: "Apache Flink is a distributed stream processing framework built for stateful, event-time computation over unbounded data. What it is, how it works, its core concepts, and where it fits next to Kafka and Spark."
pubDate: 2027-04-12
author: "nitendratech"
category: "Data Engineering"
subcategory: "Flink"
draft: false
tags: ["streaming", "data-engineering", "distributed-systems", "apache-kafka", "data-pipeline"]
image: "/images/featured/what-is-apache-flink.jpg"
imageAlt: "What is Apache Flink?"
---

Most operational data arrives as a continuing stream: clicks, payments, sensor readings, application logs, and database changes. Batch processing answers questions about that data later, often in hourly or daily windows. Apache Flink exists for questions that cannot wait for the next batch. It processes events continuously, maintains state as events arrive, and emits results while the stream is still moving. This post explains Flink at study level from a data engineering perspective. It does not present Flink as a system the author has shipped, so the emphasis stays on concepts, architecture, and the trade-offs a team should evaluate before adoption.

## What is Apache Flink?

Apache Flink is an open-source distributed processing framework designed for stateful stream processing. It reads unbounded streams, applies transformations, remembers relevant history in managed state, and reasons about event time rather than only arrival time. Flink began in the Stratosphere research project and became an Apache top-level project in 2014. It also supports batch processing, treating a bounded dataset as a stream that eventually ends.

The streaming-first design is the central idea. A Flink job is a long-running dataflow rather than a sequence of independent batch tasks. Sources produce records, operators transform and aggregate them, and sinks write results to systems such as Kafka topics, databases, files, or lakehouse tables. The runtime distributes that dataflow across a cluster, partitions work by key where required, and recovers state after failures.

## Core concepts

### Streams, operators, and dataflows

A Flink program defines a dataflow graph. Sources read from systems such as [Apache Kafka](/blog/apache-kafka/), files, sockets, or database change streams. Transformations such as map, filter, keyBy, joins, and window aggregations process records. Sinks publish the output. Developers can write jobs with the DataStream API in Java or Python through PyFlink, or use Flink SQL and the Table API for relational stream processing.

The API choice affects control and maintainability. SQL is productive for filtering, aggregation, joins, and windowed analytics. The DataStream API gives finer control over state, timers, process functions, and complex event patterns. Teams should choose based on the logic they must express and the skills they can support, not on the assumption that one API is always more serious than the other.

### State

State separates real stream processing from simple event passing. Counting orders per customer, maintaining a running balance, detecting repeated failed logins, and joining two streams all require memory of earlier events. Flink manages keyed state by partitioning it with the key, so the operator handling a customer can access that customer's state locally. State backends store this data in memory structures or in RocksDB, depending on configuration and scale.

Managed state creates responsibilities. State can grow without bound if keys never expire or windows never clean up. Teams need time-to-live settings, window cleanup, and monitoring for state size and checkpoint duration. Schema changes to state also need a deployment plan because a long-running job may carry state across versions. Savepoints help with planned upgrades and migration, but they do not remove the need to test compatibility.

### Event time, watermarks, and late data

Events often arrive late or out of order. A mobile device may send an event after reconnecting, and a payment provider may deliver a confirmation after later transactions have already arrived. Flink can process by event time, which is when the event occurred, instead of processing time, which is when the system received it. Watermarks express progress in event time. A watermark at a given timestamp signals that the system believes events up to that point are complete enough for windows to emit results.

Watermark strategy is a correctness and latency trade-off. Waiting longer for late events improves completeness but delays output. Emitting sooner improves freshness but increases the chance that late records miss a window or require an update. Allowed lateness, side outputs for late events, and downstream correction handling should be designed explicitly. A dashboard that looks real-time but silently drops late financial events is not correct merely because it is fast.

### Checkpoints, savepoints, and exactly-once processing

Flink periodically creates checkpoints, which are coordinated snapshots of operator state and source positions. If a task fails, Flink restores state from a checkpoint and resumes reading from the recorded positions. This mechanism protects the internal consistency of the job. End-to-end exactly-once behavior also depends on sources that can replay and sinks that support transactions or idempotent writes. Without those properties, a job may recover its state correctly while still duplicating output in an external system.

Savepoints serve a different operational purpose. They are manually triggered snapshots used for upgrades, scaling changes, or moving a job. Checkpoints are primarily for failure recovery. Confusing the two leads to weak upgrade plans. Production readiness includes testing restore behavior, checkpoint storage reliability, recovery time, and the effect of backpressure during restart.

### Windows and joins

Aggregations over an unbounded stream need boundaries. Tumbling windows divide time into fixed, non-overlapping intervals. Sliding windows overlap and emit more frequently. Session windows group activity separated by gaps. Flink evaluates these windows with event-time or processing-time semantics and manages the state behind them.

Stream joins require similar care. An interval join matches events from two streams within a time bound, while a regular join may need to retain state for keys that could match later. Retention settings determine memory use and correctness. A join without a sensible bound can accumulate state indefinitely. This is one reason stream processing design begins with time semantics and state lifecycle, not only with transformation logic.

## A simple example

Counting orders per customer over five-minute windows in Flink SQL looks compact:

```sql
SELECT
  customer_id,
  TUMBLE_START(event_time, INTERVAL '5' MINUTE) AS window_start,
  COUNT(*) AS order_count
FROM orders
GROUP BY customer_id, TUMBLE(event_time, INTERVAL '5' MINUTE);
```

Behind that query, Flink partitions records by customer, maintains window state, advances watermarks, checkpoints progress, and emits a result when each window closes. The example also hides decisions that production code must make. The team must define how event time is extracted, how much lateness is allowed, where results are written, how duplicates are handled, and what happens when the sink is unavailable.

## Where Flink fits

Kafka is Flink's most common partner. Kafka provides a durable, replayable event log, while Flink computes continuously over that log. This pairing supports fraud detection, live metrics, alerting, continuous ETL, change data capture processing, and real-time feature computation. Flink can also read files and databases through connectors and write to lakehouses, warehouses, search systems, and operational stores.

Deployment options include Kubernetes, YARN, standalone clusters, and managed services. The right choice depends on operational maturity. A team adopting Flink must monitor consumer lag, backpressure, checkpoint failures, state size, watermark delay, restart counts, and sink errors. Managed services reduce cluster work, but they do not design state retention, late-data policy, or exactly-once sinks for the team.

Flink is not the right answer for every pipeline. If the business needs a daily report, batch processing is simpler and cheaper to operate. If events only need routing or light enrichment, a simpler streaming or messaging pattern may be enough. Flink earns its complexity when low latency, event-time correctness, large state, or sophisticated pattern detection are real requirements.

## Flink and Spark Structured Streaming

[Apache Spark Streaming](/blog/apache-spark-streaming/) and Structured Streaming bring streaming into the Spark ecosystem. Spark began as a batch engine, and its streaming model has historically centered on micro-batches, although processing modes and capabilities continue to evolve. Its strength is unity across batch processing, SQL, machine learning, and streaming for teams already standardized on Spark.

Flink was designed streaming-first, with per-event processing, mature event-time semantics, and extensive state management. Teams that need the lowest latency and complex stateful logic often evaluate Flink first. Teams that value one engine for batch and streaming often stay with Spark. The comparison in [Apache Flink vs Apache Spark](/blog/apache-flink-vs-apache-spark/) explores that decision in more depth. Many platforms run both because different workloads have different freshness and state requirements.

## Practical evaluation checklist

Before adopting Flink, a team should prototype with production-like event rates, key cardinality, late data, and failure injection. Measure checkpoint duration, state growth, recovery time, end-to-end latency, and sink behavior during restarts. Test schema evolution for events and state. Confirm that operators can explain watermark delay and backpressure from dashboards rather than guessing. These checks reveal whether the organization is ready for the operational model, not only whether the API can express the logic.

## Related Reading

- [Complex event processing explained](/blog/complex-event-processing/) — pattern detection across event streams.
- [Messaging, queues, and task scheduling](/blog/messaging-queues-and-task-scheduling/) — the messaging layer that often feeds stream processors.
- [Data pipelines in data engineering](/blog/data-pipeline/) — where continuous processing fits in a broader platform.
- [Apache Spark and large-scale analytics](/blog/apache-spark/) — the batch and unified analytics engine often compared with Flink.

## Key Takeaways

- Flink is a streaming-first framework for unbounded data, event time, managed state, and continuous results.
- Watermarks, state retention, and late-data policy determine whether streaming output is both fresh and correct.
- Checkpoints protect job state, while end-to-end exactly-once behavior also depends on replayable sources and suitable sinks.
- Kafka commonly stores the event log while Flink computes over it.
- Flink earns its complexity when latency, state, or event-time requirements exceed what batch or simpler streaming can handle.

## Resources

- Apache Flink documentation — https://nightlies.apache.org/flink/flink-docs-stable/
- Apache Flink project — https://flink.apache.org/
- Flink SQL and Table API documentation — https://nightlies.apache.org/flink/flink-docs-stable/docs/dev/table/overview/
