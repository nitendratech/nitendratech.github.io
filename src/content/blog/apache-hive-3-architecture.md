---
title: "Apache Hive 3 Architecture"
description: "The architectural changes in Apache Hive 3 — the move from MapReduce to Apache Tez as the default execution engine, security and ACID transaction improvements, the Beeline-only client, metastore and Spark catalog changes, query caching, materialized views, and the interfaces deprecated in Hive 3."
pubDate: 2019-05-21
author: "nitendratech"
updatedDate: 2026-12-08
category: "Data Engineering"
subcategory: "Hive"
draft: false
tags: ["apache-hive", "batch-processing", "data-engineering"]
image: "/images/featured/apache-hive-3-architecture.jpg"
imageAlt: "Apache Hive 3 Architecture"
---

Apache Hive 3 changed how enterprise data warehouse workloads run on Hadoop. It tightened the client model, matured transactional tables, and removed older interfaces.

## Execution Engine Changes

In earlier Hive releases, [MapReduce](/blog/hadoop-mapreduce-framework/) was one of the available execution engines. In Hive 3, Apache Tez is the default execution engine, and MapReduce is no longer supported as a Hive execution engine.

Tez models a query as a directed acyclic graph (DAG) of tasks rather than as a chain of separate MapReduce jobs. Intermediate data can move between tasks through efficient data-transfer primitives instead of being materialized to disk at every stage boundary. Complex [SQL (Structured Query Language)](/blog/learn-sql/) queries with multiple joins, aggregations, and unions benefit most, because one Tez DAG can represent work that previously required several sequential jobs.

A Hive query executes through the following steps.

1. Hive parses and compiles the query written in [HQL (Hive Query Language)](/blog/hive-query-language/), resolving table and column references against the metastore.
2. The optimizer produces a physical plan, and Apache Tez executes that plan as a DAG.
3. [YARN](/blog/hadoop-yarn-commands/) (Yet Another Resource Negotiator) allocates containers across the Hadoop cluster and applies queue placement and authorization rules for the job.
4. Hive reads and writes data in [HDFS](/blog/hadoop-hdfs/) or another supported storage system, depending on whether the table is managed or external.
5. Hive returns the results over the [JDBC (Java Database Connectivity)](/blog/learn-jdbc/) connection once execution completes.

## Security Design Changes

Hive 3 tightened control over file system access and compute resources, replacing the more flexible boundaries of the earlier architecture. Workloads run in shared files and YARN containers under stricter governance, and Apache Ranger commonly provides the authorization layer for fine-grained access policies.

This design responds to enterprise requirements for concurrency, ACID support for GDPR (General Data Protection Regulation) compliance, and render security. Because every query passes through HiveServer2, authentication, authorization, and audit logging apply consistently regardless of which BI tool submitted it.

HiveServer2 also enforces whitelist and blacklist settings for session-level configuration changes made through SET commands. Blacklisted properties, such as memory settings that could destabilize the server, cannot be changed by end users. Administrators can run multiple HiveServer2 instances with different profiles for interactive and batch workloads.

## Transaction Processing and ACID v2

Hive 3 ships a mature version of [ACID (Atomicity, Consistency, Isolation, and Durability)](/blog/acid-property-database/) transaction processing, often called ACID v2. Transactional tables support INSERT, UPDATE, DELETE, and MERGE operations at row level, which makes it practical to correct or remove individual records.

That capability supports compliance with the GDPR right to be forgotten. Instead of rewriting an entire partition to remove one person's records, a team can issue a targeted DELETE against a transactional table and let Hive manage the underlying files.

ACID v2 also removed the requirement to bucket transactional tables. Earlier ACID tables required bucketing, which forced schema decisions that many teams found awkward for evolving data. Hive 3 handles the file layout internally, and background compaction merges the delta files created by updates and deletes into base files. Compaction is not optional housekeeping. If compaction falls behind, read performance degrades as queries scan more delta files, so monitoring the compactor is part of running transactional Hive in production.

## LLAP for Interactive Queries

LLAP (Live Long and Process) is Hive's long-lived execution daemon layer for interactive SQL. Instead of starting fresh containers for every query, LLAP keeps executor daemons running with cached data and metadata in memory. Queries routed to LLAP avoid container startup latency and can reuse cached columnar data across executions.

LLAP suits BI dashboards and ad hoc analysis, but its daemons reserve memory and CPU whether or not queries are running. Many organizations therefore run LLAP for interactive queues and plain Tez for large batch ETL.

