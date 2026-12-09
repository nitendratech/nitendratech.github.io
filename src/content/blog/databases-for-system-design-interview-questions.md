---
title: "Databases for System Design Interview Questions and Answers"
description: "Interview questions and answers on databases for system design — NoSQL vs relational, replication, quorums, hot partitions, dual stores, and eventual consistency."
pubDate: 2026-11-22
author: "nitendratech"
updatedDate: 2026-12-08
category: "Data Engineering"
subcategory: System Design
draft: false
tags: ["databases", "system-design", "interview-questions", "data-storage"]
image: "/images/featured/databases-for-system-design-interview-questions.jpg"
imageAlt: "Databases for System Design Interview Questions and Answers"
---

These questions cover the database choices from the companion post, "Databases for System Design: SQL vs NoSQL, Replication, Partitioning" — the trade-offs interviewers probe when they ask how you would pick and run a database.

## Interview Questions

**1. "When would you choose a [NoSQL database](/blog/nosql-databases/) over a relational database?"**

**Choose by access pattern.** Single-key lookups at massive scale, rapidly changing schemas, and write volume beyond one leader favor NoSQL stores built for horizontal partitioning. Joins, ad-hoc queries, and multi-row transactions favor a relational database with a mature optimizer. State the dominant queries first, then pick the store that serves them natively. The trap is choosing NoSQL by default and rebuilding joins and transactions badly in application code.

**2. "Explain the difference between synchronous and asynchronous replication."**

**Trade latency for durability.** Synchronous replication waits for follower acknowledgement before confirming a write, so acknowledged writes survive a leader crash, but every write pays network latency and a slow follower stalls the leader. Asynchronous replication confirms first and replicates afterward, gaining speed while opening a window where a crash loses acknowledged writes. Offer the choice per operation. The failure mode is promising durability while running fully asynchronous replication.

**3. "What is a quorum, and why does R + W > N matter?"**

**Overlap reads and writes.** With N replicas, a write stored on W replicas and a read consulting R replicas must intersect when R + W exceeds N, so the read sees the latest acknowledged write. Quorums buy strong consistency without waiting for every replica, and tuning R and W shifts cost between reads and writes. The trap is ignoring sloppy quorums and hinted handoff, which quietly break the intersection guarantee.

**4. "Your database has a hot partition. What do you do?"**

**Fix the key first.** Confirm the imbalance comes from key distribution rather than total capacity, then change the key: add a bucketing component, salt the hot value with a suffix, or split the partition. Timestamp keys concentrate writes on the newest range, so prefix them with a shard identifier. The failure mode is adding nodes while one partition still saturates a single machine.

**5. "How would you store data for a system that needs both point lookups and heavy analytics?"**

**Run two specialized stores.** Serve point lookups by identifier from a key-value or wide-column store, and serve analytics from a columnar store fed by a change-data-capture pipeline. Each store uses the layout its access pattern needs, row-oriented for retrieval and column-oriented for scans and aggregation. The trap is forcing one store to do both jobs and accepting slow lookups plus expensive analytical scans.

**6. "What is eventual consistency, and when is it acceptable?"**

**Accept staleness deliberately.** Replicas converge to the latest write after a delay, so different readers may briefly see different values. Feeds, recommendations, dashboards, and search indexes tolerate that delay because no decision depends on instant agreement. Money, inventory, and permissions do not, because two readers acting on different values create real loss. The failure mode is applying eventual consistency to a balance or stock count.

**7. "What is the difference between partitioning and sharding?"**

**Same idea, different scope.** Partitioning splits one table into pieces, often within a single database, to improve manageability, pruning, and maintenance. Sharding distributes those pieces across independent nodes so storage and write load scale horizontally, at the cost of cross-shard queries and transactions. Name the shard key and the queries it must serve. The trap is sharding early and paying distributed-systems costs before one node is actually saturated.

**8. "When would you choose an LSM-tree store over a B-tree store?"**

**Optimize for write throughput.** Log-structured merge trees buffer writes in memory and flush sorted files sequentially, which suits write-heavy workloads and large datasets. B-trees update pages in place and serve point reads and range scans with predictable latency, which suits read-heavy transactional workloads. Compaction strategy decides the real cost either way. The failure mode is ignoring read amplification and compaction debt until latency collapses under load.

**9. "What does adding an index cost, and when should you not add one?"**

