---
title: "Accessing Hive in HDP3 using Apache Spark"
description: "How to access Hive tables in HDP 3 from Apache Spark using the Hive Warehouse Connector (HWC), with Scala and PySpark shell launch examples."
pubDate: 2019-07-15
author: "nitendratech"
updatedDate: 2026-12-08
category: "Data Engineering"
subcategory: "Spark"
draft: false
tags: ["apache-spark", "apache-hive", "distributed-systems", "batch-processing"]
image: "/images/featured/hive-hdp3-apache-spark.jpg"
imageAlt: "Accessing Hive in HDP3 using Apache Spark"
---

This post describes a legacy platform pattern. Hortonworks Data Platform, known as HDP, was the Hortonworks Hadoop distribution, and HDP 3 changed how [Apache Spark](/blog/apache-spark/) accessed [Hive](/blog/hive-query-language/) tables compared with HDP 2.6. HDP is now discontinued and past end of support under Cloudera, which acquired Hortonworks, so the material here is historical context for engineers maintaining or migrating an old cluster. It is not a recommendation for a new platform build.

The change that caused the most confusion was catalog separation. In HDP 3, Spark and Hive maintained independent catalogs, even when they ran on the same cluster. A table created through Spark SQL belonged to the Spark catalog, while a table created through Hive belonged to the Hive catalog, which was backed by the Hive metastore and governed through Hive's transactional warehouse. A database created in one catalog therefore did not automatically make its tables visible in the other. Engineers who upgraded from HDP 2.6 and opened a Spark shell expecting to query existing Hive tables directly found that the familiar path no longer worked in the same way.

## Why the Hive Warehouse Connector Existed

HDP 3 introduced the Hive Warehouse Connector, or HWC, to bridge those catalogs. The connector was a Spark library that was launched with the Spark application and communicated with HiveServer2, which gave Spark access to Hive tables through Hive's own execution and security path. Through the connector, a Spark application could read Hive tables into DataFrames, write DataFrames back to Hive, and move data between the Spark and Hive catalogs in a controlled way.

The separation had a defensible purpose. Hive in HDP 3 was positioned as a transactional data warehouse with ACID tables, fine-grained authorization, and workload management, while Spark was a general compute engine with its own catalog and execution model. Routing Spark access through HiveServer2 kept Hive's governance and transactional semantics in force instead of letting Spark read and write warehouse files directly around them. The trade-off was operational complexity: an extra connector jar, extra configuration, a network dependency on HiveServer2, and a second API for engineers to learn alongside standard Spark SQL.

## Operations Supported by the Hive Warehouse Connector

Through the HWC API, a Spark application could work with tables in the Hive catalog while standard Spark SQL continued to address tables in the Spark catalog. The supported operations included the following.

- Describing a Hive table and listing tables in a Hive database.
- Creating a table for ORC-formatted data in the Hive warehouse.
- Selecting Hive data and retrieving it as a Spark DataFrame.
- Writing a DataFrame to Hive in batch mode.
- Executing a Hive update statement against a transactional table.
- Reading Hive data, transforming it in Spark, and writing the result to a new Hive table.
- Writing a DataFrame or a Spark stream to Hive using Hive streaming ingestion.

![Hive HWC](/images/hive-hwc.png)

The connector supported the Spark shell, PySpark, and applications submitted with spark-submit. The Spark Thrift Server was not a supported entry point for this API, which mattered for teams that expected JDBC or ODBC clients to reach Hive tables through Spark. Those clients were expected to connect to HiveServer2 directly instead.

## Launching the Spark Shell with HWC for Scala

The Scala workflow had three steps. First, the engineer located the hive-warehouse-connector assembly jar in the HDP installation directory for the connector. Second, the jar was added to the application submission, together with configuration that told the connector how to reach HiveServer2, including service discovery through ZooKeeper. Third, the engineer created a Hive warehouse session from the existing Spark session and used that session object for Hive catalog operations.

```bash
/usr/hdp/current/spark2-client/bin/spark-shell \
  --conf spark.sql.hive.hiveserver2.jdbc.url="jdbc:hive2://sandbox-hdp.hortonworks.com:2181/;serviceDiscoveryMode=zooKeeper;zooKeeperNamespace=hiveserver2" \
  --conf spark.hadoop.hive.zookeeper.quorum="sandbox-hdp.hortonworks.com:2181" \
  --jars /usr/hdp/current/hive_warehouse_connector/hive-warehouse-connector-assembly-1.0.0.3.0.1.0-187.jar
```

The sandbox host name in that command was a placeholder for the actual cluster host. In a secured production cluster, Kerberos authentication, authorization policies, and queue configuration also had to line up before the session would work, and failures in any of those layers presented as connector errors rather than as clear permission messages. That layering was a recurring source of debugging time on HDP clusters.

