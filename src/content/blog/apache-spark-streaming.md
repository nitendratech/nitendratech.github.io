---
title: "Introduction to Apache Spark Streaming"
description: "An introduction to Apache Spark Streaming — what it is, its use cases, stateless and stateful transformations, and how it differs from Spark batch processing."
pubDate: 2017-10-04
author: "nitendratech"
updatedDate: 2026-12-08
category: "Data Engineering"
subcategory: "Spark Streaming"
draft: false
tags: ["apache-spark", "streaming", "distributed-systems", "batch-processing"]
image: "/images/featured/apache-spark-streaming.jpg"
imageAlt: "Introduction to Apache Spark Streaming"
---

Apache Spark Streaming processes continuously arriving data with the same engine that [Apache Spark](/blog/apache-spark/) uses for batch workloads. Sources such as Apache Kafka, files landing in cloud storage, and message systems feed the stream. The application transforms records as they arrive and writes results to tables, files, databases, or dashboards.

The current API is Structured Streaming, which treats a stream as an unbounded table and lets developers write batch-like DataFrame and SQL queries against it. The older DStream API remains in the codebase for compatibility but is a legacy interface, and new applications should use Structured Streaming.

## Why Streaming Instead of Batch

Batch processing collects data for a period and processes it in a scheduled run. That model is simple, economical, and correct for reports that tolerate hours of delay. Streaming reduces the delay between an event occurring and a system reacting to it, which matters when the reaction itself has a deadline.

Fraud checks, operational alerts, inventory updates, and live dashboards lose value as latency grows. A batch job that runs every hour cannot block a fraudulent transaction or warn an operator about failing equipment in time. Streaming exists for those cases, and it costs more operational complexity than batch, so the latency requirement should justify it.

Spark occupies a middle position in the streaming landscape. Its micro-batch execution model processes data in small batches at short intervals, which delivers latencies measured in seconds for many workloads. Systems that require single-digit millisecond responses usually choose a record-at-a-time engine instead.

## Common Use Cases

Streaming ETL continuously cleans, validates, and aggregates incoming records before writing them to a warehouse or lakehouse table. This pattern replaces a chain of hourly batch jobs with a single always-running application and keeps curated tables close to real time.

Triggering applications watch for conditions and act immediately. An anomalous sensor reading, a failed payment pattern, or a breached threshold fires an alert or a downstream action without waiting for a scheduled job.

Data enrichment joins live events with reference data. A clickstream event gains product details, a transaction gains account attributes, and a device reading gains location metadata. Enrichment at ingest time simplifies every downstream consumer.

## Structured Streaming as an Unbounded Table

Structured Streaming models input as a table that grows forever. A query defines the result table, and the engine incrementally updates that result as new rows arrive. Developers write the same selections, filters, aggregations, and joins they would write for a static table.

```python
from pyspark.sql import SparkSession
from pyspark.sql.functions import col, window, count

spark = SparkSession.builder.appName("event-counts").getOrCreate()

events = (
    spark.readStream.format("kafka")
    .option("kafka.bootstrap.servers", "broker1:9092,broker2:9092")
    .option("subscribe", "clickstream")
    .load()
    .selectExpr("CAST(value AS STRING) AS payload", "timestamp")
)

counts = (
    events.groupBy(window(col("timestamp"), "5 minutes"))
    .agg(count("*").alias("event_count"))
)

query = (
    counts.writeStream.format("console")
    .outputMode("complete")
    .start()
)
query.awaitTermination()
```

Three concepts in this example carry most of the programming model. The read stream defines the source. The transformation describes the result. The write stream starts a continuous query that runs until the application stops it or it fails.

## Stateless and Stateful Transformations

Stateless transformations process each record independently of earlier records. Filtering invalid events, parsing payloads, projecting columns, and enriching with a static lookup are stateless operations. They scale easily and hold no memory between micro-batches.

Stateful transformations depend on data seen earlier. Aggregations over time windows, deduplication, stream-to-stream joins, and session grouping all maintain state. The engine stores that state in a state store backed by checkpoint storage, and state size becomes a capacity planning concern on long-running queries.

| Transformation type | Examples | State held |
| --- | --- | --- |
| Stateless | Filter, map, parse, project | None |
| Stateful aggregation | Windowed counts and sums | Per-key aggregates |
| Deduplication | Drop duplicates by identifier | Seen identifiers |
| Stream-stream join | Join two event feeds | Buffered rows from both sides |

Watermarks bound how long state must be retained. A watermark declares how late event-time data may arrive before the engine considers a window complete and discards its state. Without a watermark, aggregation state grows without limit and eventually exhausts memory or disk.

Event time and processing time must stay distinct in design discussions. Event time records when something happened at the source. Processing time records when Spark handled it. Correct windowed results use event time, because network delays and source outages otherwise shift records into the wrong windows.

## Sources, Sinks, and Exactly-Once Processing

