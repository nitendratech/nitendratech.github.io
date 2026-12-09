---
title: "What is Change Data Capture (CDC)?"
description: "Change Data Capture streams inserts, updates and deletes from a database to other systems in near real time, without heavy queries on the source."
pubDate: 2028-11-15
author: "nitendratech"
category: "Data Engineering"
subcategory: "CDC"
draft: false
tags: ["data-engineering", "etl", "streaming", "databases", "data-pipeline"]
image: "/images/featured/what-is-change-data-capture.jpg"
imageAlt: "What is Change Data Capture (CDC)?"
---

Most data that matters starts life in an operational database, orders, payments, accounts, inventory. Other systems need that data: the lakehouse, the search index, the cache, the AI retrieval layer. The naive integration is a nightly query that extracts everything and reloads it. Change Data Capture is the better answer: capture only what changed, as it changes.

## What is Change Data Capture?

Change Data Capture is a pattern for identifying and streaming the changes made to data, each insert, update, and delete, with its before/after values, from a source system to downstream consumers, typically in near real time and in the order the changes were committed.

Instead of asking the database "give me everything, again," CDC asks "what happened since I last looked?", which is cheaper for the source, fresher for consumers, and the only approach that reliably captures deletes.

## The main approaches

### Log-based CDC (the gold standard)

Every database already records its changes in a transaction log (the write-ahead log in PostgreSQL, the binlog in MySQL, and equivalents elsewhere) for recovery purposes. Log-based CDC reads that log and converts committed changes into an event stream.

- **Minimal source impact**: no queries against application tables at all.
- **Complete**: captures deletes and the true order of changes, with before/after images.
- **Fresh**: events appear within seconds of commit.

Tools like **Debezium** (open source, Kafka-native) and cloud database services implement this pattern. It is the default recommendation for serious pipelines; the others exist for cases where log access isn't available.

### Trigger-based CDC

Database triggers on each table write change rows into a separate change table, which a poller reads. Works without log access, at the cost of write overhead on every transaction and schema maintenance on every table. A legacy-compatible fallback, not a first choice.

### Query-based (timestamp polling)

Repeatedly query for rows whose `updated_at` is newer than the last run. Simple to build, and limited in ways that matter: it cannot see deletes, misses changes that don't touch the timestamp, and adds query load to the source. Fine for small, forgiving integrations; it is how many pipelines start and why many get rebuilt.

## What a CDC event looks like

```json
{
  "table": "orders",
  "operation": "update",
  "key": { "order_id": 8412 },
  "before": { "status": "PENDING",   "total": 129.00 },
  "after":  { "status": "SHIPPED",   "total": 129.00 },
  "timestamp": "2026-11-08T14:03:11Z"
}
```

Consumers apply these events to their own copy: a lakehouse table maintained with `MERGE`, a search index updated document by document, a cache invalidated key by key. The pattern is called **streaming upsert**, and it is how downstream systems stay continuously in sync instead of periodically refreshed.

## Where CDC fits

- **Lakehouse ingestion**: source databases mirrored into bronze tables in near real time, then modeled downstream; the foundation of most modern ELT.
- **Search and cache synchronization**: indexes and caches updated from the same change stream as the system of record.
- **Event-driven architecture**: changes become events other services react to (an order shipping triggers notifications, analytics, and AI features alike).
- **AI freshness**: retrieval indexes and feature stores fed by CDC stay current in seconds rather than days.

## The hard parts (worth planning for)

- **Schema changes**: a source column rename or type change flows downstream; contracts and schema registries manage this deliberately instead of by surprise.
- **Initial snapshot**: CDC handles changes, but a new consumer needs the full current state first: snapshot, then stream, tools automate the handoff, and getting it wrong duplicates or drops data.
- **Ordering and idempotency**: events must be applied in commit order per key, and consumers must tolerate redelivery: idempotent upserts are the standard defense.
- **Deletes and privacy**: deletes propagate (including hard deletes for compliance), which is a feature, downstream copies can honor erasure requests from the same stream.

## A Simple Orders Example

Suppose an orders table sits in a relational database. A customer places an order, then cancels it ten minutes later. A nightly batch job that copies the table will see only the final state. It will miss the fact that the order existed and was cancelled, unless the table keeps a history.

With CDC, we receive two events. The first event says a row was inserted. The second event says the row was updated to cancelled. We can store both events in the lakehouse, and we can also update a current-state table for reporting.

The following list shows what one change event usually carries.

- The table name and the primary key of the row.
- The operation type, such as insert, update, or delete.
- The row values before and after the change, where the source provides them.
- A timestamp and a position in the transaction log, so we can order events.

Ordering matters. If we apply the cancel event before the insert event, the current-state table will be wrong. We should use the log position to apply events in order for each key.

## What We Need to Plan Before We Start

First, we need an initial snapshot. CDC gives us changes from a point in time, but we also need the existing rows. A common method is to take a consistent snapshot, note the log position, and then apply changes from that position onward.

Second, we need a plan for schema change. Source teams add columns. Sometimes they rename a column or change a data type. Our pipeline should detect the change, stop or route the event safely, and alert the team. Silent failure here creates wrong data downstream.

Third, we need to handle deletes with care. Some downstream systems need a hard delete. Others need a soft delete flag so that history remains for audit. We should decide this with the data consumers before we build the pipeline.

In my work with batch pipelines, the hard questions were never about moving rows. They were about late data, duplicate data, and corrections. CDC does not remove those questions. It makes them arrive faster, so our handling must be ready before we switch it on.

## Related Reading

- [data ingestion](/blog/data-ingestion/) - how data enters the platform.
- [Apache Kafka](/blog/apache-kafka/) - where change events often travel.
- [Kafka components](/blog/apache-kafka-important-components/) - topics, partitions and consumers in plain words.
- [data pipelines](/blog/data-pipeline/) - the pipeline CDC feeds.
- [the ETL process](/blog/etl-process/) - batch loading compared with CDC.
- [data migration](/blog/data-migration/) - moving data with an initial snapshot.

## Key Takeaways

- CDC streams inserts, updates, and deletes as ordered events, fresher and cheaper than repeated full extracts, and the only reliable way to capture deletes.
- Log-based CDC (reading the transaction log, e.g., with Debezium) is the gold standard; trigger and polling approaches are fallbacks with real limits.
- CDC is the ingestion backbone of the modern stack: lakehouses, search, caches, features, and AI indexes all stay current from the same change stream.

## Resources

- Debezium documentation — https://debezium.io/documentation/reference/stable/
- Microsoft, Change Data Capture for SQL Server — https://learn.microsoft.com/en-us/sql/relational-databases/track-changes/about-change-data-capture-sql-server
