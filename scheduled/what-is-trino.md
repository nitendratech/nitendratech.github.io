---
title: "What is Trino?"
description: "Trino is a distributed SQL engine that queries data where it already lives. We explain federation, connectors, and where Trino fits in a data stack."
pubDate: 2029-04-16
author: "nitendratech"
category: "Data Engineering"
subcategory: "Query Engines"
draft: false
tags: ["sql", "data-engineering", "databases", "data-lake"]
image: "/images/featured/what-is-trino.jpg"
imageAlt: "What is Trino?"
---

Trino is an open-source distributed SQL query engine built for interactive analytics over large datasets, wherever those datasets happen to live. Its defining idea is federation: a single Trino query can join a table stored as files in a data lake, a table in a relational database, and data in another warehouse, with Trino planning and executing the work across all of them. Analysts and applications write standard SQL against a unified view, while the data stays in the systems that already store it.

Under the hood Trino is a massively parallel processing engine. A coordinator node parses the query, builds a distributed plan, and schedules work across a cluster of worker nodes that pull data from connected sources, exchange intermediate results, and return the final answer. Connectors are the other half of the design: Trino ships with connectors for lakehouse table formats and object storage, relational databases, NoSQL stores, streaming systems, and more, and each connector knows how to push down filters and projections so that sources do as much of the work as they efficiently can.

## Why it matters

Trino exists because copying everything into one warehouse is not always possible, affordable, or fast enough. Organisations end up with data in lakes, operational databases, and multiple warehouses through growth, acquisitions, and deliberate architecture choices. A federated engine gives those estates an interactive SQL layer: ad-hoc exploration over lake data, cross-system joins for reporting, and a migration path where queries keep working while storage moves underneath. It is also a common engine inside data platforms in its own right, the query layer over an Iceberg or Delta lakehouse, queried by notebooks, dashboards, and business intelligence tools.

## How it works

The concepts to anchor on are the ones the documentation is organised around:

- **Catalogs and connectors, Each data source is configured as a catalog backed by a connector; schemas and tables from every catalog appear side by side in SQL.**
- **Coordinator and workers, One coordinator plans queries and manages the cluster; workers execute tasks in parallel and exchange data between stages.**
- **Pushdown, Connectors apply filters, column selection, and where supported aggregations inside the source system, reducing the data Trino must move.**
- **Resource management, Because Trino serves interactive and mixed workloads, memory limits, query queues, and resource groups are first-class operational concerns.**

## Trino's history and place in the stack

Trino began at Facebook as Presto, built to run interactive queries over a very large Hadoop estate. In 2019 the original creators forked the project; their fork was renamed Trino at the end of 2020, while the Presto name continued with the other branch, the subject of a companion article. Today Trino sits in the stack as a query engine, not a storage system: it owns no data, which is both its flexibility and its limit. Performance depends on the sources and formats beneath it, and it does not replace the warehouse or lakehouse, it gives one SQL front door to several of them at once.

## Working with Trino day to day

For the engineers who run it, Trino's daily reality is query behaviour across sources of uneven quality. A join between a well-partitioned lakehouse table and an unindexed database table behaves very differently from the same join inside one system, so reading execution plans and understanding which side of a join each connector can filter become core skills. Resource groups and queues keep interactive analysts, dashboards, and scheduled jobs from starving each other; access control is typically enforced per catalog, aligned with the permissions of the underlying systems, so a user's Trino view of the estate matches what they are allowed to see at the source.

Trino also changes how migrations feel. Because queries run against logical catalogs rather than physical locations, storage can move, from files to a table format, or between warehouses, with less disruption to the SQL consumers depend on. That property, plus a large open-source community and commercial distributions for those who want support, explains why Trino so often appears as the permanent query layer even in organisations that replace almost everything beneath it over time.

A practical study path is the Trino documentation itself: install the single-node server, configure two catalogs, files on local storage and a small relational database, and write one query that joins them. That single exercise demonstrates federation, pushdown, and the coordinator-worker model more concretely than any architecture diagram.

## Where Trino fits, and where it does not

We use Trino when the question is interactive and the data already sits in more than one place. An analyst wants to join lake data with a small table in a relational database. A support engineer wants to check a few rows in a table without starting a big batch job. These are good Trino jobs, because the answer is needed now and the data volume per query is moderate.

Trino is not a batch ETL engine. If we need to transform terabytes every night, write the output back to the lake, and recover from failures in the middle of the run, Spark or a similar batch engine is the better tool. Trino can run large queries, but it was built for interactive work. Using it for heavy nightly loads usually ends with memory errors and long-running queries that block other users.

It is also not a storage system. Trino reads data through connectors and holds intermediate results in memory and on local disk while a query runs. When the query ends, the result is gone. The tables still live in the lake, the warehouse, or the database. This point confuses new users, so we state it early in team training.

## Practical points for a data team

Give Trino a catalog with clear table names and column descriptions. Analysts write better queries when the names make sense. Also set resource groups, so one heavy query cannot take all the memory and slow down every other user. This is basic fairness on a shared cluster.

Watch the connector pushdown. If a filter cannot be pushed to the source, Trino pulls more data over the network and the query slows down. When a query is slow, the first check is simple. Look at how much data the connector read, and compare it with how much the answer needed.

Finally, keep the SQL standard. Trino follows standard SQL closely. Queries written for Trino are easier to move to another engine later than queries full of vendor-specific functions. That portability has real value when a platform changes.

## Related Reading

- [Apache Hive](/blog/apache-hive/) - the older SQL layer Trino is often compared with.
- [Learn Data Lake](/blog/learn-datalake/) - the lake storage Trino commonly queries.
- [What Is Lakehouse Architecture?](/blog/what-is-lakehouse-architecture/) - the architecture Trino often serves.
- [Enterprise Data Warehouse](/blog/enterprise-data-warehouse/) - warehouse design next to a query engine.
- [SQL Joins](/blog/sql-joins/) - joins across sources, explained plainly.
- [Data Platform](/blog/data-platform/) - where a query engine sits in a platform.

## Key Takeaways

- Trino is a distributed SQL engine for interactive, federated analytics across lakes, warehouses, and databases.
- It owns no storage; connectors and pushdown make queries over existing systems practical.
- A coordinator plans and workers execute in parallel, classic MPP design pointed at many sources at once.
- It began as Presto at Facebook and continues as the fork maintained by the original creators.

## Resources

- Trino documentation — https://trino.io/docs/current/
- Trino, connectors — https://trino.io/docs/current/connector.html
