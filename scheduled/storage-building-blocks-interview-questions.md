---
title: "Storage Building Blocks Interview Questions and Answers"
description: "Interview questions and answers on storage building blocks — key-value stores, blob uploads, the metadata service, inverted indexes, and choosing a store."
pubDate: 2027-01-11
author: "nitendratech"
category: "Data Engineering"
subcategory: "System Design"
draft: false
tags: ["interview-questions", "system-design", "data-storage", "distributed-systems", "data-engineering"]
image: "/images/featured/storage-building-blocks-interview-questions.jpg"
imageAlt: "Storage Building Blocks Interview Questions and Answers"
---

These questions cover how each storage building block is built and when to pick it: key-value stores, blob stores, and distributed search. They assume you can already discuss [databases for system design interview questions](/blog/databases-for-system-design-interview-questions/) at a high level, and they push one step further into partitioning, replication, chunking, metadata, and indexing. Answer each one by naming the access pattern first, then the mechanism, then the failure mode you are protecting against.

## Interview Questions

**1. Design a key-value store like DynamoDB.**

**Hash, replicate, quorum.** Single-key lookups need routing without a coordinator bottleneck, so partition by consistent hashing with virtual nodes and replicate each key to the next N nodes on the ring. Use quorum reads and writes (R + W > N), hinted handoff for temporary failures, gossip for failure detection, and anti-entropy with Merkle trees for repair. Version with vector clocks or last-write-wins and store with an LSM-tree for write throughput. The trap is skipping repair and letting replicas diverge without anyone noticing.

**2. How does a blob store handle a 100 GB upload?**

**Chunk, checksum, commit.** A single 100 GB upload cannot resume, so one failure restarts the transfer and wastes bandwidth. Split the object into 8–16 MB chunks, upload them in parallel with a checksum per chunk, and retry only the failed chunks. Commit with a manifest listing the chunks in order, and let the metadata service record that manifest atomically. The upload is not visible until the commit succeeds. The failure mode is exposing a partial upload or committing before every checksum verifies, so readers see a corrupt object.

**3. Why is the metadata service the hardest part of a blob store?**

**Chunks are dumb; metadata isn't.** Chunks are interchangeable and carry no meaning on their own, while the index mapping names to chunks, versions, and permissions must be strongly consistent, available, and able to list billions of keys. That index is a distributed database hiding inside a storage API, and it is where consistency bugs and scaling limits actually live. The failure mode is treating metadata as an afterthought: a metadata outage makes every object unreachable even though all the chunks are intact.

**4. How does an inverted index work, and how do you shard it?**

**Shard by document, usually.** An inverted index maps each term to a posting list of document IDs, so queries intersect or union those lists and rank with BM25. Shard by document and scatter-gather across all shards for even load, or shard by term so only the relevant shards are touched. Term sharding is cheaper per query but popular terms become hot shards. The trap is sharding by term without a plan for hot terms, so one shard takes most of the traffic while the rest sit idle.

**5. When would you use a key-value store instead of a relational database or a blob store?**

**Choose by access pattern.** Each store optimizes one access shape, so forcing joins onto a key-value store or scans onto a blob store pays. Use a key-value store for single-key lookups at high throughput with no joins, such as session state, feature lookups, and dedup tables. Use a relational database when you need transactions and queries across related rows, and a blob store when the unit is a large file accessed by name. The trap is answering "all records where X" with a key-value store, which forces a scan.

**6. Why does consistent hashing use virtual nodes?**

**Virtual nodes smooth load.** Physical nodes rarely receive equal ring ranges, so one node can own far more keys than its peers. Assign each physical node many virtual positions on the ring, and its share averages out while rebalancing moves smaller ranges. The trade-off is more routing metadata to maintain and replicate. The trap is claiming consistent hashing alone guarantees balance; without virtual nodes, a small cluster can stay badly skewed.

**7. What does a quorum read and write actually guarantee?**

**Overlap creates the guarantee.** With N replicas, write to W and read from R, and choose R plus W greater than N so every read overlaps the latest successful write. That overlap lets the reader see the newest version among the responses and repair stale replicas. Lower quorums trade consistency for latency and availability. The trap is treating quorum as magic when concurrent writes still need versioning to decide which value wins.

**8. Vector clocks or last-write-wins: which do you choose?**

