---
title: "What is Hadoop Task Tracker?"
description: "What the Hadoop Task Tracker daemon does — accepting Map, Reduce, and Shuffle tasks from the Job Tracker, running them in separate JVMs, and reporting status through heartbeat signals."
pubDate: 2022-06-28
author: "nitendratech"
updatedDate: 2026-12-08
category: "Data Engineering"
subcategory: "Hadoop"
draft: false
tags: ["apache-hadoop", "distributed-systems", "batch-processing"]
image: "/images/featured/hadoop-task-tracker.jpg"
imageAlt: "What is Hadoop Task Tracker?"
---

The Task Tracker was the worker daemon of MapReduce 1.x, the original compute framework in [Hadoop](/blog/apache-hadoop/) 1.x. It no longer exists in current Hadoop releases: Hadoop 2.x replaced the JobTracker and TaskTracker pair with YARN, and Hadoop 3.x runs MapReduce as one application framework among many on top of YARN. The Task Tracker still comes up in interviews and in older architecture documents, and understanding how it worked explains why YARN is designed the way it is. This post describes what the Task Tracker did, how it communicated with the Job Tracker, and what replaced each of its responsibilities.

## What the Task Tracker Did

In a MapReduce 1.x cluster, each worker node ran two daemons side by side: a DataNode for HDFS storage and a TaskTracker for compute. The TaskTracker accepted map and reduce tasks from the JobTracker, the single master daemon that scheduled all jobs in the cluster. For every task it accepted, the TaskTracker launched a separate child JVM process to run the actual work. Process isolation mattered: a task that crashed, ran out of memory, or looped forever could be killed without taking the TaskTracker daemon down with it.

While tasks ran, the TaskTracker monitored them. It tracked progress reports from each task, captured standard output and error streams, and recorded exit codes. When a task finished or failed, the TaskTracker reported the outcome to the JobTracker, which decided whether to retry the task elsewhere. The TaskTracker also hosted the HTTP server from which reduce tasks fetched map outputs during the shuffle phase, so intermediate data moved directly between worker nodes rather than through the master.

## Slots: Fixed Map and Reduce Capacity

A TaskTracker advertised a fixed number of slots, split by task type. The defaults were two map slots and two reduce slots per node, configured through `mapred.tasktracker.map.tasks.maximum` and `mapred.tasktracker.reduce.tasks.maximum`. A node could run at most that many tasks of each type at once, regardless of how much CPU or memory the tasks actually needed.

Slots were simple, and that simplicity became the problem. Map slots and reduce slots were not interchangeable: a node could sit with idle reduce slots while map tasks queued across the cluster, wasting capacity that no configuration could reclaim. Slots also ignored resource differences between tasks. A memory-heavy reduce task and a lightweight map task each consumed one slot, so administrators sized slots for the worst case and underused the hardware, or sized for the average and watched tasks get killed for exceeding memory limits. Fixed slots made cluster capacity a static, hand-tuned guess.

## Heartbeat Communication with the Job Tracker

The TaskTracker communicated with the JobTracker through [heartbeats](/blog/heartbeat-hadoop-hdfs/), sent every 3 seconds by default. Each heartbeat reported the status and progress of every running task on the node, along with the number of free map and reduce slots. Scheduling was pull-based: the JobTracker never pushed work unprompted. When a heartbeat arrived showing free slots, the JobTracker selected tasks for that node and returned the assignments in the heartbeat response.

When choosing which tasks to assign, the JobTracker preferred data locality. It first looked for a pending map task whose input block already lived on that node. Failing that, it looked for a task with data on the same rack. Only when neither existed did it assign a task whose data had to cross the network. Moving computation to the data, rather than data to the computation, was the central scheduling principle of MapReduce, and the heartbeat was the mechanism that made it practical.

The heartbeat doubled as the failure detector. A TaskTracker that sent no heartbeat for 10 minutes (`mapred.tasktracker.expiry.interval`, 600,000 milliseconds by default) was declared lost. The JobTracker then re-executed its in-flight tasks on other nodes. Individual task failures were handled the same way at a smaller scale: a failed task attempt was retried, typically up to four attempts, before the job itself was failed.

## Why MapReduce 1.x Did Not Scale

