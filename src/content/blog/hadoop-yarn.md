---
title: "Hadoop Yarn and Its Commands"
description: "What Hadoop YARN (Yet Another Resource Negotiator) is, how it manages cluster resources in Hadoop 2, and the yarn logs CLI commands for viewing, filtering, and downloading application and container logs."
pubDate: 2018-02-07
author: "nitendratech"
updatedDate: 2026-12-08
category: "Data Engineering"
subcategory: "YARN"
draft: false
tags: ["apache-hadoop", "distributed-systems", "batch-processing"]
image: "/images/featured/hadoop-yarn.jpg"
imageAlt: "Hadoop Yarn and Its Commands"
---

YARN stands for Yet Another Resource Negotiator. It is the cluster resource management and job scheduling layer that Hadoop 2 introduced to separate resource allocation from the processing model of a single engine. Before YARN, MapReduce owned both responsibilities through its JobTracker, so a cluster built for MapReduce could not easily share its machines with other frameworks. YARN removes that coupling. Multiple data processing engines, including [SQL (Structured Query Language)](/blog/learn-sql/) engines, real-time streaming systems, data science workloads, graph processing frameworks, and batch engines such as [MapReduce](/blog/hadoop-mapreduce-framework/), Tez, and [Spark](/blog/apache-spark/), can run against data stored on one platform and share the same pool of cluster resources.

In the Hadoop stack, YARN sits alongside [HDFS (Hadoop Distributed File System)](/blog/hadoop-hdfs/). HDFS stores the data, and YARN decides which applications receive CPU and memory, on which nodes, and in what order. That division is the central design idea. Storage stays in one place, while compute becomes a shared, negotiable resource instead of a fixed property of one framework.

![yarn_architecture](/images/yarn_arch.png)

## Why YARN Exists

A shared cluster creates a scheduling problem that a single-framework cluster never faces. A long batch job, an interactive query, and a streaming application all compete for the same machines, and each values latency, throughput, and fairness differently. YARN gives the platform team one place to express those policies through queues and capacity rules.

The second benefit is framework independence. YARN does not care whether an application follows the MapReduce model, because the application supplies its own coordination logic, so a new engine can run on an existing cluster without separate machines. The trade-off is operational complexity. Operators now manage queue capacity, container sizing, and application priorities as first-class concerns.

## Core Components

YARN splits the old JobTracker responsibilities into a global ResourceManager and a per-application ApplicationMaster, with a NodeManager agent on every worker node. Each component has a narrow job, and that separation is what lets the system scale and stay framework neutral.

| Component | Responsibility |
| --- | --- |
| ResourceManager | Arbitrates cluster resources among all applications through its Scheduler and ApplicationsManager |
| NodeManager | Runs on each node, launches and monitors containers, and reports resource usage and node health |
| ApplicationMaster | Runs per application, negotiates containers from the ResourceManager, and tracks the application's own tasks |
| Container | A bundle of resources, principally memory and virtual cores, allocated on one node for one task |

The ResourceManager is the ultimate authority for allocation. Its Scheduler assigns containers subject to queue capacities and other constraints, but it does not monitor application progress or restart failed tasks. Its ApplicationsManager accepts submissions, negotiates the first container for the ApplicationMaster, and restarts that ApplicationMaster if it fails. The ApplicationMaster then requests further containers for the application's tasks, works with NodeManagers to launch them, and handles task-level failure according to the framework's own logic. A MapReduce ApplicationMaster retries a failed map task, while a Spark ApplicationMaster coordinates executors, and YARN itself remains indifferent to that difference.

## How an Application Runs

The execution flow follows directly from those roles. A client submits an application to the ResourceManager, which allocates a container on some NodeManager and launches the ApplicationMaster inside it. The ApplicationMaster registers with the ResourceManager and requests containers with the memory, cores, and locality preferences its tasks need. The Scheduler grants containers as capacity allows, the ApplicationMaster asks the relevant NodeManagers to start the tasks, and the NodeManagers monitor those containers and report back. When the application finishes, the ApplicationMaster unregisters and its containers return to the pool for the next application.

Locality is where data engineering judgment enters the picture. A task that runs on the node holding its input block avoids a network transfer, so frameworks express locality preferences in their container requests, and the Scheduler balances those preferences against waiting time. Large scans tolerate some remote reads, while shuffle-heavy or latency-sensitive jobs suffer quickly when placement goes wrong.

## Queues, Capacity, and Fairness

