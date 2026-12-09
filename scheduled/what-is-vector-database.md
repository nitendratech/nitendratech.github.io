---
title: "What is a Vector Database?"
description: "A vector database stores embeddings — numerical representations of meaning — and finds the items most similar to a query in milliseconds. What it is, how similarity search works, and why it became core infrastructure for AI applications."
pubDate: 2027-04-05
author: "nitendratech"
category: "AI & ML Platforms"
subcategory: "Vector Databases"
draft: false
tags: ["artificial-intelligence", "machine-learning", "databases", "data-storage", "data-engineering"]
image: "/images/featured/what-is-vector-database.jpg"
imageAlt: "What is a Vector Database?"
---

Traditional databases answer exact questions. They find the row where an identifier equals a value, where a city equals a name, or where a date falls inside a range. AI applications often ask a different question: which documents are most similar in meaning to this question, which images resemble this image, or which products relate to this description? A vector database is built to answer that similarity question over large collections. This is a study-level explanation from a data engineering perspective, focused on concepts, trade-offs, and operating concerns rather than a claim about a particular production deployment.

## What is a vector database?

A vector database stores vectors, also called embeddings, and indexes them for similarity search. An embedding is a list of numbers produced by a model to represent content such as a paragraph, image, product description, or audio clip. The model places related content near other related content in vector space. For example, a question about resetting a password and a statement about forgotten login credentials can be close even though they share few words.

That closeness is useful, but it is not magic and it is not truth. Embeddings reflect patterns learned by the embedding model, the quality of the source content, and the way documents were split before embedding. A poor chunking strategy can separate a definition from its qualification. A weak embedding model can place superficially similar text near a query even when the underlying facts differ. Vector search retrieves candidates. Application logic, metadata filters, reranking, and evaluation decide whether those candidates deserve trust.

## How similarity search works

When a query arrives, the system converts it into a vector with the same embedding model used for the stored content. The database then finds stored vectors nearest to the query vector. Nearest is measured with a distance or similarity function. Cosine similarity compares the angle between vectors and is common for text. Dot product is efficient and is often used with normalized vectors. Euclidean distance measures straight-line distance in vector space. The correct choice depends on how the embedding model was trained and what its documentation recommends.

Exact search compares the query with every stored vector. That approach can be reasonable for a small collection, and it provides a useful baseline for measuring approximate search quality. At larger scale, exact comparison becomes too slow or too expensive for interactive use. Vector databases therefore use approximate nearest neighbor, or ANN, indexes. HNSW builds a navigable graph that moves from broad connections toward closer matches. IVF divides vectors into clusters and searches only selected clusters, often with compression techniques such as product quantization. Each method trades some recall for speed, memory, or both.

Approximate is a tunable engineering choice, not a defect to hide. Teams should measure recall against exact results on representative queries, then choose index settings that meet latency and quality targets. A fast index that misses the best document is not a successful design. A highly accurate index that cannot meet the response-time budget is also not successful. The operating point belongs in design reviews and dashboards.

## What gets stored besides the vector

A useful vector record contains more than the embedding. It needs a stable identifier, the source document or chunk reference, and metadata such as owner, tenant, language, category, creation time, update time, and access rules. It should also record the embedding model and version, the chunking version, and a content hash. Those fields make refresh, debugging, deletion, and migration possible.

Metadata filtering is a standard production requirement. A user may search only documents from an approved source, a current product version, or a tenant the user can access. Filtering must happen as part of retrieval so restricted content never reaches the model or the response. This requirement connects vector search with ordinary [database index](/blog/database-indexes/) thinking: the system must narrow candidates efficiently while respecting the rules attached to each record.

The payload decision also matters. Storing full text in the vector database simplifies retrieval but duplicates content and expands the governance surface. Storing only references keeps the source system authoritative but adds a lookup after search. Either approach can work. The team must decide which system owns correction, deletion, retention, and audit history.

## Where vector databases are used

The primary driver is [retrieval-augmented generation](/blog/what-is-retrieval-augmented-generation/), where retrieved document chunks ground a language model answer in source material. Semantic search uses the same mechanism for support knowledge bases, internal documentation, and product catalogs. Recommendation systems retrieve items or users with similar embeddings. Duplicate detection finds records that are unexpectedly close, while anomaly workflows may examine items that sit far from expected clusters.

