---
title: "Apache Kafka Interview Questions and Answers"
description: "Kafka appears in nearly every data engineering interview. The essential questions — partitions, offsets, consumer groups, delivery semantics, replication, and schema management — with concise production-focused answers."
pubDate: 2027-02-24
author: "nitendratech"
category: "Data Engineering"
subcategory: "Kafka"
draft: false
tags: ["apache-kafka", "streaming", "interview-questions", "distributed-systems", "data-engineering"]
image: "/images/featured/apache-kafka-interview-questions.jpg"
imageAlt: "Apache Kafka Interview Questions and Answers"
---

Kafka questions follow a predictable arc: the log model first, then scaling through partitions and consumer groups, then correctness through offsets and delivery semantics, and finally design and operations. Interviewers rarely reward memorized configuration names. They reward candidates who can explain why a setting exists, what trade-off it controls, and what breaks when it is wrong.

The answers below are deliberately concise. Each opens with a verdict, explains the mechanism, and closes with the production failure mode or interview trap. Start from the [introduction to Apache Kafka](/blog/apache-kafka/) if the core vocabulary is new, then use these questions to test whether you can reason about a running system rather than recite definitions.

## The core model

### 1. What is Kafka, in one paragraph?

**Kafka is a distributed log.** Producers append events to topics, topics split into partitions stored across brokers, and consumers read at their own pace by tracking offsets. Consumption does not delete records; retention is time- or size-based, so many consumers can replay the same history independently. That replayable log model is why Kafka fits event streaming, change data capture, and pipeline decoupling.

### 2. How do topic, partition, and offset relate?

**Partitions order the log.** A topic is a named stream of events, a partition is one ordered append-only sequence within that topic, and an offset is a record's position inside a partition. Ordering is guaranteed within a partition only, never across the whole topic. The interview trap is promising global ordering from a system designed for parallel, partitioned throughput.

### 3. How does Kafka scale writes and reads?

**Partitions create parallelism.** More partitions let more producers write and more consumers read concurrently, because each partition is an independent sequence assigned to one consumer in a group. The record key controls placement, so events sharing a key land in one partition and stay ordered. The failure mode is a skewed key sending most traffic to a single hot partition.

### 4. How does the record key affect ordering and distribution?

**Key choice is design.** A stable entity key, such as a customer or order identifier, preserves per-entity ordering and enables log compaction by key. A null key lets the producer distribute records for throughput but gives up key-based ordering. Choose cardinality high enough to spread load evenly. The trap is keying by a low-cardinality field, such as country, and creating severe partition imbalance.

### 5. What is the difference between retention and log compaction?

**Retention expires, compaction deduplicates.** Time- or size-based retention deletes old segments regardless of content, suiting event history with a fixed replay window. Compaction keeps at least the latest value for each key, suiting changelog and state topics. Compaction is not immediate and does not guarantee one record per key at every moment. The trap is treating a compacted topic as a queryable database table.

## Consumers and correctness

### 6. What is a consumer group, and what happens during a rebalance?

**Groups divide partition ownership.** Consumers in one group cooperatively read a topic, with each partition assigned to exactly one member at a time. When members join, leave, or fail, the group rebalances and reassigns partitions, briefly pausing or shifting consumption. Slow processing and aggressive timeouts cause repeated rebalances. Static membership and cooperative assignment reduce disruption in suitable deployments.

### 7. When should a consumer commit offsets?

**Commit after durable processing.** Committing before processing risks losing records on failure, while committing after processing risks redelivery and duplicates. Manual commit after the sink write completes gives at-least-once behavior with a clear recovery point. Batch commits for throughput, but bound the replay window. The trap is enabling automatic commit and assuming it aligns with your processing completion.

### 8. What do at-most-once, at-least-once, and exactly-once mean in Kafka?

**Semantics describe failure outcomes.** At-most-once can lose records, at-least-once can duplicate them, and exactly-once prevents duplicate effects within supported Kafka transactional boundaries. End-to-end exactly-once usually combines at-least-once delivery with an idempotent or transactional sink. Design consumers to tolerate duplicates. The trap is naming a delivery mode without explaining where duplicates or losses can still occur.

### 9. What does an idempotent producer guarantee?

**Retries stop creating duplicates.** With idempotence enabled, the broker tracks producer identity and sequence numbers per partition, so a retried send is recognized instead of appended twice. Combined with strong acknowledgment settings, it forms the baseline production producer configuration. Idempotence does not deduplicate separate application-level sends of the same business event. The trap is assuming it replaces sink-side idempotency.

### 10. How does replication work, and what is the ISR?

**ISR defines committed durability.** Each partition has a leader and follower replicas on other brokers; followers that remain caught up form the in-sync replica set. Strong producer acknowledgments wait for in-sync replicas, and a new leader is elected from that set after failure. Minimum in-sync replicas trades availability for durability. The trap is replicating data while allowing writes that survive on only one broker.