Queues are the main governance tool in YARN. Administrators divide cluster capacity among queues, set minimum and maximum shares, and control which users may submit to each queue. A production queue can hold guaranteed capacity for scheduled pipelines while a shared queue absorbs ad hoc analysis, and unused capacity can still flow to whichever queue has pending work.

Two failure patterns recur in production. The first is oversized container requests, where every task asks for far more memory than it uses and the queue fills with reserved but idle capacity. The second is the opposite error, where undersized containers get killed by the NodeManager for exceeding their memory limit and the application retries the same task repeatedly. Both problems look like YARN faults from the outside, but both start with application configuration. Right-sizing executor and task memory, and watching container kill reasons in the logs, resolves most of them.

## Application and Container Logs

Application, system, and container logs are the first evidence source when a job fails. Each container writes its standard output, standard error, and framework logs on the node where it ran. When log aggregation is enabled, YARN collects the container logs for an application into a shared file system location after the application completes, grouped by node, so engineers can inspect them after the containers and even the nodes are gone. Every application receives a unique application ID at submission, and that ID is the key for retrieving its logs through the ResourceManager web UI or the command line.

The command line offers more control than the web UI, so it remains the practical debugging tool. The basic form prints the logs for one application.

```bash
yarn logs -applicationId <Application ID>
```

Most investigations start narrower than that. The ApplicationMaster log usually explains scheduling delays, container launch failures, and the final application status, while a single failed container's standard error usually holds the task exception. The following commands cover those two starting points.

```bash
yarn logs -applicationId <Application ID> -am 1
yarn logs -applicationId <Application ID> -log_files stderr
```

The `-log_files` option selects a log type such as standard output or standard error, and it accepts Java regular expressions, so a pattern can match several log types at once. When the failing container is known, engineers can list container IDs first, then read one container's logs or only the last portion of a large file by passing a negative size value. Downloading the full log set to a local folder helps when a failure needs offline analysis or needs to be attached to an incident record.

```bash
yarn logs -applicationId <Application ID> -show_application_log_info
yarn logs -applicationId <Application ID> -containerId <Container ID> -size -10000
yarn logs -applicationId <Application ID> -out <path_to_local_folder>
```

Retention deserves the same attention as retrieval. Aggregated logs are deleted after a configured retention period, so teams that investigate failures days later must set retention to match their incident process.

## Best Practices and Common Pitfalls

Effective YARN operation rests on a few habits. Size containers from measured task memory, give production and ad hoc workloads separate queues, and enable log aggregation with retention that covers the real debugging window. Treat repeated container kills, long pending times, and chronic locality misses as configuration signals, not background noise.

YARN does not schedule tasks. YARN allocates containers and enforces policy, while each framework's ApplicationMaster decides what runs inside those containers and how failures are handled. Engineers who keep that boundary clear debug faster, because they look to the ResourceManager for allocation problems and to the ApplicationMaster and container logs for application problems.

## Related Reading

- [Hadoop YARN and Its Commands](/blog/hadoop-yarn-commands/) — YARN — Yet Another Resource Negotiator — manages cluster resources and job scheduling in Hadoop, and its CLI commands list applications, nodes,…
- [Important Apache Hadoop Interview Questions](/blog/apache-hadoop-interview-questions/) — Important Apache Hadoop interview questions and answers covering HDFS, MapReduce, YARN, execution modes, the distributed cache, rack awareness,…

## Key Takeaways

- YARN separates cluster resource management from any single processing framework, so MapReduce, Spark, Tez, SQL, and streaming engines can share one cluster.
- The ResourceManager arbitrates resources, NodeManagers run and monitor containers on each node, and a per-application ApplicationMaster negotiates containers and tracks its own tasks.
- Queues express capacity and fairness policy, and container right-sizing prevents both idle reserved capacity and memory-limit container kills.
- Log aggregation preserves container logs after completion, and the application ID is the key for retrieving them with the command line.

## Resources

- Apache Hadoop YARN — https://hadoop.apache.org/docs/r3.3.3/hadoop-yarn/hadoop-yarn-site/YARN.html
- Apache Hadoop YARN Commands — https://hadoop.apache.org/docs/r3.0.0/hadoop-yarn/hadoop-yarn-site/YarnCommands.html
- Using the YARN CLI to view logs for applications — https://docs.cloudera.com/cdp-private-cloud-base/7.1.9/yarn-using-ui-cli/topics/yarn-use-cli-view-logs-applications.html
