---
title: "How to Design RAG Data Pipelines and Vector Search Infrastructure"
description: "Design RAG pipelines and vector search: chunking, embedding versioning as a backfill, hybrid search, ACL enforcement, and retrieval evaluation."
pubDate: 2028-02-21
author: "nitendratech"
category: "Data Engineering"
subcategory: "System Design"
draft: false
tags: ["data-engineering", "artificial-intelligence", "system-design", "data-pipeline", "data-privacy"]
image: "/images/featured/how-to-design-rag-data-pipelines-and-vector-search-infrastructure.jpg"
imageAlt: "How to Design RAG Data Pipelines and Vector Search Infrastructure"
---

This is a design exercise based on public patterns, framed for interview and architecture discussion.

## The Problem and Requirements

Design the data system behind a retrieval-augmented generation (RAG) application: employees or customers ask questions, the system retrieves relevant passages from a large document corpus, and a language model answers grounded in those passages. The blog has RAG explainers; this is the design exercise — the pipeline and infrastructure decisions that determine whether the answers are right, fresh, permitted, and measurable.

State assumptions: a corpus of hundreds of thousands to millions of documents from several source systems (wikis, tickets, PDFs, shared drives), updates arriving continuously, answers needed in a few seconds end to end, and a hard requirement that retrieval respects document permissions per user. Freshness target: new or changed documents searchable within an hour; permission changes effective within minutes.

## High-Level Architecture

**Ingest.** Connectors watch each source system (webhooks where available, scheduled change detection otherwise) and land raw documents immutably in the lakehouse with metadata: source, ID, version, timestamps, author, and the document's access-control list. Deletions are captured as events, not discovered later.

**Process.** The indexing pipeline transforms raw documents into searchable chunks: parse to text (with OCR and table handling for PDFs), clean, and chunk — split into passages sized for retrieval, with overlap and structure-aware boundaries (headings, sections) rather than blind character cuts. Each chunk carries its document metadata and ACL. An embedding step encodes chunks with the current embedding model version and writes chunk text plus vector plus metadata to the index store. The lakehouse retains the chunk table as the system of record; the vector index is derived and rebuildable.

**Store.** The vector index (a dedicated vector database or a search engine with vector support) holds chunks for approximate nearest neighbor retrieval, with metadata fields for filtering. A keyword index (BM25-style) over the same chunks supports hybrid search, because exact terms — error codes, product names, ticket IDs — are where pure vector search is weakest.

**Serve.** The retrieval service takes the user's query and identity, embeds the query with the same model version as the index, retrieves candidates from vector and keyword search, merges and reranks them, filters by the user's permissions, and returns passages with citations to the generation layer. Every retrieval is logged — query, user, returned chunk IDs, index version — because you cannot evaluate or debug what you did not log.

## Key Design Decisions and Trade-Offs

Chunking is the design decision with the biggest effect on quality, and it is a data engineering decision: chunk size, overlap, and boundary strategy determine what the model can find. Too small and passages lose context; too large and retrieval precision and prompt budget suffer. The design makes chunking a versioned, configurable pipeline stage, evaluated per corpus type — support tickets, policy documents, and code documentation chunk differently.

Embedding versioning is a backfill problem wearing an AI costume. Changing the embedding model invalidates comparability between old and new vectors; you cannot half-migrate an index. The design therefore treats an embedding change exactly like a schema migration: build the new index in shadow from the chunk table, evaluate it against the golden question set, swap atomically, keep the old index for rollback. Teams that "just re-embed in place" ship a silently mixed index and spend weeks blaming the model.

Hybrid search is the third decision: vector-only retrieval misses exact-match queries that users constantly ask. Merging vector and keyword results with a fusion method and an optional reranking model costs latency and complexity, and buys measurable retrieval quality — the evaluation harness, not opinion, should size that trade-off for your corpus.

Freshness versus cost closes the decisions: incremental indexing of changed documents only (detected via source versioning) keeps the index current at proportional cost; full reindexing is reserved for chunking or embedding changes, run as the shadow backfill above.

## Reliability, Quality, Governance, and Cost

Reliability: the retrieval service degrades honestly — if reranking is down, serve fused results; if the vector index is down, serve keyword results; log every degradation so answer quality can be correlated with infrastructure state. The indexing pipeline is a normal platform citizen: checkpointed, idempotent per document version, with lag monitoring against the freshness SLA. Quality is measured by an evaluation harness: a golden set of questions with known relevant documents, scored on retrieval (did the right chunks come back?) separately from generation (did the model use them well?) — separating the two is what makes failures actionable for the data team versus the model team. Governance: ACL enforcement at retrieval time against the platform's synced permission copy, with permission-sync lag monitored as a security metric; query and retrieval logs are themselves sensitive and access-controlled; source deletion propagates to chunks and index with reconciliation proving it. Cost: embedding generation (incremental, cached by content hash so unchanged chunks are never re-embedded), index storage and serving, and the evaluation harness's compute — all attributed per corpus so owners see what their documents cost to keep searchable.

## Failure Modes

A source system's permission model changes shape and the sync maps it wrongly, over-exposing documents — countered by fail-closed mapping (unmapped permissions mean restricted) and periodic access audits comparing index ACLs to source ACLs. A parser regression turns a document class into garbage text that still embeds and retrieves confidently — countered by parse-quality checks (text length, language detection, chunk statistics) gating index publication. The index drifts from the corpus as failed indexing jobs accumulate — countered by reconciliation counts per source between lakehouse chunk tables and the index. A popular query pattern hits an unindexed metadata filter and latency collapses — countered by designing filter fields into the index up front, driven by the query log.

## Lead Versus Principal Depth

A Lead designs the indexing pipeline, chunking strategy, and retrieval service for one corpus and builds the evaluation harness. A Principal designs the retrieval platform across many corpora and products: shared indexing infrastructure with per-corpus configuration, the embedding model governance process (who approves a change, what evaluation bar it must clear), permission architecture across source systems with inconsistent ACL models, and the build-versus-buy decision across vector databases and search platforms as query volume and corpus size scale.

## Related Reading

- [What retrieval-augmented generation is](/blog/what-is-retrieval-augmented-generation/) — the retrieval pattern this infrastructure serves.
- [What large language models are](/blog/what-is-large-language-modelsllm/) — the generation layer grounded by retrieved passages.
- [Data pipeline design](/blog/data-pipeline/) — ingestion and indexing pipeline patterns.
- [Data privacy in practice](/blog/data-privacy/) — permission-aware retrieval and sensitive logs.
- [Data quality basics](/blog/data-quality/) — parse-quality checks that gate index publication.
- [Metadata governance for big data](/blog/metadata-governance-bigdata/) — document metadata and access-control sync.

## Key Takeaways

- Chunking strategy is the biggest quality lever, and it belongs to data engineering.
- An embedding model change is a backfill: shadow-build the new index, evaluate, swap, keep rollback.
- Hybrid search (vector plus keyword) exists because users ask exact-match questions.
- Enforce document permissions at retrieval, sync them like a security pipeline, and fail closed.
- Log every retrieval and evaluate retrieval quality separately from generation quality.

## Resources

- OpenAI — Embeddings guide — https://platform.openai.com/docs/guides/embeddings
- Elasticsearch Documentation — https://www.elastic.co/guide/en/elasticsearch/reference/current/index.html
- pgvector on GitHub — https://github.com/pgvector/pgvector
