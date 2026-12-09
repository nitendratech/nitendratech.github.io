---
title: "Hadoop YARN and Its Commands"
description: "YARN — Yet Another Resource Negotiator — manages cluster resources and job scheduling in Hadoop, and its CLI commands list applications, nodes, and queues and view application and container logs."
pubDate: 2018-02-08
author: "nitendratech"
updatedDate: 2026-12-08
category: "Data Engineering"
subcategory: "Hadoop"
tags: ["apache-hadoop", "distributed-systems", "batch-processing"]
image: "/images/featured/hadoop-yarn-commands.jpg"
imageAlt: "Hadoop YARN and Its Commands"
---

YARN stands for Yet Another Resource Negotiator. It is the centralized cluster resource management and job scheduling platform that Hadoop 2 introduced, and it allows multiple data processing engines, including SQL, real-time streaming, data science, graph processing, and batch processing, to handle data stored on a single platform. In the Hadoop stack, YARN sits alongside HDFS (Hadoop Distributed File System) and acts as the mediator between stored data and processing engines such as Tez and Spark. All applications running under YARN share a common pool of cluster resources, and YARN does not require those applications to follow the MapReduce model.

Operating such a cluster from the command line rests on a small set of commands. Engineers use them to see which applications are running, why an application is waiting, which nodes are healthy, how much capacity a queue holds, and what a failed container actually printed before it died. This post covers those commands in the order an investigation usually needs them, with the log commands in the most detail because they carry most day-to-day debugging.

## Listing and Inspecting Applications

Every application receives a unique application ID when it is submitted, and that ID anchors almost every other command. The application command lists applications known to the ResourceManager and filters them by state or type, which answers the first operational question of what is running, pending, finished, or failed right now.

```bash
yarn application -list
yarn application -list -appStates RUNNING,ACCEPTED
yarn application -status <Application ID>
```

The status form prints the detailed report for one application, including its state, queue, progress, and the tracking address for its ApplicationMaster. That report separates the two most common complaints quickly. An application stuck in an accepted state is usually waiting for queue capacity or for its ApplicationMaster container, while a running application with no progress usually has a task, data, or downstream dependency problem inside the framework itself. Killing an application also goes through this command, and engineers should treat it as a deliberate operational action because the framework may not checkpoint its work first.

```bash
yarn application -kill <Application ID>
```

Application attempts and containers have their own inspection commands. Repeated attempts point at ApplicationMaster failure rather than task failure, and container inspection helps when failures cluster on particular nodes.

```bash
yarn applicationattempt -list <Application ID>
yarn container -list <Application Attempt ID>
yarn container -status <Container ID>
```

## Checking Nodes and Queues

When applications wait despite apparently free capacity, the cause often sits in node health or queue configuration rather than in the application. The node command lists the NodeManagers reporting to the ResourceManager and shows the state of an individual node, including its available and used resources. Nodes in an unhealthy or decommissioning state explain capacity that exists on paper but never receives containers.

```bash
yarn node -list
yarn node -status <Node ID>
```

The queue command prints the status of one queue, including its capacity, current usage, and the applications waiting in it. Comparing queue usage with node capacity tells engineers whether a delay is a policy limit or a hardware limit. A queue at its maximum capacity with idle nodes elsewhere is a governance decision to revisit with the platform team, not a fault to debug in application code. Moving a running application to a different queue is possible where the scheduler and permissions allow it, and it is the standard remedy when a job lands in the wrong queue by mistake.

```bash
yarn queue -status <Queue Name>
```

## Where Container Logs Live

Application, system, and container logs are essential for debugging failed work. Each container writes its standard output, standard error, and framework logs to local disk on the node where it ran. When log aggregation is enabled, the NodeManagers upload those logs to a shared file system location, normally HDFS, after the application finishes, grouping the container logs by node so they survive container cleanup. Engineers can then retrieve logs by application ID long after the containers themselves are gone, subject to the configured retention period.

The ResourceManager web UI exposes container logs through links, but the command line offers filtering, sizing, and download options that the UI does not. For that reason, the log command is the primary debugging interface on most clusters, for both running and finished applications.

## Viewing Logs for an Application

The basic form prints all log files for one application. On a large job this output is enormous, so engineers normally narrow it immediately by log type, by ApplicationMaster, or by container.

```bash
yarn logs -applicationId <Application ID>
```

The log file option selects one log type across the application's containers. Standard error usually holds the exception that killed a task, while standard output holds the application's own printed output. The option also accepts Java regular expressions, so one pattern can match several log types when a framework writes multiple named logs.

```bash
yarn logs -applicationId <Application ID> -log_files stderr
yarn logs -applicationId <Application ID> -log_files stdout
yarn logs -applicationId <Application ID> -log_files .*
```