**Choose by conflict cost.** Vector clocks preserve concurrent versions and let the application merge them, which suits carts and collaborative state. Last-write-wins keeps the model simple and resolves automatically, but a skewed clock can discard a genuinely newer update. Pick vector clocks when losing a write hurts more than merging, and last-write-wins when simplicity wins. The failure mode is silently losing updates and calling that eventual consistency.

**9. Why do write-heavy key-value stores prefer LSM-trees?**

**Sequential writes win throughput.** An LSM-tree buffers writes in memory, appends them to a log, and flushes sorted files that compaction merges in the background. Writes avoid random in-place updates, so ingest stays fast under load. Reads pay by checking several files, which bloom filters and compaction keep manageable. The trap is ignoring compaction: without it, read amplification and disk usage grow until performance collapses.

**10. How do you handle a hot key in a key-value store?**

**Spread or cache it.** One popular key concentrates traffic on a single partition, so adding nodes does not relieve that partition. Cache the value close to readers, replicate it more widely, or split it into suffixed sub-keys and merge on read. Each option trades freshness or read complexity for headroom. The failure mode is scaling the cluster while the hot partition still saturates and throttles every request for that key.

**11. Erasure coding or replication for blob durability?**

**Erasure coding saves space.** Replication stores whole copies and rebuilds quickly, but it multiplies storage cost. Erasure coding splits an object into data and parity fragments, so any sufficient subset reconstructs it with far less overhead. The cost is CPU during encoding and slower, heavier rebuilds after failures. The trap is choosing erasure coding for hot, latency-sensitive data where simple replication serves reads better.

**12. How does deduplication work in a blob store?**

**Hash chunks, store once.** Split objects into chunks, hash each chunk, and store only chunks whose hashes are new while manifests reference the rest. Repeated extracts and backups then share most of their storage. Content-defined chunking keeps boundaries stable when bytes are inserted near the start of a file. The failure mode is fixed-size chunking after an insertion, which shifts every boundary and destroys the deduplication ratio.

**13. How does search stay near-real-time without rebuilding the index?**

**Merge small segments continuously.** New documents land in small in-memory segments that become searchable within seconds, while background merges combine segments into larger files. Queries search across segments and merge ranked results, so freshness does not wait for a full rebuild. The trade-off is constant merge I/O competing with query traffic. The trap is indexing synchronously into one large index, which makes every write slow and fragile.

## Related Reading

- [Databases for system design](/blog/databases-for-system-design/) — the access-pattern reasoning behind choosing each storage type.
- [Columnar data storage explained](/blog/columnar-data-storage/) — the analytical scan pattern that sits beside key-value, blob, and search stores.
- [Polyglot persistence in practice](/blog/polyglot-persistence/) — combining several stores deliberately inside one platform.
- [The CAP theorem](/blog/cap-theorem/) — the consistency and availability limits that quorum answers must respect.
- [Caching and CDNs for system design](/blog/caching-and-cdns-for-system-design/) — relieving hot keys and read-heavy search traffic with a cache layer.
- [NoSQL databases overview](/blog/nosql-databases/) — where key-value stores sit among the wider NoSQL models.

## Key Takeaways

- A key-value store partitions by consistent hashing, replicates with quorums, and repairs with anti-entropy.
- The metadata service is the hardest part of a blob store — it is a distributed database hiding inside a storage API.
- Choose by access pattern: KV for single-key lookups, relational for joins and transactions, blob for large files by name.
- Quorums, vector clocks, and anti-entropy decide what consistency a key-value store can honestly promise.
- Chunking, deduplication, and erasure coding make blob storage durable and economical, while merging segments keeps search fresh.

## Resources

- DynamoDB documentation — https://aws.amazon.com/dynamodb/
- Apache Cassandra — https://cassandra.apache.org/
- Amazon S3 — https://aws.amazon.com/s3/
- Elasticsearch — https://www.elastic.co/elasticsearch/
- Apache Solr — https://solr.apache.org/
- Delta Lake documentation — https://docs.delta.io/latest/delta-intro.html
- Designing Data-Intensive Applications, Martin Kleppmann — https://dataintensive.net/
- The System Design Primer — https://github.com/donnemartin/system-design-primer
- System Design Roadmap — https://roadmap.sh/system-design
- Awesome System Design (curated resources) — https://github.com/madd86/awesome-system-design
