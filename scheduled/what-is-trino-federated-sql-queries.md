---
title: "What is Trino? Federated SQL Queries Across Your Data Lake"
description: "Learn what Trino is, how its coordinator, workers, and connectors run federated SQL across lakes and databases, and when it beats copying data."
pubDate: 2027-04-19
author: "nitendratech"
category: "Data Engineering"
subcategory: "Trino"
draft: false
tags: ["sql", "data-engineering", "data-lake", "databases", "distributed-systems"]
image: "/images/featured/what-is-trino-federated-sql-queries.jpg"
imageAlt: "What is Trino? Federated SQL Queries Across Your Data Lake"
---

Most enterprise data does not live in one system. Transaction history sits in a data lake, reference data sits in a relational database, and recent events sit in a streaming platform. Copying all of it into one place before anyone can ask a question creates pipelines, delays, and another copy to govern.

Trino addresses that problem from the query side. It gives analysts and applications one SQL interface over data that remains in its original systems. This article explains how Trino works, how federated queries join data across sources, and where it fits beside Apache Spark and a data warehouse.

## What Is Trino?

Trino is an open-source, distributed SQL query engine designed for interactive analytics over large datasets. It separates compute from storage, which means the Trino cluster processes queries while the underlying data stays in object storage, a database, or another connected system.

Trino began as Presto, which was developed at Facebook for interactive queries over its Hadoop data warehouse. In January 2019, the original creators forked the project as PrestoSQL. In December 2020, PrestoSQL was renamed Trino. That lineage matters because older documentation, connector names, and operational knowledge often still refer to Presto.

The defining feature is federation. A single ANSI SQL statement can read tables from several systems, join them inside the Trino cluster, and return one result set. Trino does not require the data to be loaded into a Trino-managed storage layer first.

That design makes Trino a query layer, not a complete data platform. Ingestion, table management, data quality, and long-term storage still belong to the systems underneath it.

In my own work deploying Trino and Starburst at a large bank during a Hadoop-to-Kubernetes and AWS migration, the practical value was continuity. Teams could keep querying data as storage and compute moved, using standard SQL instead of rewriting every workload at once. The hard work was catalog design, access control, workload isolation, and lake layout.

## Architecture: Coordinator, Workers, Connectors, and Catalogs

A Trino cluster has two server roles. The coordinator receives SQL from clients, parses and analyzes the statement, builds a distributed query plan, and schedules work. Workers execute that work, read data through connectors, exchange intermediate results, and return output toward the coordinator.

Clients connect to the coordinator through the command-line interface, JDBC, or a business intelligence tool. In production, the coordinator normally runs separately from workers so planning and client traffic do not compete with heavy processing.

Trino breaks a query into stages and tasks that run in parallel across workers. A connector divides a table scan into splits, which are units of work that workers process concurrently. This massively parallel processing model lets Trino scan large lake tables quickly when data layout and cluster sizing are sound.

A connector adapts Trino to a specific data source. Connectors exist for lakehouse and Hive-style tables, relational databases such as MySQL and PostgreSQL, Kafka, and many other systems. Each connector exposes metadata, generates splits, reads data, and may support writes or predicate pushdown depending on the source.

A catalog is a named configuration of a connector. If a catalog file defines a PostgreSQL connection named `postgres`, queries reference its tables as `postgres.schema.table`. A second catalog named `lake` might use the Iceberg connector against object storage. The three-part name tells Trino exactly which system owns each table.

The connector is the driver, while the catalog is one configured instance of that driver. One cluster can expose several catalogs using the same connector type but pointing to different databases or security boundaries.

## Federated Queries Across Data Sources

Federation is useful when the data for one answer is split across systems. A common pattern joins historical facts in the lake with current reference data in an operational database. Another checks recent Kafka events against a curated lake table without waiting for the next batch load.

Consider a lake catalog that stores orders as an Iceberg table on object storage. A PostgreSQL catalog stores current customer attributes. The following query joins the two catalogs in one statement and aggregates revenue by customer segment.

```sql
SELECT
    c.segment,
    count(*) AS order_count,
    sum(o.order_amount) AS total_revenue
FROM lake.sales.orders AS o
JOIN postgres.public.customers AS c
    ON o.customer_id = c.customer_id
WHERE o.order_date >= DATE '2027-01-01'
GROUP BY c.segment
ORDER BY total_revenue DESC;
```

Trino reads the qualifying order data through the lake connector and the customer data through the PostgreSQL connector. Workers perform the join and aggregation in the cluster. Neither source has to copy its table into the other system first.

The same model applies to Hive, Delta Lake, and Iceberg tables on object storage. The table format and its metadata determine which files belong to a table and how efficiently Trino can prune the scan. Trino supplies SQL execution, while the format supplies table semantics over files.

A Kafka catalog exposes topics as tables for SQL reads, which is useful for inspecting recent events or joining them with reference data. It does not turn Trino into a stream processing engine, because Trino queries available data rather than maintaining continuous streaming state.

Federation also has a cost. Every query places read load on each source, and a poorly filtered join against production MySQL or PostgreSQL can affect the application that database serves. Source-system capacity is part of query design, not an afterthought.

## Trino vs. Spark vs. a Data Warehouse

