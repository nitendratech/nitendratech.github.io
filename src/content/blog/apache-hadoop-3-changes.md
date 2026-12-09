---
title: "Apache Hadoop 3 Changes"
description: "The important enhancements in Apache Hadoop 3 over Hadoop 2 — Java 8, HDFS erasure coding, changed default ports, YARN Timeline Service v.2, opportunistic containers, and support for more than two NameNodes."
pubDate: 2019-05-11
author: "nitendratech"
updatedDate: 2026-12-08
category: "Data Engineering"
subcategory: "Hadoop"
tags: ["apache-hadoop", "distributed-systems", "batch-processing"]
image: "/images/featured/apache-hadoop-3-changes.jpg"
imageAlt: "Apache Hadoop 3 Changes"
---

Apache Hadoop 3 incorporated a number of significant enhancements over the Hadoop 2.x line. Some changes save storage, some remove scaling and availability limits, and some deliberately break compatibility. This post covers the important enhancements, what problem each one solves, and what each one costs to adopt.

## Java 8 as the Minimum Version

Hadoop 3 raised the minimum Java version from Java 7 to Java 8, and Hadoop's own jar files are compiled with the Java 8 runtime. Applications written for Java 7 or below need to be rebuilt and tested on Java 8 before the platform upgrade. The practical risk sits in dependencies, because older libraries and native components can fail in ways that only appear under load.

## Erasure Coding in HDFS

The headline storage change is erasure coding in [HDFS (Hadoop Distributed File System)](/blog/hadoop-hdfs/). Default three-way replication stores three full copies of every block, which means 200 percent storage overhead. That cost is justified for hot data, but large clusters hold substantial cold and warm data sets with low input and output activity, and replicating those data sets three times wastes disk capacity.

Erasure coding stores data durably with far less overhead. It splits a file into data cells, computes parity cells from them, and distributes the cells across DataNodes as a striped block group. A Reed-Solomon policy with six data cells and three parity cells stores nine blocks for every six blocks of data, which is 1.5 times overhead instead of three times, while still tolerating the loss of any three blocks in the group. A ten data and four parity policy reaches 1.4 times overhead. The same fault tolerance therefore costs roughly half the storage, which changes the economics of keeping historical data online.

The trade-off is computation and network traffic. Reconstructing a lost block requires reading the surviving cells and decoding them, so erasure coding suits colder data, large files, and sequential access, and suits small files and latency-sensitive workloads poorly. Adoption is deliberate. Administrators enable a policy on a directory, and existing replicated data stays as it is until it is rewritten.

## Default Ports Moved Out of the Ephemeral Range

Several Hadoop 2 default ports sat inside the Linux ephemeral port range, 32768 to 61000, which the operating system also uses for outbound connections. A daemon could therefore fail to bind its port at startup because another process already held it, a failure that appeared intermittently and resisted reproduction. Hadoop 3 moved the conflicting defaults for the NameNode, Secondary NameNode, DataNode, and Key Management Server out of that range.

| Service | Hadoop 2.x Default | Hadoop 3.x Default |
| --- | --- | --- |
| NameNode HTTP UI | 50070 | 9870 |
| NameNode HTTPS UI | 50470 | 9871 |
| Secondary NameNode HTTP UI | 50090 | 9868 |
| Secondary NameNode HTTPS | 50091 | 9869 |
| DataNode data transfer | 50010 | 9866 |
| DataNode IPC | 50020 | 9867 |
| DataNode HTTP UI | 50075 | 9864 |
| DataNode HTTPS UI | 50475 | 9865 |

One port needs special care. Hadoop 3.0.0 briefly moved the NameNode RPC port from 8020 to 9820, and Hadoop 3.0.1 changed it back to 8020, because stored HDFS paths in downstream systems embed that port. Configurations and runbooks copied from early Hadoop 3.0.0 material can therefore carry a port that current 3.x clusters do not use.

## Support for More Than Two NameNodes

Hadoop 2 NameNode high availability provided one active NameNode and one standby NameNode, replicating edits to a quorum of three JournalNodes and tolerating the failure of any one node. That design leaves a window of exposure during maintenance, because taking the standby down for patching removes the safety net until it returns.

Hadoop 3 allows multiple standby NameNodes. Configuring three NameNodes with five JournalNodes tolerates the failure of two nodes instead of one. The cost is additional hardware and more edit log traffic, which business-critical clusters usually justify and smaller clusters may reasonably decline.

## YARN Timeline Service v.2

