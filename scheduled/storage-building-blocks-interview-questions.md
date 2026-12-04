---
title: "Storage Building Blocks Interview Questions and Answers"
description: "Interview questions and answers on storage building blocks — key-value stores, blob uploads, the metadata service, inverted indexes, and choosing a store."
pubDate: 2027-01-11
category: "Data Engineering"
subcategory: System Design
draft: false
---

These questions cover the storage designs from the companion post, "Storage Building Blocks: Key-Value Stores, Blob Stores, Distributed Search" — how each store is built and when to pick it.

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

## Key Takeaways

- A key-value store partitions by consistent hashing, replicates with quorums, and repairs with anti-entropy.
- The metadata service is the hardest part of a blob store — it is a distributed database hiding inside a storage API.
- Choose by access pattern: KV for single-key lookups, relational for joins and transactions, blob for large files by name.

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
