---
title: "GCP Streaming for Data Engineers: Pub/Sub and Dataflow"
description: "GCP streaming uses Pub/Sub for messaging and Dataflow with Apache Beam for processing. How they map to Kafka and Spark concepts engineers know."
pubDate: 2029-01-22
author: "nitendratech"
category: "Cloud & Architecture"
subcategory: "GCP"
draft: false
tags: ["cloud-computing", "streaming", "data-engineering", "distributed-systems"]
image: "/images/featured/gcp-streaming-pubsub-and-dataflow.jpg"
imageAlt: "GCP Streaming for Data Engineers: Pub/Sub and Dataflow"
---

Streaming on Google Cloud has two core services: Pub/Sub moves the messages, and Dataflow processes them. If you already know Kafka and Spark Structured Streaming, you already understand the shape of the system, the names and the defaults are different, but the problems are the same. This post maps the GCP pieces onto the streaming concepts I use every day on AWS and Databricks, as cross-platform study, not as production experience: I have not run GCP streaming in production. My streaming work is Spark, Kafka, and Structured Streaming.

## Pub/Sub: the messaging layer

Pub/Sub is Google's managed messaging service. Producers publish messages to a **topic**; consumers read them from a **subscription** attached to that topic. That is the whole model, and it maps directly onto Kafka: a topic is a topic, a subscription is roughly a consumer group. The differences are in what the service manages for you.

In Kafka, you manage partitions, replication, and retention yourself, you choose the partition count, you watch the disk, you tune the retention. In Pub/Sub, Google manages the storage and scaling. There are no partitions to size and no brokers to operate. A topic scales to the publish rate automatically, and messages are stored redundantly across zones by default. The trade-off is control: you give up the fine-grained tuning that Kafka offers, and you get a service that needs almost no operations.

Ordering is the first thing to check when moving between the two. Kafka orders messages within a partition by key. Pub/Sub offers ordering keys, but ordering is best-effort and only within a key, and it costs throughput. If your pipeline depends on strict per-key ordering, design for it explicitly rather than assuming the service guarantees it.

Delivery semantics are the second thing. Pub/Sub delivers **at-least-once** by default: a message stays in the subscription until the consumer acknowledges it, and if the acknowledgement is late or lost, the message is redelivered. That means your consumer must be idempotent, able to process the same message twice without corrupting the output. This is exactly the same discipline as a Kafka consumer with at-least-once delivery, and the same fix: deduplicate on a stable message key, or write in a way that a duplicate is harmless.

Dead-letter handling works the same way in both worlds. Pub/Sub lets a subscription forward messages that fail repeatedly to a dead-letter topic, after a configured number of delivery attempts. The pattern is identical to a Kafka dead-letter topic: quarantine the poison message, alert on it, and keep the pipeline moving.

## Dataflow and Apache Beam: the processing layer

Dataflow is Google's managed service for running **Apache Beam** pipelines. Beam is the programming model; Dataflow is the runner that executes it on Google's infrastructure. The important distinction is that Beam is portable, the same pipeline code can run on Dataflow, on Spark, or on Flink, while Dataflow adds autoscaling, managed workers, and integration with the rest of GCP.

Beam's core idea is a **pipeline of transforms over a PCollection**: a distributed, possibly unbounded collection of data. A transform reads a PCollection, does something, and writes a new one. If you have written Structured Streaming, the shape will feel familiar: a streaming DataFrame is an unbounded dataset with a schema, and a Beam PCollection is the same idea expressed as a collection rather than a table.

**Windowing** is where Beam is most explicit. Every element in an unbounded PCollection belongs to a window, fixed windows (every five minutes), sliding windows (every minute over the last five), or session windows (grouped by gaps in activity). Structured Streaming has windows too, but Beam makes the window part of the element's identity from the start, and every aggregation is windowed. The window choice is a business decision, not a framework detail: it decides what "the last five minutes of data" means.

**Watermarks** handle late data. A watermark is the system's estimate of how complete the data is up to a point in time. When the watermark passes the end of a window, the window's results are emitted. Data that arrives after the watermark is **late data**, and Beam lets you decide what to do with it: drop it, allow a limited lateness with updated results, or send it to a side output. Structured Streaming has the same concept with the same name. The discipline is the same in both: decide your lateness policy deliberately, because silently dropping late data is a correctness bug that looks like a data quality problem.

**Triggers** control when results are emitted. The default trigger fires when the watermark passes the window end, but you can also fire early (for low-latency partial results), fire repeatedly, or accumulate results across firings. This is the streaming equivalent of choosing between a batch that runs once and a dashboard that updates continuously. The right trigger depends on what the consumer needs, not on what the framework makes easy.

## How the pieces fit together

A typical GCP streaming pipeline looks like this: producers publish events to a Pub/Sub topic; a Dataflow job reads from a Pub/Sub subscription, applies Beam transforms, parsing, filtering, windowing, aggregating, and writes the results to BigQuery, Cloud Storage, or back to another Pub/Sub topic for a downstream consumer.

