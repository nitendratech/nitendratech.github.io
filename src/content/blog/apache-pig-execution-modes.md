---
title: "What are Apache Pig execution Modes?"
description: "The Apache Pig execution modes explained — local, Tez local, Spark local, MapReduce, Tez, and Spark modes, the command to run each one, and the three ways to run Pig commands: interactive, batch, and embedded."
pubDate: 2020-05-06
author: "nitendratech"
updatedDate: 2026-12-08
category: "Data Engineering"
subcategory: "Apache Pig"
tags: ["batch-processing", "data-engineering", "big-data"]
image: "/images/featured/apache-pig-execution-modes.jpg"
imageAlt: "What are Apache Pig execution Modes?"
---

Apache Pig was a platform for analyzing large datasets on Hadoop, the distributed storage and processing framework built around the Hadoop Distributed File System, or HDFS. Developers wrote data flows in Pig Latin, a scripting language that expresses operations such as loading, filtering, grouping, and joining data. The Pig compiler translated each script into jobs for an execution engine, and the execution mode selected which engine ran those jobs and where they ran.

Pig belongs to an earlier generation of big data tooling. The Apache Pig project has been retired to the Apache Attic, which is where the Apache Software Foundation places projects that are no longer actively developed. Teams should therefore treat Pig as legacy technology. Understanding its execution modes still matters when maintaining or migrating older pipelines, but new development belongs on modern engines such as Apache [Spark](/blog/cluster-managers-spark/) with Spark SQL or PySpark, or on distributed SQL engines such as Trino. This post explains the modes accurately so that legacy scripts can be read, run for verification, and migrated with confidence.

## The Six Execution Modes at a Glance

Pig supported six execution modes, sometimes called executors. Three modes ran on a single machine for development and testing, and three modes ran distributed jobs on a cluster. Some modes were experimental, which meant the Pig project did not guarantee complete or stable behavior for every script.

| Execution mode | Where it runs | Engine | Typical use |
| --- | --- | --- | --- |
| Local | Single machine | Local runtime | Syntax checks and small test data |
| Tez local | Single machine | Apache Tez | Experimental local testing of Tez execution |
| Spark local | Single machine | Apache Spark | Experimental local testing of Spark execution |
| MapReduce | Hadoop cluster | MapReduce | Original distributed execution |
| Tez | Hadoop cluster | Apache Tez | Distributed execution on a directed acyclic graph engine |
| Spark | Cluster | Apache Spark | Distributed execution on Spark |

A directed acyclic graph, or DAG, is a set of processing steps connected by dependencies with no cycles. MapReduce forced every job into map and reduce phases, so a multi-step Pig script became a sequence of separate MapReduce jobs with intermediate data written to HDFS between them. Tez and Spark execute a DAG of steps within one application, which avoids much of that intermediate disk traffic. That architectural difference explains why the later Pig modes targeted Tez and Spark even though Pig itself was already aging.

## Local Mode

Local mode runs Pig entirely on one machine, reading and writing the local file system instead of HDFS. No [Hadoop](/blog/speculative-execution-hadoop/) cluster is required. Developers used local mode to debug scripts against a small sample of data, verify syntax, and check output shape before submitting a job to a shared cluster where queue time and resource costs were real.

```bash
pig -x local
```

The trade-off is fidelity. Local mode cannot reveal problems that appear only at scale, such as data skew, memory pressure in a reducer, or a join strategy that performs poorly on full data volumes. A script that passes locally has proven correctness on the sample, not performance or robustness in production. Migration work can still use local mode, where a legacy environment exists, to generate expected output from sample data and compare it against a rewritten Spark or Trino implementation.

## Tez Local and Spark Local Modes

Tez local mode runs Pig on a single machine with Apache Tez as the runtime engine. Spark local mode does the same with Apache Spark as the runtime. Both modes let developers exercise the newer execution paths without a cluster, which helped teams evaluate whether a script behaved correctly on the engine they planned to use in production.

```bash
pig -x tez_local
pig -x spark_local
```

Both modes carried experimental status. Some queries could fail or behave unexpectedly, particularly on larger local datasets. Engineers reading legacy runbooks should note that distinction. A failure in an experimental local mode does not prove the script is wrong, and a success does not prove the distributed mode will succeed. The modes served development convenience, not production execution.

## MapReduce Mode

MapReduce mode was the original and default distributed mode. Running Pig with no execution flag selected MapReduce, and the explicit flag selected it directly. This mode required a Hadoop cluster with HDFS, because input, intermediate, and output data lived in the distributed file system.

