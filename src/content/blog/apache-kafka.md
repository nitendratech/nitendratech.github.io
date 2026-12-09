---
title: "Introduction to Apache Kafka"
description: "An introduction to Apache Kafka — what it is, how it differs from traditional message broker systems, its communication protocol, and its four core APIs: Producer, Consumer, Streams, and Connector."
pubDate: 2017-11-25
author: "nitendratech"
updatedDate: 2026-12-08
category: "Data Engineering"
subcategory: "Kafka"
draft: false
tags: ["apache-kafka", "streaming", "distributed-systems"]
image: "/images/featured/apache-kafka.jpg"
imageAlt: "Introduction to Apache Kafka"
---

Apache Kafka is an open-source distributed event streaming platform. At its core, Kafka is a distributed commit log: an append-only sequence of records that producers write and consumers read. Records live in topics, which are named categories of events such as orders, payments, or clickstream activity. Each topic splits into partitions, and partitions replicate across the brokers that form the cluster. A broker is a Kafka server process that stores records and serves client requests.

This design lets Kafka act as a messaging system, a storage system, and a stream processing platform at the same time. Because Kafka retains records for a configurable period rather than deleting them on delivery, consumers can rewind and reprocess history. That retention model is the biggest difference from traditional message queues.

![Kafka Architecture](/images/kafka_diagram.png)