```scala
import com.hortonworks.hwc.HiveWarehouseSession
import com.hortonworks.hwc.HiveWarehouseSession._

val hive = HiveWarehouseSession.session(spark).build()
hive.setDatabase("foodmart")
hive.showTables()
```

## Launching PySpark with HWC

The PySpark workflow followed the same pattern, with one additional artifact. Alongside the connector assembly jar, the Python package for the connector had to be supplied so that the Python API could call into the same session implementation.

```bash
pyspark \
  --jars /usr/hdp/current/hive_warehouse_connector/hive-warehouse-connector-assembly-1.0.0.3.0.1.0-187.jar \
  --py-files /usr/hdp/current/hive_warehouse_connector/pyspark_hwc-1.0.0.3.0.1.0-187.zip
```

```python
from pyspark_llap import HiveWarehouseSession

hive = HiveWarehouseSession.session(spark).build()
hive.setDatabase("foodmart")
hive.showTables()
```

Version alignment was critical in both shells. The connector jar, the Python package, the Spark version, and the Hive version all came from the same HDP release, and mixing artifacts from different releases produced class-loading and protocol errors that were difficult to diagnose. The exact jar names in the examples above belong to one specific HDP 3.0-era build and should be treated as illustrations of the pattern, not as paths to copy onto another cluster.

## Common Pitfalls on HDP 3

Several failure modes appeared repeatedly in HDP 3 environments. The first was querying the wrong catalog: a table existed in Hive, but a plain Spark SQL statement looked in the Spark catalog and reported that the table was not found. The second was assuming that file-level access was equivalent to warehouse access, when direct reads of transactional table files could bypass Hive's transaction and authorization rules and return inconsistent results. The third was performance surprise, because routing data through HiveServer2 and the connector added overhead compared with Spark reading open table formats directly from storage, particularly for large scans.

The connector was also an early-phase component when HDP 3 shipped, and its API and feature coverage evolved across releases. Teams that built production pipelines on it had to pin versions, test upgrades carefully, and accept that some Hive features were reachable only through Hive itself rather than through Spark.

## Migration Notes for Modern Platforms

For a team still running HDP today, the priority is migration planning rather than deeper investment in the connector. HDP releases are past end of support, which means security patches and vendor fixes are no longer available for the platform. Cloudera's successor platform line replaced both HDP and CDH, and many organizations have instead moved Spark workloads to cloud lakehouse platforms built on object storage and open table formats such as Delta Lake, Apache Iceberg, or Apache Hudi.

A practical migration inventories every dependency on the old pattern before moving data. That inventory covers Hive ACID tables that need conversion, Spark jobs that use the HWC API, authorization policies that must be recreated in the target platform, and downstream consumers that connect through HiveServer2. Table format conversion deserves special attention, because transactional Hive tables do not translate mechanically into lakehouse tables, and partition layout, compaction history, and update semantics all need explicit decisions. Rewriting the small number of connector-specific code paths is usually the easy part; the harder work is proving that migrated tables produce the same results under the new engine and governance model.

---


## Related Reading

- [Introduction to Apache Hive](/blog/apache-hive/) — An introduction to Apache Hive, the data warehouse framework on top of Hadoop — its architecture, components, data units, managed and external…
- [Hive Tutorials](/blog/hive-tutorials/) — An index of Apache Hive tutorials — basic concepts like Hive Query Language, tables, and partitions, plus advanced topics like vectorization, Hive…
- [Installing Apache Spark on Linux](/blog/installing-apache-spark-linux/) — Step-by-step guide to installing Apache Spark 2.1.1 as a standalone cluster on Linux (Ubuntu) — SSH, Java, Scala, SBT, and Maven prerequisites,…
- [Installing Apache Spark on Linux](/blog/installing-apache-spark-on-linux/) — Step-by-step guide to installing Apache Spark 2.1.1 as a standalone cluster on Linux (Ubuntu) — SSH, Java, Scala, SBT, and Maven prerequisites,…

## Key Takeaways

- HDP 3 separated the Spark and Hive catalogs, so Spark SQL alone could not see Hive warehouse tables.
- The Hive Warehouse Connector bridged the catalogs by routing Spark access through HiveServer2, preserving Hive governance at the cost of extra complexity.
- The connector worked from the Spark shell, PySpark, and spark-submit, but not through the Spark Thrift Server.
- HDP is discontinued and past end of support, so this pattern is legacy context for maintenance and migration, not a current recommendation.
- Migration planning should inventory ACID tables, connector-specific code, authorization policies, and HiveServer2 consumers before moving data.

## Resources

- Apache Spark documentation, Hive Tables — https://downloads.apache.org/spark/docs/3.0.3/sql-data-sources-hive-tables.html
- Cloudera documentation, Removing Hive on Spark Configurations — https://docs.cloudera.com/cdp-private-cloud-upgrade/latest/migrate-hive-workloads/topics/cdp-data-migration-hive-on-spark.html