Map it onto the stack I know and the correspondence is clean. Pub/Sub is Kafka without the broker operations. Dataflow is a managed Spark Structured Streaming job, with Beam as the API instead of the DataFrame API. BigQuery as the sink is the warehouse at the end of the pipeline, the way Delta Lake is in the lakehouse I built. The operational concerns are the same in both worlds: exactly-once output requires idempotent writes or transactional sinks; schema evolution needs a registry and a compatibility policy; and a pipeline that cannot be reprocessed from the raw layer is a pipeline you cannot fix.

## Where the mapping breaks

Three differences are worth knowing before an interview, because they are the questions an interviewer asks to see whether you understand the platform or are just translating names.

First, **Beam is a model, not a runner**. Structured Streaming is one API on one engine. Beam is a model with several runners, and the runner you choose changes performance characteristics and available features. Portability is real, but it is not free.

Second, **Dataflow autoscaling is the default**. A Structured Streaming job has a fixed cluster you size and watch. Dataflow scales workers up and down based on backlog, which changes how you think about cost: you pay for the work done, not the cluster you reserved. The FinOps question shifts from "is the cluster right-sized" to "is the pipeline efficient per message."

Third, **the ecosystem is the platform**. Pub/Sub, Dataflow, BigQuery, and Cloud Storage are designed to work together with minimal glue, schema registry in Pub/Sub, direct BigQuery writes from Dataflow, streaming inserts with built-in deduplication. The equivalent on AWS takes more assembly. The trade-off is portability: the tighter the integration, the harder the migration away.

## Common mistakes

- **Assuming exactly-once delivery.** Pub/Sub is at-least-once. If the consumer is not idempotent, duplicates will corrupt the output, and they will arrive exactly when the pipeline is under the most load.
- **Ignoring ordering guarantees.** Pub/Sub ordering keys are best-effort and cost throughput. Design for unordered input with explicit handling, or prove that you need ordering and pay for it.
- **Letting late data vanish silently.** A watermark policy is a correctness decision. If late data is dropped without a side output or a metric, you will not know the data is wrong.
- **Treating Beam like Spark.** The DataFrame API and the Beam model share ideas, but windowing, triggers, and state are expressed differently. Translating line by line produces a pipeline that works and performs badly.
- **Sizing by analogy.** A Kafka partition count and a Pub/Sub subscription have nothing in common operationally. Do not carry sizing assumptions across platforms.

## A simple pipeline example

Suppose a mobile app sends events when a user opens the app, views a product, and completes a purchase. The app publishes each event to a Pub/Sub topic. A Dataflow job reads the topic, cleans the fields, and writes the events to a table for reporting. A second subscription feeds a small service that checks purchase events for fraud signals.

This setup shows the main split of work. Pub/Sub holds and delivers the messages. Dataflow does the processing. If the fraud service is slow, its subscription backlog grows, but the reporting job keeps running. Each subscription has its own pace. That separation is the reason we use a messaging layer at all, instead of connecting every producer directly to every consumer.

We also need a dead letter topic in this design. Some events will arrive with a missing user id or a broken timestamp. The job should send those events aside for review, not stop the whole pipeline. We can fix the app later and replay the bad events if needed.

One practical check before we build: decide how long messages should stay available if a consumer is down. Retention is a cost and safety trade-off. A short window saves money. A longer window gives the team time to fix a broken job over a weekend without losing data.

## Related Reading

- [Apache Kafka basics](/blog/apache-kafka/): The messaging system most engineers compare Pub/Sub with.
- [Spark Streaming](/blog/apache-spark-streaming/): Streaming processing in the Spark world.
- [cloud computing basics](/blog/cloud-computing/): The service model behind managed streaming tools.
- [messaging queues explained](/blog/messaging-queues-and-task-scheduling/): Queue ideas that sit under Pub/Sub subscriptions.
- [complex event processing](/blog/complex-event-processing/): Working with events as they arrive.
- [what a data pipeline is](/blog/data-pipeline/): Where streaming jobs fit in a wider pipeline.

## Key Takeaways

- Pub/Sub is the messaging layer: topics and subscriptions, at-least-once delivery, managed scaling with no partitions to size.
- Dataflow runs Apache Beam pipelines: PCollections, windowing, watermarks, and triggers are the core concepts.
- The mapping to Kafka and Structured Streaming is real, same problems, same disciplines, but Beam's portability, Dataflow's autoscaling, and GCP's tight ecosystem integration are genuine differences.
- Exactly-once output still requires idempotent consumers and careful sink design; the platform does not solve it for you.
- Late-data policy and ordering assumptions are correctness decisions, not configuration details.

## Resources

- Google Cloud Pub/Sub documentation — https://cloud.google.com/pubsub/docs
- Google Cloud Dataflow documentation — https://cloud.google.com/dataflow/docs
- Apache Beam documentation — https://beam.apache.org/documentation/
- Apache Kafka documentation — https://kafka.apache.org/documentation/
