---
title: "What is Apache HBase? Architecture and Features"
description: "Apache HBase explained — the distributed NoSQL database built on HDFS, its data model, write and read paths, RegionServer architecture, row-key design, and key components including HMaster, ZooKeeper, and the META table."
pubDate: 2020-06-02
author: "nitendratech"
updatedDate: 2026-12-08
category: "Data Engineering"
subcategory: "HBase"
tags: ["apache-hbase", "nosql", "distributed-systems", "data-storage"]
image: "/images/featured/apache-hbase.jpg"
imageAlt: "What is Apache HBase? Architecture and Features"
---

Apache HBase is an open-source, non-relational, distributed database modeled after Google's BigTable. The Apache Software Foundation develops it, and it is written in Java. HBase sits on top of [HDFS (Hadoop Distributed Filesystem)](/blog/hadoop-hdfs/) and provides BigTable-like capabilities for the Hadoop ecosystem. It is a column-family key-value store designed for random, real-time read and write access to very large tables.

That last phrase separates HBase from HDFS itself. [HDFS](/blog/hadoop-hdfs/) stores large files and serves sequential scans well, but it does not support updating a single record or fetching one row quickly. HBase adds a storage layer that supports exactly those operations at scale, which is why teams use it for serving layers, time-series data, and high-speed counters.

## The HBase Data Model

An HBase table is a sparse, distributed, persistent map indexed by row key, column, and timestamp. Each cell holds a versioned value, and empty cells consume no storage, which suits sparse data sets where most rows fill only a few columns.

- **Row key:** The primary key. Rows sort lexicographically by row key, and every access pattern starts from it. HBase provides no secondary index by default, so the row key must encode the questions the application asks.
- **Column family:** A named group of columns declared when the table is created. Columns inside a family can be added at any time, and storage, compression, and caching settings apply per family. Keep the number of families small, because each family writes its own files and flushes independently.
- **Column qualifier:** The column name within a family, written as `family:qualifier`. Qualifiers are flexible and can vary from row to row.
- **Timestamp and versions:** Each cell value carries a timestamp, and HBase retains a configurable number of versions. A read returns the newest version unless the client requests a specific timestamp or a version range.

HBase does not support SQL natively and is not a relational store. Applications use the Java API, or gateway APIs such as REST and Thrift, and tables can serve as input and output for MapReduce and Spark jobs. Projects such as Apache Phoenix add a SQL layer when a team needs one.

## HBase Architecture

HBase follows a master and worker architecture, but the master does not sit in the data path. The client contacts the RegionServer that owns the requested row range and reads or writes directly. The master handles administrative work: creating and deleting tables, assigning regions, balancing load, and recovering from RegionServer failures. A cluster can keep serving data for a period even if the master goes down, because existing region assignments continue to work.

In the language of Eric Brewer's CAP theorem, HBase is a CP-type system. It favors consistency and partition tolerance over availability. A given row is served by one RegionServer at a time, and reads and writes to that row are strongly consistent. An earlier version of this post described HBase as eventually consistent; that was incorrect. HBase provides strongly consistent reads and writes for a row, which makes it suitable for tasks such as high-speed counter aggregation.

## Regions and RegionServers

A table splits horizontally into regions, each holding a contiguous range of row keys. When a region grows beyond a configured size, it splits into two regions, which is HBase's automatic sharding mechanism. Regions start small and multiply as data grows, so a table can begin on one server and spread across the cluster without manual repartitioning.

A RegionServer serves one or more regions and handles all reads and writes for the rows in those regions. RegionServers commonly run on the same machines as HDFS DataNodes, which keeps data local to the serving process. The master assigns regions to RegionServers at startup, moves regions during load balancing, and reassigns regions when a RegionServer fails.

Clients locate data through the `hbase:meta` table, called META, which records which RegionServer serves each region. The client caches this mapping, so steady-state operations go straight to the right server. Older HBase releases also had a ROOT table that pointed to META; ROOT was removed in HBase 0.96, and modern clusters use META alone, located through ZooKeeper.

## The Write Path

A write travels a deliberate path that favors durability first and organization later.

1. The client sends the mutation to the RegionServer that owns the row.
2. The RegionServer appends the change to the Write-Ahead Log, or WAL, stored in HDFS. The WAL guarantees that an acknowledged write survives a RegionServer crash.
3. The change enters the MemStore, an in-memory sorted buffer for the column family. The write is now visible to reads.
4. When a MemStore fills, it flushes to HDFS as an HFile, an immutable sorted file format with an index and optional Bloom filters.
5. Background compaction merges HFiles. Minor compaction combines a few files, and major compaction rewrites all files for a region, dropping deleted and expired versions.

This design converts random writes into sequential file writes, which HDFS handles well. The cost appears later as compaction work, so operators watch compaction queues the way database administrators watch checkpointing.

## The Read Path

A read checks several layers before it touches disk. The RegionServer first looks in the MemStore, then in the block cache, an in-memory cache of HFile blocks that keeps hot data fast. For data that is not cached, Bloom filters stored with each HFile let the server skip files that definitely do not contain the requested row. The server then reads the relevant HFile blocks, merges results across files and the MemStore, and returns the newest version of each cell.

