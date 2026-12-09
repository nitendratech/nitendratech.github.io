---
title: "What are the types of Cluster Manager in Spark?"
description: "The types of cluster managers Apache Spark can run on — standalone mode, Apache Mesos, Hadoop YARN in client and cluster modes, and Kubernetes — and how SparkContext connects to them to acquire executors."
pubDate: 2022-02-15
author: "nitendratech"
updatedDate: 2026-12-08
category: "Data Engineering"
subcategory: "Spark"
draft: false
tags: ["apache-spark", "distributed-systems", "batch-processing"]
image: "/images/featured/cluster-managers-spark.jpg"
imageAlt: "What are the types of Cluster Manager in Spark?"
---

A cluster manager is the external service that allocates compute resources to an Apache Spark application. Spark itself knows how to divide work into tasks and schedule those tasks, but it does not own the machines in a cluster. The cluster manager grants processor cores and memory on worker machines, starts the processes that run the work, and reclaims those resources when the application finishes.

Every Spark application has two kinds of processes. The driver is the main program that runs the user code, builds the execution plan, and coordinates the work. In older Spark programs the driver creates a SparkContext, and in current programs it creates a SparkSession, which wraps the SparkContext. Executors are worker processes that run individual tasks and hold cached data in memory or on disk. When an application starts, the driver connects to the cluster manager, requests executors, and then sends tasks to those executors as they register.

Spark is deliberately agnostic about the cluster manager underneath it. The same application code runs on a laptop for development and on a large shared cluster for production, because the resource negotiation layer sits below the programming model. One consequence deserves emphasis: separate Spark applications cannot share data in memory, because each application has its own driver and executors. Applications exchange data through external storage such as a file system, object storage, or a database.

![Apache Spark Cluster Manager](/images/Apache_Spark_Cluster_Manager.drawio.png)

## Local Mode for Development

Local mode runs the driver and executors as threads inside a single Java virtual machine process on one machine. Developers use it inside an integrated development environment and in unit tests, because it needs no cluster at all. Local mode is a development convenience, not a cluster manager, and its performance says nothing about production behavior at scale. Data volumes, shuffle traffic, and failure modes all differ once work spreads across machines.

## Standalone Mode

Standalone mode is the simple cluster manager bundled with Spark itself. A standalone cluster has a master process that tracks resources and worker processes on each machine that offer cores and memory. The team starts these processes manually or through cluster scripts, then submits applications to the master address.

Standalone mode suits dedicated Spark clusters and smaller installations where no other framework competes for the machines. It is easy to set up and has few moving parts. Its limits appear in shared environments: it offers basic scheduling and resource isolation compared with general-purpose managers, and by default a Spark application can claim all available cores in the cluster unless the configuration limits it. Teams that run many concurrent applications on shared hardware usually need stronger multi-tenancy controls than standalone mode provides.

## Hadoop YARN

[Hadoop YARN](/blog/hadoop-yarn-commands/), short for Yet Another Resource Negotiator, is the resource manager of the Hadoop ecosystem. In organizations that already run Hadoop, YARN lets Spark share the cluster with other workloads under common capacity and queue policies. YARN allocates containers, which are bounded bundles of memory and cores on a node, and Spark runs its executors inside those containers.

YARN supports two deploy modes, and the difference is where the driver runs. In client mode, the driver runs in the process that submitted the application, typically on an edge node or a developer workstation connected to the cluster. An ApplicationMaster process inside the cluster requests executor containers from YARN on the driver's behalf. Client mode suits interactive work such as notebooks and shells, because the user sees driver output directly. Its weakness is that the submitting machine must stay alive and reachable for the whole run.

In cluster mode, the driver runs inside the ApplicationMaster container on a cluster node, and the submitting process exits after handing off the application. Cluster mode suits scheduled production jobs, because the job survives a closed laptop or a dropped network connection, and the driver sits close to the executors. Production pipelines should default to cluster mode for exactly this reason.

## Kubernetes

Kubernetes is a container orchestration platform that automates deployment, scaling, and management of containerized applications. Spark runs natively on Kubernetes by requesting pods, which are the smallest deployable units in Kubernetes and typically hold one container each. The driver runs in its own pod, and Spark asks the Kubernetes application programming interface to create executor pods as the application needs them.

This model fits organizations that standardize infrastructure on containers. The application and its dependencies ship inside a container image, so the runtime environment is identical across development and production. Kubernetes also provides namespace isolation, resource quotas, and scheduling policies that platform teams already operate for other services. The trade-off is operational complexity: image management, pod networking, and shuffle storage need deliberate design, and debugging spans both Spark logs and Kubernetes events.