Trino and Apache Spark both process data in a distributed cluster, but they optimize for different work. Trino is built for interactive SQL analytics, where users and dashboards expect answers quickly. Spark is a general compute engine for batch ETL, transformation, streaming, machine learning, and custom code.

Spark is usually better when a pipeline must transform, cleanse, enrich, and write large datasets on a schedule. Trino is usually better when data is already queryable and the task is exploration, reporting, or ad hoc SQL analysis.

A data warehouse manages storage and compute together. That integration can provide predictable performance and mature governance for curated data. The trade-off is that data generally must be loaded and modeled there first, even though modern warehouses increasingly offer external-table and federation features.

| Dimension | Trino | Spark | Warehouse |
| --- | --- | --- | --- |
| Primary use | Interactive SQL | ETL and compute | Curated analytics |
| Storage | External systems | External systems | Managed by platform |
| Data movement | Query in place | Read and write | Load and model |
| Programming | SQL | SQL and code | SQL |
| Best fit | Federated analysis | Pipelines and ML | Governed reporting |

These tools often coexist. Spark builds lake tables, Trino serves interactive queries over them and other sources, and a warehouse serves curated datasets with strict service levels.

## Performance Considerations

Trino performance starts with reading less data. Predicate pushdown lets a connector apply filters close to the source, so workers receive fewer rows. Support varies by connector and expression type, so teams should verify it rather than assume every filter is pushed down.

Partition pruning is equally important for lake tables. When a query filters on the partition column, such as a date, Trino can skip files outside the requested range. Partition design should follow real query patterns rather than copying the ingestion layout by habit.

File format and size shape scan efficiency. Columnar formats such as Parquet and ORC let Trino read only needed columns and use file statistics to skip data. Many small files create the opposite effect, because the cluster spends time opening files and scheduling splits.

Memory is the next constraint. Joins, aggregations, and sorts keep state in memory, and a query that exceeds its limits can fail. Trino can spill selected operations to disk when configured, helping large queries complete at the cost of speed. Spilling is a safety valve, not a substitute for selective filters and adequate worker memory.

Workload management completes the picture. Dashboards, ad hoc exploration, and heavy SQL should not compete without limits. Resource groups, queues, and separate clusters protect predictable latency.

## Deployment Options

Teams can run open-source Trino on virtual machines or containers and manage upgrades, scaling, and configuration themselves. Kubernetes is a common target because the coordinator and workers map cleanly to separate workloads, and the Trino community provides a Helm chart. Catalogs, secrets, and sizing still require careful platform engineering.

Starburst Enterprise is the commercial distribution of Trino. It adds enterprise security features, additional connectors, and vendor support. That suits organizations that want federation with a supported product and stronger built-in governance.

The choice should follow operating capacity, not only feature lists. A team that cannot run a distributed SQL cluster reliably may get more value from a commercial distribution. A platform team with Kubernetes expertise can run open-source Trino and keep direct control over cost and configuration.

## Production Pitfalls

The first pitfall is expecting Trino to fix data layout. Trino has no storage layer of its own, so it inherits the quality of the underlying tables. Unpartitioned tables, tiny files, weak statistics, and inconsistent schemas remain visible as slow or failing queries.

The second pitfall is treating federation as free. Repeated dashboard queries against an operational database can overload it. Frequently joined reference data often belongs in a replicated analytical copy, with federation reserved for freshness-critical or lower-volume access.

The third pitfall is weak governance. A catalog grants a path to a data source, so authentication, authorization, and auditing must be designed before broad access opens. Source credentials should be managed as platform secrets, not shared informally.

The final pitfall is mixing every workload on one cluster. One large query can consume memory and capacity needed by interactive users. Separate clusters or strict resource controls prevent that.

## Related Reading

- [Learn SQL](/blog/learn-sql/) — The query language Trino federates.
- [What Is Lakehouse Architecture?](/blog/what-is-lakehouse-architecture/) — The lake tables Trino commonly queries.
- [Columnar Data Storage](/blog/columnar-data-storage/) — Why lake file layout decides scan cost.
- [Apache Spark SQL](/blog/apache-spark-sql/) — The main alternative engine for lake queries.
- [Data Warehouse Interview Questions](/blog/data-warehouse-interview/) — Warehouse concepts behind federated querying.
- [CAP Theorem](/blog/cap-theorem/) — Consistency trade-offs across distributed sources.

## Key Takeaways

- Trino is a distributed SQL query engine that separates compute from storage and queries data where it lives.
- The coordinator plans queries, workers execute them in parallel, connectors adapt Trino to each source, and catalogs name those configured connections.
- Federated queries can join lake tables, relational databases, and Kafka topics in one SQL statement without copying data first.
- Spark fits ETL, transformation, streaming, and machine learning, while Trino fits interactive analytics and a warehouse fits curated, governed reporting.
- Performance depends on predicate pushdown, partition pruning, columnar file layout, memory management, and workload isolation.
- Production success requires sound data layout, source-system protection, consistent governance, and a deployment model the team can operate.

## Resources

- Trino Documentation — https://trino.io/docs/current/
- Trino Connectors — https://trino.io/docs/current/connector.html
- Trino Concepts — https://trino.io/docs/current/overview/concepts.html
