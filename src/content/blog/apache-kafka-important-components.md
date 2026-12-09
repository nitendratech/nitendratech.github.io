---
title: "Apache Kafka Important Components"
description: "The important components of Apache Kafka — KRaft metadata, brokers, topics and logs, partitions, offsets, leaders and followers, producers, consumers, and geo-replication with MirrorMaker 2."
pubDate: 2020-06-01
author: "nitendratech"
updatedDate: 2026-12-08
category: "Data Engineering"
subcategory: "Kafka"
draft: false
tags: ["apache-kafka", "streaming", "distributed-systems"]
image: "/images/featured/apache-kafka-important-components.jpg"
imageAlt: "Apache Kafka Important Components"
---

In an earlier post, we covered [Apache Kafka](/blog/apache-kafka/) and its architecture. This post explains the components that determine production behavior: brokers, topics, partitions, offsets, replication, producers, consumer groups, and MirrorMaker.

## Metadata Management: From ZooKeeper to KRaft

Older Kafka clusters used Apache ZooKeeper to store cluster metadata and to coordinate controller election. ZooKeeper held information such as which brokers were alive, which broker led each partition, and topic configuration. Clients never connected to ZooKeeper to read or write records; producers and consumers always talked to brokers. ZooKeeper was a coordination service for the cluster itself, not a data path for applications. Kafka replaced it with KRaft, a Raft-based metadata quorum built into Kafka itself. KRaft became production-ready in Kafka 3.3, and ZooKeeper support was removed in Kafka 4.0, so a current cluster runs controller nodes that maintain a replicated metadata log.

Consumer offsets are not stored in ZooKeeper in modern Kafka. They are stored in an internal, compacted topic named __consumer_offsets, managed by a broker acting as the group coordinator.

## Brokers

A broker is a Kafka server. It accepts records from producers, appends them to partition logs on disk, serves records to consumers, and replicates partitions for which it holds a follower replica. A cluster contains one or more brokers, although a production cluster runs several brokers across failure domains so that the loss of one machine or rack does not remove every replica of a partition.

## Topics and Logs

A topic is a named category or feed to which records are published. Topics are multi-subscriber by design: zero, one, or many independent consumer groups can read the same topic, and each group tracks its own position. Writing a record once and serving many readers is a central difference between Kafka and a traditional queue that deletes a message after one consumer receives it.

For each topic, the cluster maintains a partitioned log.

![Log Anatomy](/images/log_anatomy.png)

