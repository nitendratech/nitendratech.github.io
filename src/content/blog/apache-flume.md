---
title: "Introduction to Apache Flume: Components and Channels"
description: "What Apache Flume is and how it works — its core components (event, source, sink, channel, agent, client) and its three built-in channels: memory, JDBC, and file."
pubDate: 2020-04-30
author: "nitendratech"
updatedDate: 2026-12-08
category: "Data Engineering"
subcategory: "Apache Flume"
tags: ["etl", "data-engineering", "big-data"]
image: "/images/featured/apache-flume.jpg"
imageAlt: "Introduction to Apache Flume: Components and Channels"
---

Apache Flume is a distributed service built for collecting, aggregating, and moving large volumes of streaming log data into a central store, historically [HDFS](/blog/hadoop-hdfs/). It comes from the Hadoop ecosystem era, when the standard problem was getting web server logs off hundreds of machines and into HDFS for batch analysis without losing records along the way. Understanding Flume still matters for two reasons: legacy pipelines built on it continue to run in production, and its source, channel, and sink architecture is the template that later ingestion tools refined.

Flume collects data from sources such as log files, system logs, [Apache access logs](/blog/access-logs/), syslog streams, and application logging frameworks such as Log4j. Its reliability model is transactional at each hop inside an agent, which gives at-least-once delivery through the pipeline. That distinction matters: at-least-once means an event can be delivered more than once after a failure, so downstream consumers must tolerate duplicates. It does not mean exactly-once, and it does not by itself guarantee end-to-end delivery from the original producer to the final store.

## Flume Core Components

A Flume deployment is built from a small set of components with clearly separated responsibilities.

- **Event:** The unit of data that flows through Flume. An event is a byte array payload plus a set of string headers. Headers carry metadata such as timestamps and hostnames, and they drive routing and partitioning decisions at the sink.
- **Source:** The component that receives data into an agent. Sources exist for tailing files, listening on network ports, reading syslog, executing commands, and consuming from [Kafka](/blog/apache-kafka/), among many others.
- **Channel:** The buffer between a source and a sink. The channel is where durability is decided, because it holds events until a sink confirms delivery.
- **Sink:** The component that delivers events to the destination, such as HDFS, Hive, Kafka, or another Flume agent. Sinks pull batches of events from the channel inside a transaction and commit only after the write succeeds.
- **Agent:** A single JVM process that hosts sources, channels, and sinks wired together by configuration. A production topology chains many agents together, with edge agents on application servers forwarding to aggregation agents near the storage cluster.
- **Client:** The producer side that sends events to a source, whether that is a logging appender inside an application or a separate process writing to a monitored directory.

Two supporting components complete the picture. Interceptors transform or enrich events as they pass through a source, for example by adding a timestamp or extracting a field into a header. Channel selectors route events from one source to one or more channels, which enables fan-out to multiple destinations or multiplexing based on header values.

![](/images/flume_diagram.png)

## How Data Flows Through an Agent

The flow inside one agent is deliberately simple. A source receives events and writes them into the channel through a put transaction. A sink takes events from the channel through a take transaction, writes them to the destination, and commits. If the sink write fails, the transaction rolls back and the events remain in the channel for retry. If the agent crashes, what survives depends entirely on the channel type, which is why channel selection is the central design decision in any Flume deployment.

A minimal agent configuration shows how the pieces connect. The names on the left define the components, and the bindings at the bottom wire source to channel and sink to channel.

```properties
agent.sources = tailSource
agent.channels = fileChannel
agent.sinks = hdfsSink

agent.sources.tailSource.type = TAILDIR
agent.sources.tailSource.filegroups = logs
agent.sources.tailSource.filegroups.logs = /var/log/app/.*\\.log
agent.sources.tailSource.channels = fileChannel

agent.channels.fileChannel.type = file
agent.channels.fileChannel.checkpointDir = /data/flume/checkpoint
agent.channels.fileChannel.dataDirs = /data/flume/data

agent.sinks.hdfsSink.type = hdfs
agent.sinks.hdfsSink.channel = fileChannel
agent.sinks.hdfsSink.hdfs.path = hdfs://namenode:8020/data/logs/%Y-%m-%d
agent.sinks.hdfsSink.hdfs.fileType = DataStream
```

## Channels in Apache Flume

The channel is a transactional queue, and Flume ships three classic channel types with sharply different durability and performance profiles. A fourth option, the Kafka channel, uses a Kafka topic as the buffer and is covered after the classic three.

