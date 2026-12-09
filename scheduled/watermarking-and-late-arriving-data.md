---
title: "Watermarking and Late-Arriving Data in Streaming Pipelines"
description: "Watermarks and late-arriving data in streaming pipelines: event time, allowed lateness, state cleanup, idempotent reprocessing, and tuning trade-offs."
pubDate: 2027-06-21
author: "nitendratech"
category: "Data Engineering"
subcategory: "Streaming"
draft: false
tags: ["streaming", "data-pipeline", "apache-spark", "apache-kafka", "distributed-systems"]
image: "/images/featured/watermarking-and-late-arriving-data.jpg"
imageAlt: "Watermarking and Late-Arriving Data in Streaming Pipelines"
---

Every streaming pipeline eventually faces the same problem. An event happened at 10:00, but it arrives at 10:07. A mobile device went offline, a network queue backed up, or a producer restarted and replayed its buffer. The pipeline must decide what to do with data that arrives after its time has passed. Watermarks are the mechanism that makes that decision explicit.

## Event Time vs Processing Time

Event time is when something happened in the real world. A click occurred at 10:00:14. A sensor reading was taken at 10:00:02. Processing time is when the pipeline sees the event, which may be seconds or hours later. A correct streaming pipeline aggregates on event time, because the business question is about when events happened, not when the pipeline happened to receive them.

Processing time is easier to implement and wrong for most analytics. A daily revenue report computed on processing time shifts revenue between days whenever a producer lags. A fraud detector that scores on processing time treats a delayed transaction as a new transaction. Event time is the only clock that matches the business semantics, and it requires the pipeline to handle events that arrive out of order.

## Out-of-Order Events

Out-of-order arrival is normal, not exceptional. A distributed producer writes to multiple partitions, and the consumer reads them at different rates. A mobile client reconnects after a tunnel and sends a burst of buffered events. A retry loop delivers a duplicate after the original was already processed. The pipeline cannot assume that event timestamps increase monotonically, and any windowed aggregation that assumes ordered input will silently drop or misplace data.

The problem is bounded in most systems. Events are usually late by seconds or minutes, not by days. A pipeline that waits indefinitely for late data never emits results. A pipeline that emits immediately drops late data. Watermarks define the point between those two failures.

## What a Watermark Is

A watermark is a timestamp that asserts no event with an earlier event time will arrive. When the watermark reaches 10:05, the pipeline treats all windows ending at or before 10:05 as complete and emits their results. Any event arriving later with an event time before 10:05 is late data, and the pipeline must handle it according to its late-data policy.

Watermarks are generated from the input stream. A common strategy is to track the maximum event time observed so far and subtract a bounded delay, such as two minutes. If the newest event is timestamped 10:07, the watermark is 10:05. The delay is the pipeline's tolerance for lateness, and it is the single most important tuning parameter in an event-time pipeline.

Watermarks can also be generated from a source. A Kafka consumer can derive a watermark from the timestamps of the records it has read. A periodic watermark generator emits a new watermark on a fixed interval. An idle-source watermark handles partitions that stop producing, so a single silent partition does not hold the watermark back forever.

## Watermark Tuning

The watermark delay trades completeness against latency. A short delay emits results quickly but drops more late data. A long delay captures more late data but holds results back, which delays dashboards, alerts, and downstream consumers. There is no universal value. The right delay depends on the lateness distribution of the source, which is a measurable property of the data.

Measure first. Compute the distribution of the gap between event time and processing time over a representative period. If 99 percent of events arrive within 90 seconds, a two-minute watermark captures nearly everything at a two-minute latency cost. If the 99th percentile is 20 minutes, a two-minute watermark will drop a meaningful fraction of events, and the pipeline needs a longer delay or a different late-data strategy.

A watermark that is too aggressive is the most common streaming bug. It produces results that look correct, because the pipeline emits on schedule and the output has the right shape. The error is invisible until someone reconciles the stream output against the source system and finds missing events. The fix is measurement, not intuition.

## Allowed Lateness Windows