Figure: [Apache Kafka](https://kafka.apache.org/intro)

## Core Concepts: Topics, Partitions, and Offsets

A record in Kafka consists of a key, a value, a timestamp, and optional headers. The key often identifies the entity the event belongs to, such as a customer identifier, and Kafka uses the key to decide which partition receives the record. Records with the same key land in the same partition, which preserves ordering for that entity.

Each partition is an ordered, immutable sequence of records. Every record receives an offset, which is its position within the partition. Ordering guarantees apply inside a partition, not across the whole topic. This distinction drives topic design: choose a key that groups records needing strict order, and choose enough partitions to spread load across brokers and consumers. Too few partitions limit parallelism, because a consumer group can assign each partition to at most one consumer at a time. Too many partitions add metadata and file overhead on brokers. Partition count is therefore a capacity decision that deserves measurement rather than guessing.

Replication provides fault tolerance. The replication factor states how many copies of each partition exist across brokers. One replica acts as the leader and handles all reads and writes for that partition, while follower replicas copy the leader's log. If a broker fails, Kafka elects a new leader from the followers that are fully caught up, and clients continue with minimal disruption.

## How Kafka Differs from Traditional Message Brokers

Traditional message brokers track delivery state per consumer and typically delete a message once consumers acknowledge it. Kafka inverts that responsibility. The broker appends records to the log and retains them by time or size policy, while each consumer tracks its own position through offsets. This frees broker resources for ingestion and lets many independent consumers read the same topic without affecting each other.

The pull-based model reinforces the difference. Consumers request records when they are ready, so a slow consumer creates lag rather than overwhelming itself or blocking producers. Lag, the distance between the newest record and the consumer's position, becomes a primary operational metric. Rising lag signals that consumption cannot keep pace with production, and the remedy is usually more consumer parallelism, faster processing, or both.

Stream processing builds on this foundation. In traditional messaging, applications usually apply simple computations to one message at a time. Stream processing applies operations across many records and multiple streams, such as aggregations over time windows and joins between topics. Because Kafka retains the log, stream processors can rebuild state by replaying records, which makes recovery and reprocessing practical. Stream processing is not only about real-time results; it is about computing over an unbounded input stream, in contrast to batch processing over a finite dataset.

## Cluster Metadata and KRaft

A Kafka cluster needs a metadata service that tracks brokers, topics, partitions, and leadership. Older deployments used Apache ZooKeeper for this role. Current Kafka uses KRaft, short for Kafka Raft, a consensus protocol built into Kafka itself. In KRaft mode, designated controller nodes maintain the metadata log, and brokers no longer depend on an external ZooKeeper ensemble. New clusters should run KRaft mode, and teams operating older ZooKeeper-based clusters should plan migration as part of routine platform maintenance. The operational benefit is one less distributed system to run, monitor, and secure.

## Communication Protocol and Clients

Clients and brokers communicate over a simple, high-performance, language-agnostic protocol based on TCP, the Transmission Control Protocol. The protocol is versioned, and brokers maintain backward compatibility with older client versions, which lets teams upgrade brokers and clients independently within supported ranges. Kafka is written primarily in Java and Scala and provides official Java clients. Community clients cover most other languages, including Python, Go, and C-based ecosystems, all speaking the same wire protocol.

Producer behavior involves deliberate trade-offs. A producer can wait for acknowledgment from only the partition leader, or from all in-sync replicas, which are the followers fully caught up with the leader; the latter is slower and safer. Idempotent producers prevent duplicates during retries, and Kafka transactions support exactly-once processing within Kafka-to-Kafka pipelines. Side effects in external systems still need idempotent design on the receiving side.

## The Core APIs

Kafka provides a set of core application programming interfaces, or APIs, for building applications on the platform.

The Producer API lets an application publish records to one or more topics. It handles partitioning, batching, compression, and retries, and it exposes the acknowledgment and idempotency settings described earlier.

The Consumer API lets an application subscribe to topics and process records. Consumers usually run in a consumer group, where Kafka distributes partitions among group members and rebalances assignments when members join or leave. The group stores committed offsets, so a restarted consumer resumes where the group left off. Offset commit strategy decides delivery semantics: committing before processing risks data loss on failure, while committing after processing risks duplicates, which downstream logic must tolerate.

The Streams API lets an application act as a stream processor. It consumes input topics, applies transformations, aggregations, and joins, maintains local state stores backed by Kafka topics, and produces output topics. It runs as a library inside the application rather than as a separate cluster, which simplifies deployment.

The Connector API, delivered through Kafka Connect, runs reusable connectors that move data between Kafka and external systems, such as capturing database changes into a topic or writing records to a warehouse. The Admin API manages topics and configuration programmatically.

## Production Considerations

Operating Kafka well depends on a short list of disciplines. Retention and compaction policies must match each topic's purpose: event topics usually expire records by time, while changelog topics use log compaction to keep the latest value per key. Schema management matters as soon as multiple teams share topics, because producers and consumers evolve independently and a breaking format change breaks every consumer at once. Security configuration covers authentication, authorization per topic, and encryption in transit, and it belongs in the initial cluster design rather than as a later retrofit.

Monitoring should track broker disk usage, under-replicated partitions, request latency, and consumer lag per group. Capacity planning follows from throughput and retention, since storage needs grow with record rate, record size, retention period, and replication factor.

## Related Reading

- [Apache Kafka Important Components](/blog/apache-kafka-important-components/) — The important components of Apache Kafka — KRaft metadata, brokers, topics and logs, partitions, offsets, leaders and followers, producers,…
- [Introduction to Apache Flume: Components and Channels](/blog/apache-flume/) — What Apache Flume is and how it works — its core components (event, source, sink, channel, agent, client) and its three built-in channels: memory,…
- [Messaging, Queues, and Task Scheduling](/blog/messaging-queues-and-task-scheduling/) — How distributed queues and pub-sub systems work, what delivery guarantees really mean, and how to design a task scheduler that runs reliably every…
- [Big Data Tutorial](/blog/big-data-tutorial/) — An index of Big Data tutorials — Big Data basics, advanced topics, Big Data uses, Apache Pig, Apache HBase, and Big Data technologies — with links…
- [What is Apache NiFi? An Introduction](/blog/apache-nifi/) — An introduction to Apache NiFi — what it is, where it came from, its real-world use cases, and how it compares with Apache Kafka on ingestion…
- [Partitions in Apache Hive](/blog/partitions-apache-hive/) — What Hive partitions are and how they segment table data into directories, how to create a partitioned table, set the maximum number of…

## Key Takeaways

- Kafka is a distributed commit log that combines messaging, storage, and stream processing.
- Topics split into partitions, ordering holds within a partition, and offsets track each consumer's position.
- Retention and pull-based consumption let consumers rewind, replay, and read at their own pace.
- KRaft is the current metadata mode, replacing the legacy ZooKeeper dependency.
- The Producer, Consumer, Streams, Connector, and Admin APIs cover publishing, subscribing, processing, integration, and management.
- Production success depends on partition design, schema discipline, security, lag monitoring, and capacity planning.

## Resources

- Apache Kafka Documentation — https://kafka.apache.org/documentation/
- Apache Kafka Introduction — https://kafka.apache.org/intro
- Apache Kafka Design — https://kafka.apache.org/documentation/#design
- Confluent, How to Choose the Number of Topics and Partitions — https://www.confluent.io/blog/how-to-choose-the-number-of-topicspartitions-in-a-kafka-cluster/
