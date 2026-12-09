---
title: "What is Job Tracker in Apache Hadoop?"
description: "What the JobTracker daemon does in Hadoop MapReduce v1 — accepting jobs from clients, scheduling and monitoring tasks, tracking TaskTrackers through heartbeats, and why it is a single point of failure."
pubDate: 2023-11-27
author: "nitendratech"
updatedDate: 2026-12-08
category: "Data Engineering"
subcategory: "Hadoop"
tags: ["apache-hadoop", "distributed-systems", "batch-processing"]
image: "/images/featured/job-tracker-hadoop.jpg"
imageAlt: "What is Job Tracker in Apache Hadoop?"
---

The JobTracker daemon accepts and tracks MapReduce jobs in Apache Hadoop. In a typical production cluster it runs on a separate machine in its own JVM process. It is essential to MapReduce v1; YARN replaced it with the ResourceManager and ApplicationMaster in v2. It is also the single point of failure for the MapReduce service: if it goes down, every running job halts.

The JobTracker is worth understanding even though it no longer exists in modern Hadoop, because it shows how distributed job scheduling evolved. Its design — one master that knows everything, workers that report in, and a single point of failure — is exactly the set of problems that YARN was created to solve. If you understand the JobTracker, you understand why YARN looks the way it does.

## How MapReduce v1 Was Organised

Hadoop MapReduce v1 had two kinds of daemons. The JobTracker was the master: one per cluster, running on the master node. The TaskTrackers were the workers: one per data node, running on the same machines that stored the data in HDFS. A client submitted a job to the JobTracker, the JobTracker split it into map and reduce tasks, and the TaskTrackers executed those tasks on the nodes closest to the data.

The split between map and reduce tasks is the core of MapReduce. Map tasks process input splits in parallel and produce intermediate key-value pairs; reduce tasks shuffle, sort, and aggregate those pairs into the final output. The JobTracker decided which task ran where, and it kept track of every task's progress from submission to completion.

## The Function of JobTracker in Hadoop

- It takes jobs from client applications.
- It manages job resources, scheduling, and monitoring as the master daemon.
- It acts as a liaison between the [Hadoop framework](/blog/heartbeat-hadoop-hdfs/) and submitted applications.
- It tracks resource availability and job progress, and provides fault tolerance.
- It communicates with the NameNode to determine the location of the data.
- It locates the TaskTracker node with available slots at or near the data to execute the given task.
- It monitors the individual TaskTrackers and reports overall job status back to the client. If a TaskTracker stops sending regular heartbeat signals, the JobTracker considers it failed and schedules its tasks on a different TaskTracker.
- It updates its status when the work is completed.

### Scheduling with data locality

Each TaskTracker had a fixed number of map slots and reduce slots, configured by the cluster administrator. When a TaskTracker had a free map slot, it asked the JobTracker for work through its heartbeat. The JobTracker then picked a task whose input data lived on that node, or failing that, on the same rack — this is data locality, and it mattered because moving computation to the data is far cheaper than moving the data to the computation. Only when no local task was available would the JobTracker assign a task whose data had to travel across the network.

### Heartbeats and failure detection

TaskTrackers sent a heartbeat to the JobTracker every few seconds, reporting their health, available slots, and the progress of running tasks. The heartbeat was both a status report and a sign of life: if a TaskTracker stopped sending heartbeats for a configured interval (ten minutes by default), the JobTracker declared it dead and re-scheduled its tasks on healthy nodes. The same mechanism handled task-level failures. If a map or reduce task failed — because of a bad record, a crash, or a timeout — the JobTracker retried it on another node, up to a configured number of attempts, before failing the whole job.

### Speculative execution

A slow task can delay an entire job, because a reduce phase cannot finish until every map task has finished. The JobTracker handled this with [speculative execution](/blog/speculative-execution-hadoop/): when most tasks were done and a few were lagging, it launched duplicate copies of the stragglers on other nodes and took whichever finished first. The duplicate work costs additional CPU, but it protects the job from a single slow disk or a busy node delaying everything.