Block cache and Bloom filters together optimize high-volume point lookups and support real-time processing. Scans behave differently: a scan reads a row-key range in order, which is efficient when the row key matches the access pattern and wasteful when it does not.

## HMaster and ZooKeeper

The HMaster is the master server. It monitors all RegionServer instances, coordinates region assignment and load balancing, and serves as the interface for metadata changes such as table creation and schema modification. It does not need to run on the HDFS NameNode; in production it typically runs on its own host or shares a management node, and a standby master provides failover.

Apache ZooKeeper provides coordination. It tracks RegionServer availability through ephemeral nodes, detects failures and network partitions, holds configuration and the location of META, and elects the active master. Clients and servers consult ZooKeeper to find each other, which keeps the master out of routine operations.

## Row-Key Design and Hotspotting

Row-key design decides whether an HBase cluster performs well or fails under load. Because regions split by row-key range, monotonically increasing keys, such as raw timestamps or sequential identifiers, send every new write to the last region on one RegionServer. This failure mode is called hotspotting, and it wastes the rest of the cluster while overloading one machine.

Engineers prevent hotspotting with a few established techniques.

- **Salting:** Prefix the key with a short hash bucket so writes spread across regions, at the cost of scattering range scans.
- **Hashing:** Store a hash of the natural key first when the application only needs point lookups.
- **Reversing or reordering fields:** Place the high-cardinality field first, or reverse a timestamp when the application reads newest data first.
- **Pre-splitting:** Create the table with initial region boundaries so load spreads from the first day instead of after the first splits.

The correct choice follows the access pattern. Design the row key from the queries, not from the entity, and test write distribution before loading production data.

## Key Features

- **Scalability:** Linear and modular horizontal scaling by adding RegionServers.
- **Strong consistency:** Row-level reads and writes are strongly consistent, supporting counters and read-your-writes patterns.
- **Automatic sharding and failover:** Regions split automatically, and the master reassigns regions from failed servers without data loss, because HFiles and the WAL live in HDFS.
- **[Hadoop](/blog/apache-hadoop-hdfs-hbase/) integration:** HBase runs on HDFS, supports MapReduce and Spark access, and offers Java, REST, and Thrift APIs.
- **Compression and Bloom filters:** Per-family compression and Bloom filters reduce storage and speed up lookups, following the original BigTable design.
- **Sparse storage:** Empty cells cost nothing, which suits wide, sparse tables that would waste space in a relational schema.

## When HBase Fits, and When It Does Not

HBase fits workloads with very large tables, high write throughput, and access by row key: event and telemetry serving, user profile stores, messaging back ends, and time-series data with a well-designed key. It does not fit small data sets, ad hoc analytical queries across many columns, or applications that need joins and secondary indexes as the primary access pattern. Operating HBase also requires Hadoop and ZooKeeper expertise, so teams should weigh that operational cost against managed alternatives before committing.

## Related Reading

- [Apache HBase Data Model](/blog/apache-hbase-data-model/) — The Apache HBase data model explained — tables, rows, row keys, column families, qualifiers, cells, and timestamps, plus row key design guidance.
- [Big Data Tutorial](/blog/big-data-tutorial/) — An index of Big Data tutorials — Big Data basics, advanced topics, Big Data uses, Apache Pig, Apache HBase, and Big Data technologies — with links…
- [What is Metadata For Big Data Applications and Why it is important?](/blog/metadata-big-data-applications/) — What metadata is in big data platforms like Hadoop — covering logical data sets, HDFS files, HBase and Hive tables, data ingestion and…
- [Databases for System Design Interview Questions and Answers](/blog/databases-for-system-design-interview-questions/) — Interview questions and answers on databases for system design — NoSQL vs relational, replication, quorums, hot partitions, dual stores, and…

## Key Takeaways

- HBase is a distributed, column-family key-value store on HDFS that provides random real-time access to very large, sparse tables.
- The data model is row key, column family and qualifier, and timestamped versions, and the row key must encode the access pattern.
- HBase is a CP system with strongly consistent row operations, not an eventually consistent store.
- Writes flow through the WAL and MemStore into HFiles, compaction reorganizes files in the background, and reads use the MemStore, block cache, and Bloom filters.
- Clients reach RegionServers directly using the META table; the master handles administration, and ZooKeeper handles coordination.
- Monotonically increasing row keys cause hotspotting, so salt, hash, reorder, or pre-split keys to spread write load.

## Resources

- Apache HBase Reference Guide — https://hbase.apache.org/book.html
- Apache HBase Architecture — https://hbase.apache.org/book.html#architecure
- Google BigTable Paper — https://research.google/pubs/bigtable-a-distributed-storage-system-for-structured-data/
- Apache ZooKeeper Documentation — https://zookeeper.apache.org/doc/current/

---

*Originally published on nitendratech.com on 2020-06-02, updated 2024-02-18.*