**Indexes tax every write.** Each index speeds matching reads but consumes storage and must be updated on every insert and update, so write-heavy tables pay continuously for queries that may run rarely. Add indexes for proven access patterns, prefer composite indexes matching filter and sort order, and drop unused ones. The trap is indexing every column in a filter and slowing ingestion to fix one dashboard query.

**10. "How do transaction isolation levels affect a design?"**

**Pay only for needed guarantees.** Read committed prevents dirty reads cheaply, repeatable read also stabilizes rows already read, and serializable prevents write skew at the highest contention cost. Choose per transaction: reporting queries tolerate weaker isolation, while inventory and payment updates need stronger protection or explicit locking. The failure mode is assuming the default level prevents anomalies it never claimed to prevent.

**11. "How does the CAP theorem constrain database choice?"**

**Partitions force a choice.** When a network partition separates replicas, a system must either reject some requests to preserve consistency or serve possibly stale data to preserve availability. The choice applies during partitions, not during normal operation, where latency and consistency trade-offs still exist. State which behavior each operation needs before choosing a store. The trap is labeling a whole system consistent or available without naming the operation.

**12. "How do you handle read replica lag for user-facing reads?"**

**Route critical reads carefully.** Asynchronous followers trail the leader, so a user may not see a write they just made. Serve read-your-writes traffic from the leader, pin a session to a replica that has replayed past the write position, or wait for a replication watermark before reading. Keep lag metrics and alerts on every replica. The failure mode is sending all reads to replicas and calling the resulting confusion a caching bug.

**13. "Should primary keys be UUIDs or sequential integers?"**

**Match keys to distribution.** Sequential integers are compact, index-friendly, and insert at the edge of a B-tree, which suits a single relational database. UUIDs generate without coordination across nodes and avoid hot spots in sharded stores, but random values fragment indexes and enlarge every secondary index. Time-ordered UUID variants compromise between the two. The trap is using random UUIDs in a clustered index and blaming the database for insert cost.

**14. "How do you keep a database and a search index in sync?"**

**Never dual-write blindly.** Writing to two systems in application code leaves them inconsistent whenever the second write fails. Commit the change and an outbox record in one database transaction, then publish from the outbox or stream the database change log into the index with idempotent consumers. Reconciliation jobs repair whatever the pipeline misses. The trap is retrying the second write and assuming the two stores eventually agree.

## Related Reading

- [Databases for System Design: SQL vs NoSQL, Replication, Partitioning](/blog/databases-for-system-design/) — How to choose a database by access pattern, how replication and partitioning actually work, and the consistency trade-offs interviewers probe —…
- [What Is System Design Interview Questions and Answers](/blog/what-is-system-design-interview-questions/) — Interview questions and answers on system design — what the interview tests, how to start an answer, what a good answer sounds like, how to…
- [Caching and CDNs Interview Questions and Answers](/blog/caching-and-cdns-for-system-design-interview-questions/) — Interview questions and answers on caching and CDNs — distributed cache design, eviction, stampede, consistency, and CDN failure modes.
- [Important difference between SQL and NoSQL Database](/blog/sql-nosql-database-difference/) — The key differences between SQL (relational) and NoSQL (non-relational) databases — data model, schema, transaction support, joins, scalability,…
- [What Is System Design? Interviews, Prep](/blog/what-is-system-design-and-how-interviews-work/) — What system design interviews actually test, how to prepare for them as a data engineer, and how to use a structured 45-minute framework to reason…

## Key Takeaways

- Choose the database by access pattern: single-key lookups at scale point to NoSQL, while joins, ad-hoc queries, and multi-row transactions point to relational.
- Replication settings trade latency against durability, and a quorum with R + W greater than N buys strong consistency without waiting for every replica.
- Hot partitions, replica lag, and dual writes are operational failure modes, so name the mitigation for each rather than describing features.
- Eventual consistency suits feeds and dashboards, never money or inventory.

## Resources

- Designing Data-Intensive Applications, Martin Kleppmann — https://dataintensive.net/
- PostgreSQL documentation — https://www.postgresql.org/docs/
- Apache Cassandra documentation — https://cassandra.apache.org/doc/latest/
- Snowflake documentation — https://docs.snowflake.com/
- Google BigQuery documentation — https://cloud.google.com/bigquery/docs
- Delta Lake documentation — https://docs.delta.io/latest/delta-intro.html
- The System Design Primer — https://github.com/donnemartin/system-design-primer
- System Design Roadmap — https://roadmap.sh/system-design
- Awesome System Design (curated resources) — https://github.com/madd86/awesome-system-design