## Apache Mesos: A Historical Note

Older Spark material lists Apache Mesos as a fourth cluster manager. Mesos is a general-purpose cluster manager that once ran Spark alongside other frameworks, with Mesos masters allocating resources to framework schedulers. That option no longer exists in current Spark. Support for Mesos was removed in Spark 3.0, so new deployments choose among standalone mode, YARN, and Kubernetes. Readers who maintain very old clusters may still encounter Mesos, but no new architecture should plan around it.

## Choosing a Cluster Manager

The right choice follows the platform the organization already operates. A team with an established Hadoop estate and shared queues gets the most from YARN. A team standardizing on containers and cloud-native infrastructure gets the most from Kubernetes. A small dedicated cluster with one workload class runs well on standalone mode with minimal operational overhead.

| Cluster manager | Best fit | Driver location options | Operational profile |
| --- | --- | --- | --- |
| Standalone | Dedicated Spark clusters | Client or cluster mode | Simplest setup, basic multi-tenancy |
| Hadoop YARN | Shared Hadoop clusters | Client or cluster mode | Queue policies, capacity sharing |
| Kubernetes | Container platforms | Driver pod in the cluster | Image-based deploys, namespace isolation |

Beyond the manager itself, three production concerns decide whether applications run reliably. First, resource sizing: executor memory and cores must match the data volume per task, or garbage collection and spilling dominate runtime. Second, dynamic allocation lets Spark add and remove executors as workload changes, which improves cluster utilization for variable jobs. Third, observability: driver and executor logs, the Spark history server, and cluster manager metrics together explain failures that no single view reveals.

## How Submission Works in Practice

A production submission names the cluster manager, the deploy mode, and the resource request in one command. The following example submits an application to YARN in cluster mode with bounded executor resources.

```bash
spark-submit \
  --master yarn \
  --deploy-mode cluster \
  --num-executors 20 \
  --executor-memory 8g \
  --executor-cores 4 \
  --class com.example.DailyLoad \
  daily-load.jar
```

The master setting selects the cluster manager, and the deploy mode selects where the driver runs. On Kubernetes, the master address points at the Kubernetes application programming interface and the submission adds a container image. On standalone mode, the master address points at the Spark master. The application code stays unchanged across all three, which is the core design promise of the cluster manager abstraction.

## Related Reading

- [Top and Essential Apache Spark Interview Questions](/blog/apache-spark-interview-questions/) — Essential Apache Spark interview questions and answers — what Spark is, RDDs, transformations and actions, Spark Core and Spark SQL, cluster…
- [Spark Tutorials](/blog/spark-tutorials/) — An index of Apache Spark tutorials — basic concepts like Spark Streaming, Spark SQL, and cluster managers, plus advanced topics like RDDs, caching…
- [What are Hadoop Execution Modes?](/blog/hadoop-execution-modes/) — The three Hadoop execution modes — standalone (local), pseudo-distributed single-node, and fully distributed multi-node — and how each one runs…
- [What are Apache Pig execution Modes?](/blog/apache-pig-execution-modes/) — The Apache Pig execution modes explained — local, Tez local, Spark local, MapReduce, Tez, and Spark modes, the command to run each one, and the…
- [What is Parallelism in Apache Spark?](/blog/parallelism-apache-spark/) — What parallelism means in Apache Spark — splitting data into partitions processed concurrently across cluster nodes via RDDs — and its advantages:…

## Key Takeaways

- The cluster manager allocates cores and memory, while the Spark driver coordinates tasks on the executors it receives.
- Local mode serves development and testing only; production runs on a real cluster manager.
- Standalone mode is the bundled, simple option for dedicated Spark clusters.
- YARN shares Hadoop clusters through queues, with client mode for interactive work and cluster mode for production jobs.
- Kubernetes runs the driver and executors as pods and fits container-standardized platforms.
- Mesos support was removed in Spark 3.0, so current guidance covers standalone, YARN, and Kubernetes.

## Resources

- Apache Spark Cluster Mode Overview — https://spark.apache.org/docs/latest/cluster-overview.html
- Apache Spark on YARN — https://spark.apache.org/docs/latest/running-on-yarn.html
- Apache Spark on Kubernetes — https://spark.apache.org/docs/latest/running-on-kubernetes.html
- Apache Spark Standalone Mode — https://spark.apache.org/docs/latest/spark-standalone.html