Figure: [Log Anatomy](https://kafka.apache.org/intro#intro_topics)

## Partitions

Partitions are the basic unit of parallelism, ordering, and replication in Kafka. The partitions of a topic are distributed across brokers, and each partition is replicated to a configurable number of brokers for fault tolerance. Adding partitions increases the maximum parallelism of a consumer group, because a partition is assigned to at most one consumer instance within a group at a time.

Kafka provides a total order over records within a partition, not across partitions in a topic. Per-partition ordering combined with key-based partitioning is sufficient for most applications. If every event for one account, device, or order must arrive in order, producers should use that entity identifier as the record key so that its events land in one partition. A topic with a single partition gives a total order, but it also limits the consumer group to one active consumer and concentrates all load on one leader.

Partition count is hard to reduce later, and increasing it changes key-to-partition mapping for the default partitioner. Choose a count based on throughput and consumer parallelism with headroom for growth, because every partition consumes file handles, memory, and replication work.

![Log Consumer](/images/log_consumer.png)

Figure: [Kafka Partition](https://kafka.apache.org/intro#intro_topics)

## Offsets, Retention, and Compaction

Kafka assigns each record in a partition a sequential offset. The offset uniquely identifies a record within that partition and denotes a consumer position. It is not a global identifier across partitions, so a complete record address is the combination of topic, partition, and offset.

The cluster retains published records whether or not they have been consumed. Retention is configurable by time, by size, or by both. If the retention period is two days, a record remains available for consumption for roughly two days after publication and is then eligible for deletion to free space. Retention must exceed the longest expected consumer outage and replay window; otherwise a recovering consumer finds that its committed offset points to data that no longer exists and must reset according to its offset reset policy.

Log compaction is a different retention mode. Kafka retains at least the latest record for each key, which suits changelog and state topics. A null value acts as a tombstone that signals deletion of that key, and background cleaning means duplicates per key can exist temporarily.

## Leaders, Followers, and In-Sync Replicas

Each partition has one leader replica and zero or more follower replicas. The leader handles produce and fetch requests for the partition, while followers replicate the leader log. If the leader fails, the controller promotes an eligible follower to become the new leader. Each broker normally leads some partitions and follows others, so load spreads across the cluster.

Followers that keep up with the leader belong to the in-sync replica set, commonly called the ISR. A produce request with strong acknowledgment settings waits until the record is replicated to the ISR before the producer receives success. The minimum in-sync replica setting controls how many replicas must be available before a write is accepted. These settings express a direct trade-off: stricter replication reduces the risk of data loss during a broker failure, but it also reduces write availability when replicas fall behind.

## Producers and Partitioning

Producers publish records to a topic of their choice. The producer chooses the partition for each record. When a key is present, the default partitioner hashes the key so that records with the same key normally go to the same partition. When no key is present, modern producers use sticky partitioning: they batch records to one partition for a short period to improve batching efficiency, then move to another partition. Producers do not publish everything to a single partition by default, and keyless records do not guarantee ordering across partitions.

The producer sends data directly to the broker that leads the target partition. It batches records, compresses batches when configured, and retries transient failures. Retry behavior interacts with ordering and duplication. Idempotent producers prevent duplicate records from producer retries within a session, and transactional producers support atomic writes across partitions. Neither feature removes the need for idempotent consumers when downstream systems can receive the same business event more than once.

## Consumers and Consumer Groups

Consumers label themselves with a consumer group name. Each record is delivered to one consumer instance within each subscribing group. Consumer instances can run in separate processes or on separate machines. If all instances share one group, records are load-balanced across the group and the group behaves like a queue. If each instance uses a different group, each record is broadcast to every group and the system behaves like publish-subscribe.

The group coordinator assigns partitions to members and rebalances when members join, leave, or miss heartbeats. Cooperative rebalancing reduces the pause by moving only partitions that must change owners.

Consumers commit offsets to record progress. Committing before processing risks data loss if the process fails after the commit. Committing after processing risks redelivery if the process fails before the commit. Most production systems choose the second behavior and make processing idempotent, because duplicate delivery is usually easier to handle than silent loss.

## Geo-Replication with MirrorMaker 2

MirrorMaker 2 provides replication for disaster recovery, data locality, and migration between clusters. It is built on the Kafka Connect framework and replicates topics, consumer group offsets, and configuration between clusters. Teams use it in active-passive designs for backup and recovery, and in active-active designs to place data closer to users or to satisfy locality requirements.

Cross-region replication assigns new offsets in the destination cluster, and MirrorMaker 2 tracks that mapping so consumer groups can fail over with an approximate position. Failover still requires testing, because an untested replica is a backup in theory, not a proven recovery path.

## Related Reading

- [What is Apache NiFi? An Introduction](/blog/apache-nifi/) — An introduction to Apache NiFi — what it is, where it came from, its real-world use cases, and how it compares with Apache Kafka on ingestion…
- [Partitions in Apache Hive](/blog/partitions-apache-hive/) — What Hive partitions are and how they segment table data into directories, how to create a partitioned table, set the maximum number of…
- [Databases for System Design: SQL vs NoSQL, Replication, Partitioning](/blog/databases-for-system-design/) — How to choose a database by access pattern, how replication and partitioning actually work, and the consistency trade-offs interviewers probe —…
- [What are Access Logs?](/blog/access-logs/) — What access logs are, how the Apache Combined Log Format is configured, what each field in a log entry means, and how access logs are used in…
- [Introduction to Apache Flume: Components and Channels](/blog/apache-flume/) — What Apache Flume is and how it works — its core components (event, source, sink, channel, agent, client) and its three built-in channels: memory,…

## Key Takeaways

- KRaft is the current metadata quorum, and ZooKeeper support was removed in Kafka 4.0.
- Partitions define parallelism and ordering; ordering is guaranteed only within a partition.
- Consumer offsets live in the internal __consumer_offsets topic, not in ZooKeeper.
- Leaders serve traffic, followers replicate, and the in-sync replica set governs durability trade-offs.
- Key choice controls ordering and load balance, while consumer groups control queue versus broadcast behavior.
- Retention and compaction must match replay and recovery requirements, not only storage budgets.

## Resources

- Apache Kafka Documentation — https://kafka.apache.org/documentation/
- Apache Kafka Introduction — https://kafka.apache.org/intro
- KRaft Overview — https://kafka.apache.org/documentation/#kraft
- MirrorMaker 2 Documentation — https://kafka.apache.org/documentation/#georeplication

---

*Originally published on nitendratech.com on 2020-06-01, updated 2022-06-05.*