### Memory Channel

The memory channel stores events in a queue inside the agent JVM. It is the fastest channel by a wide margin because no disk write sits in the path. The trade-off is absolute: if the agent process dies, every event in the channel is lost. Memory channels fit only where the source can replay data or where occasional loss is acceptable, such as non-critical metrics. Capacity and transaction size settings bound how much memory the queue can consume, and sizing them carelessly is a common cause of agent out-of-memory failures.

### File Channel

The file channel writes events to a write-ahead log on local disk before acknowledging them, and removes them only after the sink commits delivery. An agent crash or a machine reboot does not lose acknowledged events, which makes this the reliable default for log ingestion. The cost is throughput and operational care: the checkpoint and data directories need fast, dedicated disks, and a channel that backs up because the sink is down will consume disk until it fills. Monitoring channel depth and disk usage is not optional in a file channel deployment.

### JDBC Channel

The [JDBC](/blog/learn-jdbc/) channel stores events in an embedded Apache Derby database. It offers durability similar to the file channel but with substantially lower throughput, and it was never widely adopted for high-volume pipelines. In practice it survives mainly in older configurations. New work should not choose it.

### Kafka Channel

The Kafka channel writes events to a Kafka topic instead of a local queue, and the sink consumes from that topic. This decouples ingestion from delivery: events survive agent loss, other consumers can read the same stream, and the channel inherits Kafka's replication. It is a reasonable bridge design for estates that already run Flume agents at the edge but have standardized on Kafka in the middle.

| Channel | Durability | Throughput | Use When |
| --- | --- | --- | --- |
| Memory | Lost on agent crash | Highest | Loss is acceptable or source can replay |
| File | Survives crash and reboot | Moderate, disk-bound | Default for reliable log ingestion |
| JDBC | Survives crash | Low | Legacy configurations only |
| Kafka | Survives agent loss, replicated | High | Kafka already exists in the platform |

## Flume Today: Legacy Status and Modern Successors

Flume should be treated as legacy technology. It was deprecated in the Hortonworks Data Platform as early as HDP 2.6, development slowed for years, and in November 2023 the Apache Software Foundation merged the Flume project into the Logging Services project, where it continues under low, maintenance-level activity. The latest release line is 1.11.x. It has not been retired to the Apache Attic, but no team should start a new ingestion platform on it.

The use cases Flume served are now covered by stronger tools. Kafka Connect is the standard for moving data between systems and Kafka, with managed connectors and offset tracking. Fluent Bit and Vector are the modern log collectors at the edge: small, fast, and built for cloud-native environments. Apache NiFi covers visual, flow-based data movement with fine-grained provenance. If you inherit a Flume pipeline, the pragmatic path is to keep it running safely, watch channel depth and disk, and migrate sources to one of these successors as you touch each part of the estate.

## Related Reading

- [What is Apache Pig? Architecture and Components](/blog/apache-pig/) — Apache Pig explained as legacy Hadoop technology — Pig Latin, its architecture and execution phases, why it declined, its current dormant status,…
- [Apache Sqoop Tutorial](/blog/apache-sqoop-tutorial/) — A hands-on Apache Sqoop tutorial: connect to MySQL, list databases and tables, import to HDFS, control parallelism, and handle tables with no…

## Key Takeaways

- Flume moves streaming log data through agents built from sources, channels, and sinks, with events as the unit of flow and headers carrying routing metadata.
- Reliability is transactional per hop and at-least-once overall, so duplicates are possible and downstream consumers must handle them.
- Channel choice decides durability: memory is fast but loses data on crash, file is the reliable default, JDBC is legacy, and the Kafka channel bridges to a Kafka-centric platform.
- Interceptors enrich events and channel selectors route them, enabling fan-out and header-based multiplexing within one agent.
- Flume is legacy software under maintenance-level activity since its 2023 merge into Apache Logging Services, so new pipelines belong on Kafka Connect, Fluent Bit, Vector, or NiFi.

## Resources

- Apache Flume User Guide — https://flume.apache.org/releases/content/1.11.0/FlumeUserGuide.html
- Apache Software Foundation Board History: Flume — https://www.apache.org/foundation/board/minutes/Flume.html
- Apache Kafka Connect Documentation — https://kafka.apache.org/documentation/#connect
- Fluent Bit Documentation — https://docs.fluentbit.io/manual/

---

*Originally published on nitendratech.com on 2020-04-30, updated 2022-06-21.*
