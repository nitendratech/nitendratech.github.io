---
title: "Data Locality in Spark"
description: "What data locality means in Apache Spark and its five levels — PROCESS_LOCAL, NODE_LOCAL, NO_PREF, RACK_LOCAL, and ANY — ordered from closest to farthest from the running code."
pubDate: 2019-09-24
author: "nitendratech"
updatedDate: 2026-12-08
category: "Data Engineering"
subcategory: "Spark"
draft: false
tags: ["apache-spark", "distributed-systems", "batch-processing"]
image: "/images/featured/data-locality-spark.jpg"
imageAlt: "Data Locality in Spark"
---

Data locality refers to how close data is to the code processing it. Having the code and the data together tends to make computations faster in [Apache Spark](/blog/apache-spark/). If the code and data are separated, either one has to move to the other. Moving the serialized code through the network is faster than moving the data through the network. As the size of the code is smaller than the data itself, this helps in the use of fewer network resources.

## The Five Locality Levels

There are several levels of locality based on the data's current location. Below are the locality levels in order from closest to farthest.

## PROCESS_LOCAL

At this level, data is in the same JVM as the running code. This is the best locality possible in Spark.

PROCESS_LOCAL happens when a task runs in the same executor that already holds the data in memory, usually because a previous stage cached an RDD partition there. No network transfer occurs, and no inter-process communication is needed. The task reads directly from the executor's memory. Cached datasets, broadcast variables already in memory, and repeated reads of the same partition all produce PROCESS_LOCAL tasks.

## NODE_LOCAL

At this level, data is on the same node. Examples might be in HDFS on the same node, or in another executor on the same node. This is a little slower than PROCESS_LOCAL because the data has to travel between processes.

NODE_LOCAL is the common case for HDFS-backed pipelines. HDFS stores each block on three nodes, so the scheduler usually finds a free executor on one of those nodes. The data travels from the disk or the DataNode process to the executor process on the same machine, using local disk and loopback networking rather than the cluster network. That transfer is fast, but it still involves a copy between processes.

## NO_PREF

At this level, data is accessed equally quickly from anywhere and has no locality preference.

NO_PREF applies to data with no preferred location, such as data read from a source that is equally distant from every executor. The scheduler treats all executors as equal and places the task wherever capacity is available. This level is neither good nor bad. It simply means locality cannot help, so the scheduler optimizes for resource availability instead.

## RACK_LOCAL

At this level, data is on the same rack of servers. Data is on a different server on the same rack so needs to be sent over the network, typically through a single switch.

RACK_LOCAL is the first level where the data crosses the network. The transfer passes through one switch, so latency is higher than NODE_LOCAL, but the traffic stays inside the rack.

## ANY

At this level, data is elsewhere on the network and not in the same rack.

ANY is the worst locality level. The data crosses at least one switch, and often several, before it reaches the executor. Latency is highest, bandwidth consumption is highest, and the transfer competes with traffic from other racks. A stage dominated by ANY tasks is slow in a way that adding executors cannot fix, because more executors only create more remote reads. The fix is usually upstream: better partitioning, better caching, or better storage placement.

## Delay Scheduling and spark.locality.wait

Spark does not accept the first available executor. It uses delay scheduling, a strategy that waits briefly for a better placement before falling back to a worse one. When a task becomes ready, the scheduler first looks for an executor that offers PROCESS_LOCAL. If none is free, it waits. After a short delay it accepts NODE_LOCAL, then after another delay RACK_LOCAL, and finally ANY. The wait at each level is controlled by the `spark.locality.wait` setting, which defaults to 3 seconds per level.

The default of 3 seconds is a deliberate trade-off. A task that waits 3 seconds for a local slot saves a remote transfer that might take much longer, so the wait usually pays for itself. A task that waits too long wastes executor capacity that could have done useful work. The setting can be tuned per level with `spark.locality.wait.process`, `spark.locality.wait.node`, and `spark.locality.wait.rack`, but the default suits most workloads. Shortening the wait makes scheduling more aggressive and increases remote reads.

## Locality in the Cloud

Cloud deployments change the locality picture fundamentally. Object storage such as Amazon S3, Google Cloud Storage, or Azure Blob Storage has no concept of locality. The data lives in a remote service, not on any node in the cluster, so every read is a remote read. Spark reports ANY for these tasks, and that is normal. There is no local executor to wait for, and no delay scheduling can improve the placement.

Caching changes the picture on later passes. A dataset cached in executor memory after its first read from S3 produces PROCESS_LOCAL reads the second time it is used, so a pipeline that reads the same object-storage dataset in three stages should cache it after the first read instead of paying the remote transfer three times.

## Checking Locality in the Spark UI

The Spark UI shows the locality each task achieved. Open a stage in the Stages tab and read the Locality Level column: a stage full of PROCESS_LOCAL and NODE_LOCAL tasks is reading data where it sits, while a stage dominated by ANY is pulling data across the network. Treat a high ANY share as the first place to look when a stage is slow, before adding executors or tuning memory.

## Related Reading

- [What is Parallelism in Apache Spark?](/blog/parallelism-apache-spark/) — What parallelism means in Apache Spark — splitting data into partitions processed concurrently across cluster nodes via RDDs — and its advantages:…
- [What are Hadoop Execution Modes?](/blog/hadoop-execution-modes/) — The three Hadoop execution modes — standalone (local), pseudo-distributed single-node, and fully distributed multi-node — and how each one runs…
- [What are Apache Pig execution Modes?](/blog/apache-pig-execution-modes/) — The Apache Pig execution modes explained — local, Tez local, Spark local, MapReduce, Tez, and Spark modes, the command to run each one, and the…
- [Starting Apache Spark Application](/blog/starting-apache-spark-application/) — How to start an Apache Spark application by creating a SparkContext with SparkConf and creating parallelized collections from local data.
- [Rack Awareness in Hadoop HDFS](/blog/rack-awareness-hadoop-hdfs/) — What a rack is in Hadoop, how rack awareness places HDFS data blocks and replicas across racks, and its advantages for bandwidth, rack-failure…

## Key Takeaways

- Data locality measures how close data is to the code processing it, and moving small code to large data is cheaper than moving the data.
- The five locality levels, from closest to farthest, are PROCESS_LOCAL, NODE_LOCAL, NO_PREF, RACK_LOCAL, and ANY.
- Delay scheduling makes Spark wait briefly for a better placement, with `spark.locality.wait` defaulting to 3 seconds per level.
- The Spark UI Stages tab shows the locality level each task achieved, so a stage dominated by ANY is the first suspect when a stage is slow.
- A stage dominated by ANY tasks is slow in a way that adding executors cannot fix, because more executors only create more remote reads.
- Object storage such as S3 has no locality, so ANY is normal on the first read in the cloud, and caching is what restores local reads on later passes.

## References

[https://spark.apache.org/docs/latest/tuning.html#data-locality](https://spark.apache.org/docs/latest/tuning.html#data-locality)

## Resources

- Apache Spark Documentation, Tuning Spark: Data Locality — https://spark.apache.org/docs/latest/tuning.html#data-locality
- Apache Spark Documentation, Configuration: spark.locality.wait — https://spark.apache.org/docs/latest/configuration.html
- Apache Spark Documentation, Web UI — https://spark.apache.org/docs/latest/web-ui.html

---

*Originally published on nitendratech.com on 2019-09-24, updated 2022-06-06.*