```bash
pig
pig -x mapreduce
```

MapReduce execution was dependable but slow for iterative, multi-step flows. Each stage wrote intermediate results to disk, and job startup overhead repeated for every stage. Those costs motivated the industry move toward DAG engines. A legacy pipeline still running Pig on MapReduce carries both performance and support risk, since the surrounding Hadoop ecosystem has also moved on, and it should rank high in any modernization backlog.

## Tez Mode

Tez mode runs Pig scripts as Apache Tez applications on a Hadoop cluster, with data stored in HDFS. Tez generalizes MapReduce by allowing a DAG of processing vertices connected by edges, so Pig can execute a multi-step flow as one application and pass intermediate data more efficiently. For teams that stayed on Hadoop-era infrastructure, Tez mode was the performance upgrade path that kept existing Pig Latin scripts intact.

```bash
pig -x tez
```

Unlike the modes that support an interactive shell against the cluster, Tez mode was used for batch execution of scripts. That constraint shaped how teams worked. Developers tested interactively in local mode or MapReduce mode, then submitted production scripts in Tez mode, accepting that the production engine differed from the development engine.

## Spark Mode

Spark mode runs Pig scripts on Apache Spark. It required access to a Spark deployment, typically managed by YARN, which is the Hadoop cluster resource manager, together with HDFS for storage. The YARN auxiliary service for Spark shuffle handling also needed to be enabled. In return, Pig scripts gained Spark's in-memory processing model without an immediate rewrite.

```bash
pig -x spark
```

Spark mode was a bridge, not a destination. Running a retired scripting layer on a modern engine preserves the maintenance burden of Pig Latin while adding a translation layer that complicates debugging and performance tuning. The durable migration target is native Spark SQL or PySpark, where the team controls the execution plan directly and can use current libraries, testing tools, and table formats.

## Three Ways to Run Pig Commands

Independent of the execution mode, developers ran Pig Latin in three ways. The interactive Grunt shell accepted statements one at a time and displayed results with the dump operator, which suited exploration and debugging. Batch mode executed a script file with the pig extension from start to finish, which suited scheduled production pipelines. Embedded mode invoked Pig from a host program, typically Java, so an application could construct and run Pig Latin statements programmatically.

```bash
# Interactive shell
pig -x local

# Batch script
pig -x tez nightly_rollup.pig
```

## Migrating Away From Pig

A sound migration starts with an inventory of scripts, their schedules, inputs, outputs, and downstream consumers. Teams should capture expected output on representative data, rewrite each flow in Spark SQL, PySpark, or Trino SQL, and compare results row by row, including null handling, grouping behavior, and join semantics, where Pig Latin and SQL can differ in subtle ways. User-defined functions written for Pig need individual review, because they often hide business rules that no schema documents.

## Related Reading

- [What are Hadoop Execution Modes?](/blog/hadoop-execution-modes/) — The three Hadoop execution modes — standalone (local), pseudo-distributed single-node, and fully distributed multi-node — and how each one runs…
- [What is Apache Pig? Architecture and Components](/blog/apache-pig/) — Apache Pig explained as legacy Hadoop technology — Pig Latin, its architecture and execution phases, why it declined, its current dormant status,…
- [Big Data Tutorial](/blog/big-data-tutorial/) — An index of Big Data tutorials — Big Data basics, advanced topics, Big Data uses, Apache Pig, Apache HBase, and Big Data technologies — with links…
- [Apache Hive 3 Architecture](/blog/apache-hive-3-architecture/) — The architectural changes in Apache Hive 3 — the move from MapReduce to Apache Tez as the default execution engine, security and ACID transaction…

## Key Takeaways

- Apache Pig is retired legacy technology, useful to understand for maintenance and migration, not for new development.
- Local, Tez local, and Spark local modes ran on one machine for development, with the latter two marked experimental.
- MapReduce, Tez, and Spark modes ran distributed jobs, with Tez and Spark using DAG execution instead of repeated MapReduce stages.
- Interactive shell, batch script, and embedded program were invocation styles, separate from the execution mode choice.
- Modern replacements are Spark SQL, PySpark, and Trino, and migration should verify output equivalence before cutover.

## Resources

- Apache Pig Documentation — https://pig.apache.org/docs/latest/
- Apache Pig in the Apache Attic — https://attic.apache.org/projects/pig.html
- Apache Spark SQL Documentation — https://spark.apache.org/docs/latest/sql-programming-guide.html
- Trino Documentation — https://trino.io/docs/current/