Two structural limits ended the JobTracker and TaskTracker design. The first was the JobTracker itself. One daemon handled resource management for the whole cluster, job scheduling, task monitoring, and failure recovery for every job. That concentration made it both a single point of failure, whose crash killed all running jobs, and a scalability bottleneck as clusters grew into the thousands of nodes and tens of thousands of concurrent tasks. Every heartbeat from every TaskTracker, carrying status for every task, landed on that one process.

The second limit was that the framework ran only MapReduce. The slot model, the scheduling logic, and the daemon pair existed solely to execute map and reduce tasks. Interactive query engines, iterative machine learning, and stream processing each needed their own cluster or their own workarounds. A general-purpose cluster manager was the obvious next step, and that is what YARN delivered.

## What Replaced It in YARN

YARN split the JobTracker's responsibilities across three components and replaced the TaskTracker with a general-purpose node agent. The ResourceManager is the global authority that arbitrates cluster resources among all applications. The NodeManager runs on every worker node, launches and monitors containers, tracks their CPU and memory use, and reports node health to the ResourceManager through heartbeats. Each application gets its own ApplicationMaster, which negotiates resources from the ResourceManager and coordinates that application's tasks; for MapReduce jobs, that component is the MRAppMaster.

The mapping from the old design to the new one is direct:

| MapReduce 1.x | YARN equivalent |
| --- | --- |
| JobTracker (resource management) | ResourceManager |
| JobTracker (job scheduling and monitoring) | ApplicationMaster, one per application |
| TaskTracker | NodeManager |
| Map and reduce slots | Containers sized by memory and CPU |
| TaskTracker heartbeat to JobTracker | NodeManager heartbeat to ResourceManager |

Containers fixed the slot problem: instead of fixed map and reduce slots, each task requests the memory and CPU it actually needs, and the scheduler packs containers onto nodes accordingly. Per-application ApplicationMasters fixed the bottleneck: job-specific monitoring moved out of the central daemon, so the ResourceManager only arbitrates resources. And because YARN is framework-agnostic, Spark, Tez, Flink, and MapReduce now share one cluster under common capacity and fairness policies. MapReduce kept API compatibility through the transition, so existing jobs ran on YARN with a recompile.

## Related Reading

- [What is Job Tracker in Apache Hadoop?](/blog/job-tracker-hadoop/) — What the JobTracker daemon does in Hadoop MapReduce v1 — accepting jobs from clients, scheduling and monitoring tasks, tracking TaskTrackers…
- [Messaging, Queues, and Task Scheduling Interview Questions and Answers](/blog/messaging-queues-and-task-scheduling-interview-questions/) — Interview questions and answers on messaging, queues, and task scheduling — queue vs pub-sub, effectively-once processing, dead-letter queues,…
- [Introduction to Hadoop Mapreduce framework](/blog/hadoop-mapreduce-framework/) — An introduction to the Hadoop MapReduce framework — its components, the split, map, combiner, shuffle and sort, and reduce phases, reducer core…
- [Messaging, Queues, and Task Scheduling](/blog/messaging-queues-and-task-scheduling/) — How distributed queues and pub-sub systems work, what delivery guarantees really mean, and how to design a task scheduler that runs reliably every…

## Key Takeaways

- The Task Tracker was the MapReduce 1.x worker daemon; it ran map and reduce tasks in separate child JVMs and reported status to the JobTracker.
- Capacity was expressed as fixed map and reduce slots, two of each per node by default, which wasted resources because slots were not interchangeable or resource-aware.
- TaskTrackers heartbeated to the JobTracker every 3 seconds with task progress and free slots, and received assignments in the response, preferring data-local tasks.
- The JobTracker was a single point of failure and a scalability bottleneck, and the framework ran only MapReduce.
- YARN replaced the pair with the ResourceManager, per-node NodeManagers, and a per-application ApplicationMaster, with containers replacing slots.

## Resources

- Apache Hadoop YARN — https://hadoop.apache.org/docs/stable/hadoop-yarn/hadoop-yarn-site/YARN.html
- Apache Hadoop MapReduce Tutorial — https://hadoop.apache.org/docs/stable/hadoop-mapreduce-client/hadoop-mapreduce-client-core/MapReduceTutorial.html
- Apache Hadoop HDFS Architecture — https://hadoop.apache.org/docs/stable/hadoop-project-dist/hadoop-hdfs/HdfsDesign.html

---

*Originally published on nitendratech.com on 2022-06-28, updated 2023-07-22.*
