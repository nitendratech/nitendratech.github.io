---
title: "What is Chunking in Retrieval-Augmented Generation (RAG)?"
description: "Chunking splits documents into the pieces a RAG system retrieves. Chunk size, overlap and metadata decide much of the answer quality. Here is how."
pubDate: 2028-11-13
author: "nitendratech"
category: "AI & ML Platforms"
subcategory: "RAG"
draft: false
tags: ["artificial-intelligence", "machine-learning", "data-pipeline", "metadata"]
image: "/images/featured/what-is-chunking-in-rag.jpg"
imageAlt: "What is Chunking in Retrieval-Augmented Generation (RAG)?"
---

When a RAG system gives a poor answer, the cause is usually not the language model. It is that retrieval handed the model the wrong pieces of text, and which pieces exist at all is decided by chunking. Chunking is the step that splits your documents into the units that get embedded, indexed, and retrieved. It deserves more attention than it usually gets.

## Why chunk at all?

Two constraints force it:

1. **Retrieval precision.** A 200-page manual contains many topics. Embedding the whole manual produces one average vector that matches nothing well. Small, focused pieces match specific questions precisely.
2. **Context limits.** The pieces retrieved are placed into the model's prompt. A few precise chunks fit; whole documents do not, and even when they fit, irrelevant text dilutes the answer.

So chunking is a trade: small enough to be precise, large enough to keep the meaning self-contained.

## The main strategies

### Fixed-size chunking

Split every N characters or tokens, regardless of content. Simple and predictable, and it routinely cuts sentences, code blocks, and explanations in half. A baseline to start from, rarely the best choice.

### Recursive / separator-based chunking

Split on natural boundaries in order, headings, then paragraphs, then sentences, only going finer when a piece is still too large. This is the common default in popular frameworks because it respects document structure without needing to understand it deeply.

### Structure-aware (semantic) chunking

Use the document's own structure: Markdown headings, HTML sections, PDF outlines, or topic shifts detected by meaning. Chunks align with how the author organized the content, so each chunk is a coherent unit. More work to build; typically the best retrieval quality for manuals, documentation, and knowledge bases.

### Overlap

Adjacent chunks share a slice of text (commonly 10–20% of the chunk size). If an idea spans a boundary, at least one chunk contains it whole. Cheap insurance, almost always worth it.

### Specialized chunking

Some content needs its own rules: code by function or class, tables kept intact (with their headers repeated), Q&A pairs kept together, and very long documents handled hierarchically, chunk summaries indexed alongside detail chunks, so broad questions retrieve summaries and specific ones retrieve detail.

## Choosing a chunk size

There is no universal number, but the reasoning is consistent:

- **Fact-finding content** (FAQs, policy snippets, API references), smaller chunks, roughly 100–300 tokens: the answer is a needle; make needles findable.
- **Explanatory content** (guides, manuals), medium chunks, roughly 300–800 tokens: enough room for a complete explanation.
- **The test that settles it**: take 20 real user questions, run retrieval with two candidate strategies, and count how often the correct chunk lands in the top results. Twenty minutes of measurement beats any rule of thumb, including this one.

Keep chunk size, overlap, and strategy recorded with the index version, retrieval behavior is not reproducible without them.

## Metadata is part of chunking

A chunk without context retrieves worse and verifies worse. Attach to every chunk: the document title, section heading, source identifier, date, and access permissions. A useful trick: prepend the document title and section heading to the chunk text before embedding, the vector then encodes where the piece came from, which measurably improves matching for questions that name the topic.

## Common mistakes

- **Chunking before cleaning**: embedding navigation menus, headers/footers, and boilerplate pollutes the index with near-duplicate junk that out-retrieves real content.
- **Splitting tables and code**: a table row separated from its header is meaningless; treat structured blocks as atomic.
- **One strategy for every source**: FAQs, source code, and legal documents chunk differently; forcing one rule across all three degrades each.
- **Never evaluating**: chunking changes are invisible without a fixed question set to test against. Build the test set first, then tune.

## A Document Example

Take a long policy document with headings, tables, and footnotes. If we split it every five hundred words without looking at the structure, a chunk may start in the middle of a table. The next chunk may hold the table heading but not the rows. Retrieval then returns half an answer, and the model fills the gap with a guess.

A better method is to split by section first. Each heading starts a new chunk. If a section is too long, we split it further at paragraph breaks. Tables stay together where possible, and we keep the document title and section heading with each chunk as metadata.

This is study-level work for me, so I am describing the pattern as I am learning it, not as a system I have shipped. The pattern itself is still clear. The chunk is the unit of retrieval, so the chunk must make sense on its own.

## How We Can Test Chunking

We should not choose chunk size by opinion. We can build a small test set first. Below is a simple method.

- Write twenty real questions that users will ask.
- For each question, note the document and section that holds the answer.
- Run retrieval with one chunking setup and check whether the correct section appears in the top results.
- Change one setting, such as chunk size or overlap, and run the same questions again.

This test tells us whether a change helped. Without it, we are only reading a few answers and hoping they are representative. A few good answers can hide many bad ones.

We also need to test the update path. Documents change. When a policy is revised, old chunks must be removed and new chunks must be indexed. If we skip this step, the system will answer from both versions, and users will not know which answer to trust.

Chunking looks like a small preprocessing step. In practice, it is data engineering work. We parse documents, we clean text, we attach metadata, we version the output, and we test the result. The model gets the attention, but the chunk decides what the model can see.

## Related Reading

- [retrieval-augmented generation](/blog/what-is-retrieval-augmented-generation/) - the full RAG pattern chunking supports.
- [large language models](/blog/what-is-large-language-modelsllm/) - the model that reads the retrieved chunks.
- [artificial intelligence](/blog/artificial-intelligence/) - the wider field in plain words.
- [machine learning](/blog/machine-learning/) - basics behind embeddings and models.
- [data ingestion](/blog/data-ingestion/) - getting documents into the system.
- [metadata in data applications](/blog/metadata-data-applications/) - why chunk metadata matters.

## Key Takeaways

- Chunking decides what retrieval can possibly find; most RAG quality problems are chunking problems in disguise.
- Structure-aware splitting with modest overlap is the reliable default; fixed-size is only a starting point.
- Measure with real questions. A small golden set turns chunking from opinion into engineering.

## Resources

- LangChain text splitters documentation — https://python.langchain.com/docs/concepts/text_splitters/
- LlamaIndex documentation — https://docs.llamaindex.ai/