Hadoop 3 introduced YARN Timeline Service v.2 as a major revision of the service that stores application history and metrics. The original Timeline Service struggled with scalability and reliability on large clusters, which limited how much application history teams could retain and query. Version 2 addresses those limits and improves usability by introducing flows and aggregation, which group related applications and summarize their metrics instead of presenting isolated application records.

The early Hadoop 3 releases presented Timeline Service v.2 as a preview for testing and feedback rather than a finished replacement, so adoption timing depends on the exact 3.x version and distribution in use. The surrounding YARN work also pushed toward long-running services and better resource isolation, reflecting clusters that host services alongside batch jobs.

## Opportunistic Containers and Distributed Scheduling

Hadoop 3 added opportunistic containers, a new execution type that the scheduler can dispatch to a NodeManager even when no resources are free at that moment. Those containers wait in a queue at the NodeManager and start when resources become available, instead of waiting for a later scheduling round from the ResourceManager. Distributed scheduling of this kind reduces the delay between capacity freeing up and work starting, and it improves utilization on busy clusters where short tasks constantly arrive and finish.

The trade-off is predictability. Opportunistic containers can be preempted when guaranteed containers need the resources, so the feature suits short, retryable tasks rather than long or stateful work.

## Intra-DataNode Balancer

A single DataNode manages multiple disks, and normal writes fill those disks evenly. Adding or replacing disks breaks that balance, leaving one disk nearly full while others hold free space, and the original HDFS balancer could not correct it because it balanced data between DataNodes rather than within one. Hadoop 3 added intra-DataNode balancing through the disk balancer command line tool, which plans and executes moves between the disks of one node. Operators who expand storage node by node gain the most, because uneven disks otherwise cap the usable capacity of the whole node at the fullest disk.

## MapReduce and File System Connector Improvements

[MapReduce](/blog/hadoop-mapreduce-framework/) gained a native implementation of the map output collector in Hadoop 3, which the project reported could improve performance by 30 percent or more for shuffle-intensive jobs. Teams should treat that figure as a best case for shuffle-bound workloads and measure their own jobs before promising gains. Hadoop 3 also added file system connectors for Microsoft Azure Data Lake and Aliyun Object Storage System, extending the use of cloud object storage as an alternative Hadoop-compatible file system.

## Shell Script Rewrite and Upgrade Discipline

Hadoop 3 rewrote the shell scripts that start, stop, and administer the daemons, improving documentation and fixing long-standing bugs. Automation that depends on script output formats or exit codes needs testing against the new scripts. The same discipline applies across this release, because Java version, ports, storage policy, and NameNode topology all change at once, so successful upgrades stage the changes and keep a rollback path.

## Related Reading

- [Apache Hive 3 Architecture](/blog/apache-hive-3-architecture/) — The architectural changes in Apache Hive 3 — the move from MapReduce to Apache Tez as the default execution engine, security and ACID transaction…
- [Important Apache Hadoop Interview Questions](/blog/apache-hadoop-interview-questions/) — Important Apache Hadoop interview questions and answers covering HDFS, MapReduce, YARN, execution modes, the distributed cache, rack awareness,…
- [Hadoop Tutorials](/blog/hadoop-tutorials/) — An index of Hadoop tutorials — the basics of Hadoop, HDFS, and MapReduce, plus advanced topics such as YARN, data compression, speculative…
- [Difference between Apache Hadoop/HDFS and HBase](/blog/apache-hadoop-hdfs-hbase/) — How HDFS and Apache HBase differ: HDFS stores very large files for sequential access, while HBase adds random real-time read and write access on…

## Key Takeaways

- Hadoop 3 requires Java 8 as the minimum version, so applications and dependencies need rebuilding and testing before the platform upgrade.
- HDFS erasure coding cuts storage overhead from three times replication to roughly 1.4 to 1.5 times for suitable cold and warm data, at the cost of reconstruction computation and network traffic.
- Default daemon ports moved out of the Linux ephemeral range, while the NameNode RPC port returned to 8020 in Hadoop 3.0.1 after briefly moving to 9820.
- Multiple standby NameNodes, YARN Timeline Service v.2, opportunistic containers, and the intra-DataNode balancer remove availability, history, scheduling, and disk balance limits from Hadoop 2.

## Resources

- Apache Hadoop 3.0.3 Overview — https://hadoop.apache.org/docs/r3.0.3/
- HDFS Erasure Coding — https://hadoop.apache.org/docs/stable/hadoop-project-dist/hadoop-hdfs/HDFSErasureCoding.html
- Apache Hadoop 3.0.1 Changelog — https://hadoop.apache.org/docs/r3.3.4/hadoop-project-dist/hadoop-common/release/3.0.1/CHANGELOG.3.0.1.html