Kafka is the most common Structured Streaming source because it retains a replayable log with offsets. File sources monitor a directory or object store prefix for new files, which suits producers that drop micro-batches as files. Socket sources exist for testing and do not belong in production.

Sinks include files and lakehouse tables, Kafka topics, databases through the foreach batch pattern, and console output for debugging. The foreach batch pattern hands each micro-batch to ordinary batch code, which opens integration options that native sinks do not cover.

Exactly-once semantics depend on the combination of a replayable source, checkpointing, and an idempotent or transactional sink. Checkpointing records offsets and state so a restarted query resumes where it stopped. Writing to a sink that cannot deduplicate replays can still produce duplicates after a failure, so engineers verify the guarantee end to end rather than assuming the engine provides it alone.

## The Legacy DStream API

The original Spark Streaming API, called DStreams, represented a stream as a sequence of resilient distributed datasets, one per batch interval. Developers applied RDD transformations to each batch and used window operations and state tracking functions for stateful logic.

DStreams taught the industry the micro-batch model and served many production systems. The API is now legacy. It lacks the DataFrame optimizer, event-time watermarking, and the unified batch and streaming semantics that Structured Streaming provides. Existing DStream jobs continue to run, but migration to Structured Streaming is the standard recommendation when such jobs need significant change.

## Streaming Compared with Batch in Spark

Batch and streaming share the Spark SQL engine, the DataFrame API, and most transformation logic. A query developed against a static table often converts to a streaming query by changing the read and write calls. That reuse reduces code duplication between historical backfills and live processing.

Operational behavior differs sharply. A batch job runs, finishes, and releases resources. A streaming query runs continuously, so deployment, monitoring, state management, and failure recovery become permanent concerns. Resource allocation must handle steady load plus bursts, and backpressure mechanisms protect the application when input rates spike.

Latency and throughput trade against each other through the trigger interval. Shorter intervals reduce latency but add scheduling overhead per micro-batch. Longer intervals improve efficiency and suit pipelines where minute-level freshness is sufficient. Engineers tune the interval against a stated freshness requirement instead of minimizing it by default.

## Production Considerations

Checkpoint location design deserves early attention. Checkpoints hold offsets and state, so they belong on durable, reliable storage, and each query needs its own checkpoint directory. Deleting or sharing checkpoints corrupts recovery behavior in ways that surface only during an incident.

Monitoring should track input rate, processing rate, batch duration, state size, and end-to-end latency. A query whose processing rate falls behind its input rate accumulates lag that grows until intervention. Alerting on lag and batch duration catches that condition while recovery is still cheap.

Late data policy is a business decision expressed in technical settings. Watermark duration, allowed lateness, and output mode together decide whether a late record updates a published aggregate or drops silently. Finance and billing pipelines usually accept longer delays for correctness, while operational dashboards favor speed.

## Choosing Spark Streaming

Spark Structured Streaming fits teams that already run Spark for batch and need second-to-minute latency with SQL and DataFrame skills. It also fits lakehouse architectures where streaming writes land in the same tables that batch jobs and analysts query.

## Related Reading

- [Understanding difference between Stateless and Stateful Systems](/blog/stateless-stateful-systems/) — Stateless and stateful systems compared — how each processes requests and manages session data, their characteristics, advantages, and use cases…
- [Apache Flink vs Apache Spark: Which One to Use for Stream Processing?](/blog/apache-flink-vs-apache-spark/) — Flink and Spark are the two standard stream processing engines, built from opposite directions — streaming-first vs batch-first.
- [Spark Tutorials](/blog/spark-tutorials/) — An index of Apache Spark tutorials — basic concepts like Spark Streaming, Spark SQL, and cluster managers, plus advanced topics like RDDs, caching…
- [What is the Data Ingestion Process? Key Concepts Needed for Data Strategy](/blog/data-ingestion/) — What data ingestion is and how it works — common sources and destinations, batch vs.
- [Submit Apache Spark Job with REST API](/blog/apache-spark-job-rest-api/) — How to submit an Apache Spark job from outside the cluster using the Spark REST API — a curl-based shell script, the submission response, and…

## Key Takeaways

- Structured Streaming is the current Spark streaming API, and DStreams are a legacy interface for existing jobs.
- A stream behaves as an unbounded table, so batch DataFrame and SQL logic carries over to streaming.
- Stateless transformations hold no memory, while aggregations, joins, and deduplication maintain state.
- Watermarks bound state growth by declaring how late event-time data may arrive.
- Exactly-once results require a replayable source, checkpointing, and an idempotent or transactional sink together.
- Streaming adds permanent operational duties, so a clear latency requirement should justify it over batch.

## Resources

- Apache Spark Structured Streaming Programming Guide — https://spark.apache.org/docs/latest/structured-streaming-programming-guide.html
- Apache Spark Streaming Programming Guide — https://spark.apache.org/docs/latest/streaming-programming-guide.html
- Apache Kafka Documentation — https://kafka.apache.org/documentation/