### 11. What is consumer lag, and how do you respond when it grows?

**Lag measures falling behind.** Lag is the difference between the latest offset and the consumer's committed offset for each partition. Growing lag means production outpaces consumption, so scale consumers up to the partition count, remove slow downstream calls, or batch processing more efficiently. Monitor lag by partition, not only in aggregate. The trap is adding consumers beyond the partition count and expecting parallelism.

## Design and operations

### 12. How do you choose the number of partitions?

**Size for throughput headroom.** Estimate target throughput, per-partition capacity, and desired consumer parallelism, then add headroom for growth. Extra partitions cost broker files, memory, metadata, and rebalance work, so more is not free. Partitions can be added later but not removed, and adding them changes key placement. The trap is choosing a round number without throughput arithmetic.

### 13. Why use a Schema Registry?

**Contracts prevent silent breakage.** A registry stores versioned event schemas and enforces compatibility rules before producers publish incompatible changes. Backward and forward compatibility determine whether old and new consumers can read each other's data during rollout. Schema checks belong in producer build pipelines, not only at runtime. The trap is governing field names while ignoring semantic changes to existing fields.

### 14. How does Kafka differ from a traditional message queue?

**Logs replay, queues dispatch.** Queues optimize task distribution with per-message acknowledgment and deletion after consumption. Kafka optimizes durable, replayable event streams read independently by many consumer groups at scale. Choose a queue for work distribution and Kafka for event history, streaming pipelines, and change data capture. The trap is forcing either system into the other's workload.

### 15. What are Kafka Connect and Kafka Streams for?

**Connect moves, Streams transforms.** Kafka Connect runs configurable source and sink connectors that move data between Kafka and external systems without custom consumer code. Kafka Streams is a library for stateful stream processing, including joins, aggregations, and windowing, inside your own application. Choose based on whether the job is integration or computation. The trap is writing custom code for a standard connector task.

### 16. How does Kafka fit with Spark Structured Streaming and a lakehouse?

**Kafka ingests, lakehouse stores.** Kafka provides the durable, replayable ingestion log; Spark Structured Streaming reads topics with checkpoints and applies transformations; a transactional lakehouse table provides queryable storage. End-to-end correctness comes from checkpointed offsets plus idempotent or transactional commits at the sink. The trap is crediting Kafka alone with exactly-once delivery into an external table.

### 17. What does KRaft change in Kafka architecture?

**KRaft removes ZooKeeper dependence.** KRaft uses a Raft-based metadata quorum managed by Kafka controllers instead of an external ZooKeeper ensemble for cluster metadata. That simplifies deployment and supports larger metadata scale, while partition data replication still follows the leader and in-sync replica model. The trap is confusing metadata consensus with the replication of topic records themselves.

## How to answer design follow-ups

When an interviewer moves from definitions to a design scenario, quantify before configuring. Ask for event rate, average record size, retention period, ordering requirements, and acceptable end-to-end latency. Those five numbers drive partition count, replication, retention, and consumer parallelism. A candidate who asks for them sounds like an operator; a candidate who immediately names settings sounds like a tutorial.

Then describe failure explicitly. Explain what happens when a broker dies, a consumer stalls, a producer retries, and a schema changes. Kafka design quality is mostly failure behavior, because the happy path works in almost every configuration. Closing each answer with the failure mode, as the answers above do, keeps that discipline visible throughout the round.

## Related Reading

- [Apache Kafka important components](/blog/apache-kafka-important-components/) — Brokers, topics, partitions, producers, and consumers in more depth.
- [Apache Spark Streaming](/blog/apache-spark-streaming/) — The processing layer commonly paired with Kafka ingestion.
- [Messaging queues and task scheduling](/blog/messaging-queues-and-task-scheduling/) — When a queue fits better than a replayable log.
- [Data ingestion patterns](/blog/data-ingestion/) — How streaming ingestion fits into a wider data platform.
- [What is lakehouse architecture?](/blog/what-is-lakehouse-architecture/) — The transactional storage layer downstream of Kafka pipelines.

## Key Takeaways

- Kafka is a replayable distributed log, not a queue, and that single idea explains most design answers.
- Ordering is per partition, parallelism is capped by partitions, and key choice controls both.
- Correctness is a pipeline property built from idempotent producers, deliberate offset commits, and idempotent sinks.
- Replication durability depends on the in-sync replica set and the acknowledgment settings you pair with it.
- Consumer lag, monitored per partition, is the clearest signal of streaming pipeline health.

## Resources

- Apache Kafka documentation — https://kafka.apache.org/documentation/
- Apache Kafka design and delivery semantics — https://kafka.apache.org/documentation/#semantics
- Apache Spark Structured Streaming guide — https://spark.apache.org/docs/latest/structured-streaming-programming-guide.html
- Confluent Schema Registry documentation — https://docs.confluent.io/platform/current/schema-registry/index.html