## The Single Point of Failure

The JobTracker's greatest weakness was that it held all of the cluster's scheduling state in memory, on one machine, with no standby. If the JobTracker process crashed, every running job stopped — there was no way to recover the in-progress work, and all jobs had to be resubmitted from scratch once the daemon restarted. There was also a scaling ceiling: a single JobTracker could manage only a few thousand nodes before its memory and the heartbeat traffic became the bottleneck.

## What Replaced the JobTracker: YARN

Hadoop 2 replaced MapReduce v1 with YARN (Yet Another Resource Negotiator), which split the JobTracker's two responsibilities — resource management and job scheduling — into separate components:

- **ResourceManager** is the cluster-wide resource manager. It tracks available resources and allocates containers to applications, but it knows nothing about MapReduce. It is the closest analogue to the JobTracker's resource management role.
- **ApplicationMaster** is created per application. It negotiates resources from the ResourceManager, schedules the application's tasks, monitors them, and restarts failed ones. It is the analogue to the JobTracker's per-job scheduling role — except that there is one per job instead of one for the whole cluster, so a failure affects only that job.
- **NodeManager** runs on each data node and manages the containers on that node, replacing the TaskTracker.

This split fixed both of the JobTracker's core problems. Resource management is separated from application logic, so YARN can run Spark, Hive on Tez, Flink, and other engines on the same cluster instead of only MapReduce. And because each job gets its own ApplicationMaster, there is no single daemon whose failure kills every job in the cluster — the ResourceManager itself can run in high-availability mode with a standby.

## Related Reading

- [What is Hadoop Task Tracker?](/blog/hadoop-task-tracker/) — What the Hadoop Task Tracker daemon does — accepting Map, Reduce, and Shuffle tasks from the Job Tracker, running them in separate JVMs, and…
- [Important Apache Hadoop Interview Questions](/blog/apache-hadoop-interview-questions/) — Important Apache Hadoop interview questions and answers covering HDFS, MapReduce, YARN, execution modes, the distributed cache, rack awareness,…
- [Hadoop Tutorials](/blog/hadoop-tutorials/) — An index of Hadoop tutorials — the basics of Hadoop, HDFS, and MapReduce, plus advanced topics such as YARN, data compression, speculative…
- [Rack Awareness in Hadoop HDFS](/blog/rack-awareness-hadoop-hdfs/) — What a rack is in Hadoop, how rack awareness places HDFS data blocks and replicas across racks, and its advantages for bandwidth, rack-failure…

## Key Takeaways

- The JobTracker was the single master daemon of MapReduce v1: it accepted jobs, scheduled tasks, and monitored TaskTrackers.
- TaskTrackers reported through heartbeats; a silent TaskTracker was declared dead and its tasks were re-scheduled elsewhere.
- Data locality — running tasks where the data already lives — was a central scheduling rule.
- The JobTracker was a single point of failure and a scaling bottleneck, because it held all scheduling state in memory on one machine.
- YARN split its roles: the ResourceManager manages resources cluster-wide, and one ApplicationMaster per job handles scheduling and monitoring.
- Hadoop 3 removed MapReduce v1, so the JobTracker no longer exists in supported releases, but its design lessons shape every scheduler that followed.

## Resources

- Apache Hadoop Documentation — MapReduce Tutorial — https://hadoop.apache.org/docs/stable/hadoop-mapreduce-client/hadoop-mapreduce-client-core/MapReduceTutorial.html
- Apache Hadoop Documentation — YARN Architecture — https://hadoop.apache.org/docs/stable/hadoop-yarn/hadoop-yarn-site/YARN.html
- Hadoop: The Definitive Guide, 4th Edition, by Tom White — Chapter 2 (MapReduce) and Chapter 4 (YARN)
- Apache Hadoop Wiki — MapReduce v1 vs YARN — https://cwiki.apache.org/confluence/display/HADOOP2/MapReduce+v1+vs+YARN

---

*Originally published on nitendratech.com on 2023-11-27, updated 2024-02-19.*
