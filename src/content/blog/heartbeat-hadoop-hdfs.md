---
title: "What is Heartbeat in Hadoop Framework?"
description: "What a heartbeat is in Hadoop — the periodic signal DataNodes send to the NameNode and TaskTrackers send to the JobTracker, the 3-second default interval, the dead-node timeout, and the dfs.heartbeat.interval setting."
pubDate: 2021-08-25
author: "nitendratech"
updatedDate: 2026-12-08
category: "Data Engineering"
subcategory: "HDFS"
draft: false
tags: ["apache-hadoop", "hdfs", "distributed-systems", "batch-processing", "data-storage"]
image: "/images/featured/heartbeat-hadoop-hdfs.jpg"
imageAlt: "What is Heartbeat in Hadoop Framework?"
---

In the [Hadoop](/blog/apache-hadoop/) framework, a heartbeat is a periodic signal that a worker daemon sends to its master to prove that it is still alive and to report its current state. Classic Hadoop used heartbeats in two places. In [HDFS (Hadoop Distributed File System)](/blog/hadoop-hdfs/), every DataNode sends a heartbeat to the NameNode, and that mechanism is still current in Hadoop 3.x. In MapReduce 1.x, every TaskTracker sent a heartbeat to the JobTracker; YARN replaced that pair in Hadoop 2.x, so the TaskTracker heartbeat is now of historical interest only. This post explains how the HDFS heartbeat works, how the NameNode uses it to detect dead nodes, and what happens to your data when heartbeats stop.

## What a Heartbeat Carries

A heartbeat is more than a liveness ping. Each DataNode heartbeat includes a capacity report: the total storage on the node, the space already used, the space remaining, and the number of data transfer threads currently in use. The NameNode uses this information to decide where to place new block replicas, because it will not assign replicas to a node that is nearly full or heavily loaded.

The heartbeat is also the NameNode's only channel for sending commands to a DataNode. The NameNode never initiates a connection to a DataNode. Instead, commands piggyback on the heartbeat response. Those commands tell the DataNode to replicate a block to another node, delete a block that is no longer needed, recover a block under construction, or shut down. This pull-based design keeps the protocol simple: the DataNode always initiates contact, so the NameNode needs no connection management for thousands of workers.

The heartbeat is separate from the block report. A block report lists every block stored on the DataNode, and the DataNode sends a full block report every six hours by default, with incremental reports when blocks change. The heartbeat answers the question "is this node alive and how full is it," while the block report answers the question "which blocks does this node hold." The NameNode combines both to maintain its map of blocks to DataNodes.

## The 3-Second Interval and the Dead-Node Timeout

By default, a DataNode sends a heartbeat every 3 seconds. That interval is controlled by the `dfs.heartbeat.interval` property in `hdfs-site.xml`. A short interval gives the NameNode a fresh view of cluster capacity, and the cost is small because each heartbeat is a lightweight RPC.

Declaring a node dead takes much longer than one missed heartbeat. The NameNode runs a background check every 5 minutes by default (`dfs.namenode.heartbeat.recheck-interval`, 300,000 milliseconds) and marks a DataNode dead when no heartbeat has arrived for roughly 10.5 minutes. The exact timeout is calculated as twice the recheck interval plus ten heartbeat intervals: 2 × 300 seconds + 10 × 3 seconds = 630 seconds.

The long timeout is deliberate. A DataNode can pause for a long garbage collection, a busy disk, or a brief network interruption without being dead. If the NameNode declared nodes dead after a few missed heartbeats, every pause would trigger mass re-replication of that node's blocks, and the resulting network and disk load would slow the whole cluster. The trade-off is that genuine failures also wait about 10 minutes before HDFS starts repairing the affected blocks.

Between healthy and dead there is an intermediate state. A DataNode that has not sent a heartbeat for 30 seconds by default (`dfs.namenode.stale.datanode.interval`) is marked stale. The NameNode avoids placing new replicas on stale nodes and prefers not to direct reads to them, but it does not yet treat their blocks as lost. Staleness gives the cluster a fast reaction to a struggling node without paying the cost of re-replication.

## What Happens When Heartbeats Stop

When a DataNode stops sending heartbeats, the NameNode first marks it stale and then, after the full timeout, marks it dead and stops assigning it any new work. The blocks that lived on that node are now under-replicated: they have fewer copies than the replication factor requires. The NameNode queues those blocks for re-replication, prioritizing blocks with the fewest surviving replicas, and instructs other DataNodes to copy them until the replication factor is restored.

Data is replicated in HDFS under any of these conditions:

- A DataNode becomes unavailable, which the NameNode detects through missing heartbeats.
- A replica of a block becomes corrupted, which checksum verification detects during reads.
- A hard disk fails on a DataNode, taking its blocks with it.
- An administrator increases the replication factor of a file.

A network partition produces the same symptom as a dead node. If a subset of DataNodes loses connectivity to the NameNode, their heartbeats stop arriving even though the nodes are healthy. The NameNode marks them dead and re-replicates their blocks elsewhere. When the partition heals and the nodes return, the cluster temporarily holds excess replicas, and the NameNode deletes the surplus. Reads continue throughout, because clients fail over to surviving replicas when one DataNode does not respond.

## Heartbeats in MapReduce 1.x

In MapReduce 1.x, the TaskTracker sent a heartbeat to the JobTracker every 3 seconds by default. That heartbeat carried the status and progress of every running task, plus the number of free map and reduce slots on the node. The JobTracker used the heartbeat both to detect failures and to make scheduling decisions: task assignments were returned to the TaskTracker in the heartbeat response, so a node only received new work when it asked. A TaskTracker that sent no heartbeat for 10 minutes was declared lost, and its tasks were re-executed on other nodes.

YARN removed the JobTracker and TaskTracker entirely. The NodeManager now sends heartbeats to the ResourceManager, reporting container status and node resources, while a per-application ApplicationMaster tracks task progress. The heartbeat pattern survived; the daemons around it changed. The [Hadoop Task Tracker](/blog/hadoop-task-tracker/) post covers that older design in detail.

## Configuration Settings

The heartbeat properties live in `hdfs-site.xml`. The interval property looks like this:

```xml
<property>
  <name>dfs.heartbeat.interval</name>
  <value>3</value>
</property>
```

You can read the effective value from the command line:

```bash
hdfs getconf -confKey dfs.heartbeat.interval
```

The properties that govern heartbeat behavior are summarized below.

| Property | Default | Purpose |
| --- | --- | --- |
| `dfs.heartbeat.interval` | 3 seconds | How often a DataNode sends a heartbeat |
| `dfs.namenode.stale.datanode.interval` | 30 seconds | Silence after which a node is marked stale |
| `dfs.namenode.heartbeat.recheck-interval` | 300,000 ms | How often the NameNode checks for expired nodes |

Tune these values with care. Shortening the dead-node timeout makes failure detection faster but raises the risk of false positives during garbage collection pauses or network congestion, and every false positive costs a wave of re-replication traffic. For planned maintenance, decommission the node through the NameNode instead of simply stopping it, so HDFS moves its blocks in an orderly way.

## Related Reading

- [What is Job Tracker in Apache Hadoop?](/blog/job-tracker-hadoop/) — What the JobTracker daemon does in Hadoop MapReduce v1 — accepting jobs from clients, scheduling and monitoring tasks, tracking TaskTrackers…
- [Introduction to Hadoop Mapreduce framework](/blog/hadoop-mapreduce-framework/) — An introduction to the Hadoop MapReduce framework — its components, the split, map, combiner, shuffle and sort, and reduce phases, reducer core…
- [What is an Edge Node? Hadoop Cluster, Database, and Applications](/blog/edge-node/) — What an edge node is, its role as the gateway between a Hadoop cluster and the outside network, how to connect to one, and its common uses and…

## Key Takeaways

- A heartbeat is a periodic signal from a worker daemon to its master; in HDFS, DataNodes heartbeat to the NameNode every 3 seconds by default, and that mechanism is still current.
- Heartbeats carry capacity information and return NameNode commands such as replicate or delete block, because the NameNode never initiates connections to DataNodes.
- A DataNode is marked stale after about 30 seconds of silence and dead after about 10.5 minutes, which balances fast failure detection against false positives.
- When a node is declared dead, its blocks become under-replicated and the NameNode schedules re-replication to restore the replication factor.
- The TaskTracker heartbeat belonged to MapReduce 1.x; YARN replaced it with NodeManager heartbeats to the ResourceManager.

## Resources

- Apache Hadoop HDFS Architecture — https://hadoop.apache.org/docs/stable/hadoop-project-dist/hadoop-hdfs/HdfsDesign.html
- Apache Hadoop hdfs-default.xml Configuration Reference — https://hadoop.apache.org/docs/stable/hadoop-project-dist/hadoop-hdfs/hdfs-default.xml
- Apache Hadoop YARN — https://hadoop.apache.org/docs/stable/hadoop-yarn/hadoop-yarn-site/YARN.html

---

*Originally published on nitendratech.com on 2021-08-25, updated 2023-07-22.*