## Hive Client Changes

Hive 3 supports only the thin client Beeline for running Hive queries and administrative commands from the command line. The old thick Hive CLI, which embedded much of Hive inside the client process, was removed.

Beeline connects over JDBC to HiveServer2, and the server handles parsing, compilation, and execution. Beeline supports most Hive CLI command-line options, with one notable exception: it does not support changing Hive Metastore configuration from the client. Configuration belongs in hive-site.xml on the server side. Existing scripts that invoke the `hive` command generally continue to work because the command routes to Beeline, for example `hive -e "set"`.

The thin client model has several advantages.

- Teams maintain only a JDBC client instead of distributing the entire Hive codebase to every user machine.
- Startup is faster because the client does not load the full Hive stack.
- Session state, internal data structures, and credentials reside on the server rather than on the client, which keeps sensitive material off user workstations.
- Fewer client-side daemons simplify monitoring and debugging, because query execution is visible in one place.

## Hive Metastore Changes

HiveServer2 in Hive 3 uses a remote metastore rather than an embedded one. The metastore runs as its own service, and clients and servers connect to it through its Thrift API. Properties can no longer be set for the metastore through command-line key-value pairs; administrators configure them in hive-site.xml.

The Hive catalog itself resides in a relational database behind the metastore service. Separating the metastore into a remote service lets multiple HiveServer2 instances, and other engines, share one catalog with consistent locking and transaction coordination. In cloud deployments, the metastore database can run on managed relational database resources, which simplifies backup and high availability compared with an embedded database on a single node.

## Spark Catalog Changes

Apache Spark and Hive maintain independent catalogs. A table created through Spark resides in the Spark catalog, and a table created through Hive resides in the Hive catalog, even when both engines run on the same platform. The tables are interoperable at the data level, but catalog ownership differs, and teams must be deliberate about which engine creates and manages each table.

Spark cannot directly access Hive ACID transactional tables through the standard metastore integration. Accessing those tables from Spark requires the Hive Warehouse Connector, which routes reads and writes through Hive's transactional machinery. Plain external tables with standard file formats remain readable from Spark through the shared metastore. Planning which tables need ACID semantics therefore also determines which engines can process them and through which connector.

## Query Result Caching and Materialized Views

Hive 3 can cache the results of identical or similar queries and reuse them when the underlying data has not changed. When hundreds or thousands of BI users and web services issue repetitive queries against the same tables, result caching reduces cluster load substantially and returns answers without re-executing the full plan.

Materialized views complement result caching for predictable, repeated aggregations. A materialized view stores a precomputed query result, and Hive can rewrite incoming queries to read from it instead of scanning base tables. The trade-off is storage and refresh cost, so views pay off only when the same aggregation runs frequently against large tables.

## Deprecated, Unavailable, or Unsupported Interfaces

Hive 3 removed or deprecated several interfaces that older deployments may still use.

- Hive CLI, replaced by Beeline
- WebHCat
- HCatalog CLI
- SQL Standard Based Authorization, superseded by Ranger-based authorization
- MapReduce execution engine, replaced by Tez

## Key Takeaways

- Apache Tez is the default and only supported execution engine in Hive 3; MapReduce support was removed.
- ACID v2 enables row-level INSERT, UPDATE, DELETE, and MERGE without bucketing, and background compaction must be monitored.
- LLAP provides low-latency interactive SQL at the cost of reserved cluster capacity.
- Beeline is the only supported command-line client, and HiveServer2 enforces security, session state, and configuration policy on the server.
- The remote metastore is critical infrastructure backed by a relational database.
- Spark and Hive keep independent catalogs, and Spark needs the Hive Warehouse Connector for Hive ACID tables.
- Query result caching and materialized views reduce repeated work, with freshness and refresh costs to manage.
- The Hive CLI, WebHCat, HCatalog CLI, SQL Standard Based Authorization, and MapReduce engine are deprecated or removed.

## Resources

- Apache Hive — https://hive.apache.org/
- Hive Language Manual — https://cwiki.apache.org/confluence/display/Hive/LanguageManual
- Apache Tez — https://tez.apache.org/
- Hive Transactions — https://cwiki.apache.org/confluence/display/Hive/Hive+Transactions
- LLAP — https://cwiki.apache.org/confluence/display/Hive/LLAP
- Materialized Views in Hive — https://cwiki.apache.org/confluence/display/Hive/Materialized+Views

---

*Originally published on nitendratech.com on 2019-05-21, updated 2022-06-05.*