The ApplicationMaster log deserves separate attention because it records scheduling requests, container launch results, and the application's final status. Reading it first distinguishes an application that never received resources from one whose tasks failed after launch. The option accepts a specific attempt number or all attempts, which matters when an ApplicationMaster restarted and the first attempt holds the original failure.

```bash
yarn logs -applicationId <Application ID> -am 1
yarn logs -applicationId <Application ID> -am ALL
```

## Narrowing to One Container

Large applications produce more log volume than anyone can read end to end, so the workflow narrows in stages. First, list the container IDs and the log file names and sizes that exist for the application. That inventory shows which containers ran, on which nodes, and which log types are available before any content is printed.

```bash
yarn logs -applicationId <Application ID> -show_application_log_info
yarn logs -applicationId <Application ID> -show_container_log_info
```

With a container ID in hand, engineers can print only that container's logs. Combining the container option with a log type and a size limit keeps the output focused on the evidence that matters. A positive size prints the first bytes of each log file, which suits startup failures, and a negative size prints the last bytes, which suits the far more common case where the exception sits at the end of a long log.

```bash
yarn logs -applicationId <Application ID> -containerId <Container ID>
yarn logs -applicationId <Application ID> -containerId <Container ID> -log_files stderr -size -10000
```

Two details cause avoidable confusion. The size value counts bytes, not lines, so a small value can cut through a stack trace. Option availability also varies across releases, so the help output on the cluster itself is the reliable reference.

```bash
yarn logs -help
```

## Downloading Logs

Some investigations need the complete log set rather than a terminal view. Downloading writes the application's container logs to a local folder, organized in parent folders labeled with the applicable node ID. Engineers use this form to attach evidence to an incident record, to search the full set with local tools, or to preserve logs before the aggregation retention period deletes them.

```bash
yarn logs -applicationId <Application ID> -out <path_to_local_folder>
```

Download discipline matters on shared clusters, because a large application can produce gigabytes of logs. The staged approach of inventory first, then the ApplicationMaster log, then the failing container's standard error resolves most incidents with a fraction of that volume.

## A Practical Debugging Sequence

A consistent sequence turns these commands into a method. Confirm the application state and queue with the application status command. Read the first ApplicationMaster attempt's logs to learn whether containers launched and how the application ended. Identify the failed containers from the log inventory, then read the tail of their standard error for the root exception. Check node and queue status only when the evidence points at capacity or placement rather than code or data. This order keeps each step small, and each answer decides whether the next step is needed at all.

## Related Reading

- [Hadoop Yarn and Its Commands](/blog/hadoop-yarn/) — What Hadoop YARN (Yet Another Resource Negotiator) is, how it manages cluster resources in Hadoop 2, and the yarn logs CLI commands for viewing,…
- [Most Useful Apache Hadoop HDFS Commands](/blog/apache-hadoop-hdfs-commands/) — A practical reference of the most useful Hadoop HDFS shell commands — creating directories, listing, copying, moving, and removing files, checking…
- [Important Homebrew Commands](/blog/important-homebrew-commands/) — A quick reference of important Homebrew commands for installing, upgrading, listing, and removing packages and cask applications from the command…
- [Important Apache Hadoop Interview Questions](/blog/apache-hadoop-interview-questions/) — Important Apache Hadoop interview questions and answers covering HDFS, MapReduce, YARN, execution modes, the distributed cache, rack awareness,…
- [Linux Admin Commands](/blog/linux-admin-commands/) — Important Linux admin commands for monitoring processes and memory — listing processes with ps, checking uptime, killing processes, monitoring…
- [Apache Hadoop 3 Changes](/blog/apache-hadoop-3-changes/) — The important enhancements in Apache Hadoop 3 over Hadoop 2 — Java 8, HDFS erasure coding, changed default ports, YARN Timeline Service v.2,…

## Key Takeaways

- The application command lists, inspects, and kills applications, and the application ID anchors every other investigation command.
- Node and queue status commands separate capacity and policy limits from application faults when work waits unexpectedly.
- Aggregated container logs remain available by application ID after completion, and the command line filters them by log type, ApplicationMaster attempt, container, and byte size.
- A negative size value prints the tail of a log file, where task exceptions usually appear, and full downloads should follow narrower checks rather than precede them.

## Resources

- Apache Hadoop YARN Commands — https://hadoop.apache.org/docs/r3.0.0/hadoop-yarn/hadoop-yarn-site/YarnCommands.html
- Apache Hadoop YARN — https://hadoop.apache.org/docs/r3.3.3/hadoop-yarn/hadoop-yarn-site/YARN.html
- Using the YARN CLI to view logs for applications — https://docs.cloudera.com/cdp-private-cloud-base/7.1.9/yarn-using-ui-cli/topics/yarn-use-cli-view-logs-applications.html
