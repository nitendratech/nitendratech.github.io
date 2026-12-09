---
title: "GCP Streaming Interview Questions and Answers"
description: "GCP streaming interview questions on Pub/Sub, Dataflow, and Apache Beam, with answers mapped to Kafka and Spark concepts data engineers already know."
pubDate: 2029-03-21
author: "nitendratech"
category: "Cloud & Architecture"
subcategory: "GCP"
draft: false
tags: ["cloud-computing", "streaming", "interview-questions", "data-pipeline"]
image: "/images/featured/gcp-streaming-pubsub-and-dataflow-interview-questions.jpg"
imageAlt: "GCP Streaming Interview Questions and Answers"
---

These questions cover GCP streaming, with Pub/Sub as the messaging layer and Dataflow with Apache Beam as the processing layer. I have not run GCP streaming in production, so I answer by mapping each concept to Kafka and Spark Structured Streaming, which I do run. That mapping is also how I would prepare for an interview on a new cloud.

### How do Pub/Sub and Kafka differ?

**Same model, different operations.** Both publish messages to a topic and deliver them to subscribers, so producers and consumers stay decoupled. Kafka makes us manage partitions, replication, and retention. Pub/Sub manages storage and scaling for us, with no brokers to operate. The trap is ordering and replay: Kafka gives stronger ordering per partition and long replay from offsets, while Pub/Sub ordering needs ordering keys and costs throughput.

### What is a Beam PCollection?

**An unbounded distributed dataset.** A PCollection is Beam's core data type, and a transform reads one PCollection and writes another. It maps closely to a streaming DataFrame in Spark, which is also an unbounded table that a query transforms step by step. The difference is expression: Beam makes windowing and triggers explicit parts of the model. The trap is treating it like a bounded list that will finish.

### What is a watermark, and why does late data matter?

**Watermarks bound late data.** A watermark is the system's estimate that events older than a point in time have mostly arrived. Windows can then close and produce results instead of waiting forever. We set allowed lateness for events that arrive after the watermark, and late events go to a side output or update the result. The failure mode is a watermark set too tight, which silently drops real events.

### How do you get exactly-once output from Pub/Sub and Dataflow?

**Make the sink idempotent.** Delivery is at-least-once, so duplicates will arrive after retries and restarts. Beam and Dataflow handle state and checkpointing, but the final write must tolerate repeats. We use a stable event key and upsert into the sink, or write with a deduplication key the sink enforces. Claiming exactly-once end to end without an idempotent sink is the classic interview trap.

### What is the difference between Beam and Dataflow?

**Model versus managed runner.** Apache Beam is the programming model and SDK for batch and streaming pipelines. Dataflow is Google's managed runner that executes a Beam pipeline with autoscaling and managed workers. The same Beam code can run on other runners, with some feature differences. The trap is naming Dataflow APIs when the question asks about Beam concepts like triggers.

### When would you choose Dataflow over Spark Structured Streaming?

**Choose by platform, not features.** Both handle windows, watermarks, and stateful processing well. If the data and team already live on GCP, Dataflow removes cluster operations. If we run Spark everywhere else, one engine for batch and streaming is simpler to staff and debug. The failure mode is picking a second streaming engine for a small feature gap and then operating both forever.

### How do windows and triggers work in Beam?

**Windows group, triggers emit.** A window assigns each event to a time bucket, such as a fixed five-minute window. A trigger decides when results for that window are emitted, for example when the watermark passes the window end. We can add early and late firings for faster or corrected results. The trap is tuning triggers before we understand how late our data actually arrives.

### What is a side input in Beam?

**Broadcast small reference data.** A side input passes a small dataset, such as a lookup table of region codes, into a transform so each element can join against it. It maps to a broadcast join in Spark. We use it when the reference data fits in memory and changes slowly. The failure mode is a side input that keeps growing until workers run out of memory.

### How does Pub/Sub handle ordering and duplicates?

**Assume duplicates, order carefully.** Pub/Sub delivers at-least-once, so a message can arrive more than once and consumers must deduplicate by a stable key. Ordering is not guaranteed by default. Ordering keys give order for messages with the same key, at some throughput cost. The trap is building a consumer that breaks when the same event arrives twice, because in production it will.

### What is a dead-letter topic, and when do you use one?

**Park poison messages safely.** A dead-letter topic receives messages that fail processing after the retry limit, so one bad message does not block the pipeline. We keep the original payload and the error, alert on volume, and replay after a fix. It maps to the dead-letter queue pattern in Kafka consumers. The failure mode is a dead-letter topic nobody monitors, which quietly becomes a data loss bucket.

### How do you handle schema changes in a streaming pipeline?

**Version the schema, tolerate additions.** Producers and consumers deploy at different times, so the pipeline must read old and new messages during a rollout. We add fields as optional, never reuse a field name with a new meaning, and keep a schema registry or contract check in CI. The trap is a breaking change that only fails on the small share of old messages still in flight.

### How do you test a streaming pipeline before production?

**Replay real-shaped events.** We unit test transforms with small in-memory collections, then run the pipeline against recorded sample events with late and duplicate cases included. We check window outputs, late-data handling, and the dead-letter path. A test with only clean, on-time events proves very little. The production failure is always the messy event the test data did not have.

### How do you monitor a Dataflow pipeline in production?

**Watch lag, not only errors.** The key signals are data freshness, watermark lag, backlog size, throughput, and dead-letter volume. A pipeline can show no errors while falling an hour behind. We alert on lag against an SLO the consumers agreed to, and we dashboard cost per run. The trap is alerting on worker CPU while the business problem is stale data.

### What happens when a Dataflow job needs a code update?

**Drain or update in place.** Streaming jobs hold state, so we cannot just restart them and lose window state. Dataflow supports updating a running job and draining it so in-flight work finishes. We plan the update path before launch and test it with state present. The failure mode is a first update attempted during an incident, with no tested way back.

## Related Reading

- [Apache Kafka](/blog/apache-kafka/) - the messaging system most engineers compare Pub/Sub with.
- [Apache Spark Streaming](/blog/apache-spark-streaming/) - the streaming model many teams already run.
- [Messaging Queues and Task Scheduling](/blog/messaging-queues-and-task-scheduling/) - queue basics behind every streaming platform.
- [Complex Event Processing](/blog/complex-event-processing/) - finding patterns in a stream of events.
- [Cloud Computing](/blog/cloud-computing/) - the managed services model GCP builds on.
- [Data Pipeline](/blog/data-pipeline/) - how streaming fits into a full pipeline.

## Key Takeaways

- Pub/Sub and Dataflow map well to Kafka and Spark concepts, with managed operations as the main difference.
- Watermarks, windows, and triggers decide how late data is handled, so we design them from real arrival patterns.
- Exactly-once output needs an idempotent sink, because delivery is at-least-once.
- Lag and dead-letter volume are the production signals that matter most.

## Resources

- Google Cloud, Pub/Sub documentation — https://cloud.google.com/pubsub/docs
- Google Cloud, Dataflow documentation — https://cloud.google.com/dataflow/docs
- Apache Beam documentation — https://beam.apache.org/documentation/
- Apache Kafka documentation — https://kafka.apache.org/documentation/