Allowed lateness is the second line of defense. After a window closes, the pipeline keeps its state for a defined period and accepts late events that arrive within that window. A late event triggers an updated result, which is emitted as a correction. The window is typically a multiple of the watermark delay, such as one hour of allowed lateness on a five-minute watermark.

Allowed lateness costs state. The pipeline must retain window state for the full lateness period, which increases memory and checkpoint size. It also costs correctness downstream, because consumers must handle updated results. A dashboard that shows a value changing after it was first displayed is confusing, and a downstream table that cannot upsert will double-count.

Use allowed lateness where corrections are cheap and completeness matters, such as daily aggregates that feed a report. Avoid it where the output is an irreversible action, such as sending an alert or charging a customer, because the correction cannot undo the action.

## Idempotent Backfill and Reprocessing

Watermarks and allowed lateness handle routine lateness. They do not handle the case where a bug corrupted a week of output, or where the business logic changed and history must be recomputed. That is the job of backfill and reprocessing, and it must be idempotent.

An idempotent backfill produces the same output no matter how many times it runs. The practical way to achieve this is to write results with a deterministic key, such as the window start time and the grouping key, and to overwrite rather than append. A backfill that appends will double-count every event it reprocesses. A backfill that overwrites by key will converge to the correct result.

Reprocessing should run as a separate job against the retained source data, writing to a new output table. When the new job catches up, the application switches to the new table. This pattern, borrowed from the Kappa architecture, keeps the live pipeline untouched while the corrected data is produced, and it allows an instant rollback by switching back to the old table.

## The Failure Mode When Watermarks Are Wrong

A watermark set too low drops late data silently. The pipeline looks healthy, the output looks complete, and the error is only visible in reconciliation. A watermark set too high delays results until they are useless. An alert that arrives an hour late is not an alert. A watermark that never advances, because a single idle partition holds it back, stalls the entire pipeline.

The failure mode is worse in pipelines that join streams. A join on event time waits for both sides to advance past the window. If one side's watermark lags, the join emits nothing, and the downstream consumer sees a gap rather than a delay. The fix is the same in every case: measure the lateness distribution, set the watermark from the measurement, monitor the gap between event time and watermark as a metric, and alert when it grows.

## Related Reading

- [Apache Spark Streaming](/blog/apache-spark-streaming/) — Streaming execution models in Spark.
- [Apache Kafka Important Components](/blog/apache-kafka-important-components/) — Where event timestamps originate.
- [Complex Event Processing](/blog/complex-event-processing/) — Windowing and event patterns.
- [Apache Flink vs Apache Spark](/blog/apache-flink-vs-apache-spark/) — Engine differences for event-time processing.
- [Stateless and Stateful Systems](/blog/stateless-stateful-systems/) — Why watermark state must be bounded.
- [Data Pipeline](/blog/data-pipeline/) — Pipeline design around streaming jobs.

## Key Takeaways

- Event time is when something happened. Processing time is when the pipeline saw it. Correct streaming aggregates on event time.
- Out-of-order arrival is normal in distributed systems, and a pipeline that assumes ordered input will silently drop or misplace data.
- A watermark asserts that no earlier event will arrive, and it is the mechanism that decides when a window is complete.
- The watermark delay trades completeness against latency, and it must be set from the measured lateness distribution, not from intuition.
- Allowed lateness keeps window state open for corrections, which costs memory and requires downstream consumers to handle updated results.
- Backfill and reprocessing must be idempotent, writing by deterministic key and overwriting rather than appending, so a re-run converges to the correct result.
- A wrong watermark fails silently, either by dropping late data or by delaying results, so the gap between event time and watermark should be monitored as a metric.

## Resources

- Apache Flink: Watermarks — https://nightlies.apache.org/flink/flink-docs-stable/docs/dev/datastream/event-time/generating_watermarks/
- Apache Spark Structured Streaming Programming Guide — https://spark.apache.org/docs/latest/structured-streaming-programming-guide.html
- Apache Beam Programming Guide: Watermarks — https://beam.apache.org/documentation/programming-guide/
- Apache Kafka Streams Documentation — https://kafka.apache.org/documentation/streams/