These uses share a pattern. The vector index is a derived retrieval layer over source data. It should be rebuildable from governed inputs, and its contents should be traceable back to source records. When the index becomes the only place where content or permissions exist, recovery and audit become difficult.

## Dedicated systems and vector support in existing platforms

Dedicated vector databases include managed and self-hosted systems designed around ANN search, filtering, replication, and scale-out storage. Other platforms add vector types and indexes to systems teams already operate, including PostgreSQL through pgvector and search platforms with vector capabilities. For many teams, adequate vector search inside an existing database beats introducing another distributed system. For larger collections, stricter latency targets, or complex filtering, a dedicated system may justify its operational cost.

The decision should start with workload facts. Estimate the number of vectors, vector dimensions, update rate, query rate, filter selectivity, recall target, latency budget, backup requirements, and deletion obligations. Memory use deserves special attention because graph indexes and uncompressed vectors can be large. A proof of concept should load representative data, apply realistic permission filters, and test update and delete behavior rather than only measuring clean query speed.

## Vector databases and traditional databases

A traditional database stores exact values and supports transactions, constraints, joins, and reporting. A vector database stores embeddings with payload and metadata, then answers similarity questions through ANN indexes. The match quality is semantic rather than exact, so evaluation is probabilistic and query-dependent. That difference changes testing. Teams need representative questions and expected sources, not only unit tests that confirm a query returns rows.

The systems are complements. The traditional store or document platform remains the system of record. The vector index provides a retrieval path for AI and search workloads. This is similar to the broader lesson in [databases for system design](/blog/databases-for-system-design/): storage choices should follow access patterns, consistency needs, and operational constraints rather than fashion.

## What data engineers need to manage

Embedding pipelines are data pipelines. They extract source content, clean and chunk it, call an embedding model, write vectors idempotently, and record lineage from source version to indexed chunk. Retries must not create duplicates. Changed documents should replace stale chunks, and deleted documents should disappear from retrieval promptly. Freshness metrics should show the delay between source change and searchable index state.

Model upgrades require planning. Vectors from different embedding models generally should not be mixed in one index as if they occupied the same space. A model change usually requires re-embedding the collection, building a new index, evaluating it, and switching traffic in a controlled way. Chunking changes deserve the same discipline because they alter what retrieval can find.

Evaluation must continue after launch. Track index recall on sampled queries, retrieval quality against golden questions, empty-result rate, filter behavior, latency percentiles, and the age of indexed content. Connect failures to source quality, chunking, embedding choice, index settings, or ranking logic. That feedback loop turns vector search from a demonstration into an operated data product.

Security and governance also belong in the design. Permission metadata must stay synchronized with the source system. Deletion requests must remove vectors and payloads according to policy. Logs should support audit without retaining unnecessary sensitive text. Backups and restores should be tested, including whether restored indexes respect deletions that occurred after the backup.

## Related Reading

- [Large language models explained](/blog/what-is-large-language-modelsllm/) — the generation layer that retrieved context often supports.
- [NoSQL databases explained](/blog/nosql-databases/) — alternative storage models for non-relational access patterns.
- [What is a distributed database?](/blog/what-is-a-distributed-database/) — distribution concerns that also affect large vector indexes.
- [Data observability in the modern data stack](/blog/data-observability-modern-data-tech-stack/) — freshness and quality monitoring for embedding pipelines.

## Key Takeaways

- A vector database stores embeddings and answers similarity questions through approximate nearest neighbor indexes.
- Metadata, permissions, source references, and model versions are as important as the vector itself.
- Dedicated systems and vector features in existing databases can both be valid choices.
- The vector index should remain a rebuildable retrieval layer over governed source data.
- Recall, freshness, deletion, and permission behavior require continuous measurement.

## Resources

- pgvector documentation — https://github.com/pgvector/pgvector
- Milvus documentation — https://milvus.io/docs
- Qdrant documentation — https://qdrant.tech/documentation/
- Weaviate documentation — https://weaviate.io/developers/weaviate
