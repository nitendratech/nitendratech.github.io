---
title: "Design ChatGPT and AI Assistant Systems"
description: "Design an AI assistant system: LLM serving, conversation state, retrieval for grounded answers, streaming, rate limiting, and evaluation pipelines."
pubDate: 2027-07-26
author: "nitendratech"
category: "Data Engineering"
subcategory: "System Design"
draft: false
tags: ["system-design", "artificial-intelligence", "machine-learning", "distributed-systems", "caching"]
image: "/images/featured/design-chatgpt-ai-assistant-systems.jpg"
imageAlt: "Design ChatGPT and AI Assistant Systems"
---

## What Is an AI Assistant System?

An AI assistant is a chat interface in front of a large language model, plus everything that makes the model useful and safe: conversation memory, retrieval of facts the model does not know, streaming so the user sees words as they are generated, and guardrails that keep cost and abuse under control. The model is one component. The system is everything around it.

For a data engineer, this is a streaming service with a retrieval pipeline attached: one user message becomes a context assembly job, a model call, and a token stream back. The offline path is a data platform — documents chunked, embedded, and indexed; conversations logged; evaluations run over the logs. If you can design a streaming pipeline with a feature store, you can design the offline half; this post covers the online half too.

## Model Serving: The Hot Path

**Definition:** Model serving is the infrastructure that takes a prompt, runs it through the model, and returns generated tokens. For a large language model, this is a GPU-bound, latency-sensitive service with unusual cost characteristics.

The serving layer has three decisions that matter:

**Batching.** A GPU is wasted on one request at a time, so serving systems use **continuous batching**: new requests join a running batch as soon as a slot frees up, instead of waiting for the whole batch to finish. This is what makes serving many concurrent users affordable; the trade-off is latency variance, since a request's latency depends on who else is in the batch.

**State.** Each request carries a key-value (KV) cache — the model's attention state for the tokens seen so far. It is large and grows with context length and concurrency, so serving systems manage it with paging (independently allocatable cache blocks) and prefix caching (reusing cached state for requests sharing a prompt prefix, like a common system prompt).

**Routing and fallbacks.** Not every request needs the biggest model: a router sends simple requests to a smaller, cheaper model and hard ones to the flagship. If the primary model is overloaded, requests degrade to a smaller model or a queue rather than failing — a slow answer beats an error page.

**Data engineering example:** Serving is a stream-processing problem with a GPU in the middle. Requests arrive on a queue, are batched by a scheduler, and produce a token stream. The same backpressure thinking applies as in Kafka: when the queue grows faster than the GPUs drain it, you slow admission, shed load, or scale out — you do not let the queue grow until the system falls over.

**The trade-off to say out loud:** "Continuous batching buys throughput at the cost of latency variance, and the KV cache is the real memory budget — I size the fleet by cache, not just by model weights."

## Conversation State and Memory

**Definition:** Conversation state is everything the assistant remembers about the current conversation — and, over longer horizons, about the user. The model is stateless — it knows only what is in the prompt — so memory is a storage and retrieval problem, not a model property.

There are three layers:

**Short-term memory** is the conversation history in the current session — the messages so far, in order. It is small, read on every turn, and lives in a fast store (Redis, or a database row per conversation). The practical problem is context length: a long conversation does not fit in the prompt, so old turns must be summarized or truncated — summarization is itself a model call, run asynchronously as the conversation grows.

**Long-term memory** is what the assistant remembers across sessions — preferences, facts the user stated, prior tasks — stored as structured records or embeddings in a vector store, and retrieved selectively: only the memories relevant to the current message, never a dump of everything into the prompt.

**Session handling** is the plumbing: a conversation ID and user ID mapped to the current state in a store. The serving fleet stays stateless — any instance can handle any turn, because state lives in the store, not the instance.

**The trade-off to say out loud:** "Memory trades context quality against prompt cost. Every token of history you include costs money and latency, so I summarize aggressively and retrieve selectively instead of replaying the whole conversation."

## Retrieval: Grounding Answers in Your Data

**Definition:** Retrieval-Augmented Generation (RAG) is the pattern of fetching relevant documents before generating an answer, so the model answers from your data instead of from its training. It is the component that turns a generic chatbot into an assistant that knows your product, your docs, or your codebase.

The retrieval pipeline has four stages:

1. **Ingest.** Documents are loaded from their sources (docs, wikis, tickets, code), cleaned, and split into chunks. Chunk size is a design decision: too large and the retrieved text is mostly irrelevant; too small and the answer loses context.
2. **Embed and index.** Each chunk is converted to a vector embedding and stored in a vector index, alongside metadata (source, date, permissions) for filtering. The index is usually an approximate nearest-neighbour structure — exact search is too slow at scale.
3. **Retrieve.** At query time, the user's message is embedded the same way, the index returns the nearest chunks, and a reranker reorders them by relevance to the actual question. Permission filtering happens here: a document the user may not see must never be retrieved, because the model will happily quote it.
4. **Generate.** The top chunks are placed in the prompt with the question, and the model answers from them. If the chunks do not contain the answer, the system should say so — a grounded "I don't know" beats a confident hallucination.

**Data engineering example:** The retrieval pipeline is an ETL job. Sources change, so ingestion is incremental — a crawler or a change feed picks up new and updated documents, and stale chunks are deleted. The vector index is a derived table that must be rebuilt or updated when its source changes, exactly like any other materialized view. Index freshness is a data-quality SLA: how stale may the retrieved answers be?

**The trade-off to say out loud:** "Retrieval trades answer quality against latency and cost. More chunks retrieved means better grounding and a longer, slower, more expensive prompt — so I retrieve few, rerank hard, and filter by permission before the model ever sees them."

## Streaming Responses

**Definition:** Streaming is sending the generated tokens to the user as they are produced, instead of waiting for the whole answer. It is a user-experience decision with architectural consequences.

The client opens a long-lived connection (server-sent events or a WebSocket) and the server pushes each token as it arrives. The benefit is perceived latency: the user sees the first words in a fraction of a second, even if the full answer takes ten. The costs are connection management — many open connections per server, with heartbeats and reconnects — and the fact that a streamed response cannot be retried cleanly: if the connection drops mid-answer, the client has a partial answer and must decide whether to resume or restart.

Streaming also changes the metric that matters — time-to-first-token, not total latency — and error handling: an error halfway through is a partial answer, not a failed request, so the client must show it gracefully.

**The trade-off to say out loud:** "Streaming buys perceived speed and costs connection state and partial-failure handling. I stream because the first token matters more to the user than the last one."

## Rate Limiting and Abuse Handling

**Definition:** Rate limiting caps how much a client can use, and abuse handling is the set of defences against clients who try to use the system in ways it was not built for — prompt injection, resource exhaustion, and content-policy violations.

The limits are layered: per-user limits (requests and tokens per minute), per-tier limits (free users get less than paying users), and global limits (the fleet's total capacity). The standard algorithm is a token bucket — each user has a bucket that refills at a fixed rate, and each request spends tokens. When the bucket is empty, the request waits or is rejected with a clear error and a retry-after hint.

Abuse handling has three parts. **Input filtering** screens prompts for injection attempts and policy violations before the model sees them. **Output filtering** screens generated text before it reaches the user. **Cost controls** cap the damage a single user can do: a maximum context length, a maximum number of tokens per response, and a circuit breaker that sheds load when the fleet is saturated. A user who sends a million-token prompt should hit a limit, not a GPU.

**The trade-off to say out loud:** "Rate limits trade fairness against simplicity. A single global limit is easy and unfair; per-user buckets with tiers are fair and need a store, a refill job, and a policy for what happens when the bucket is empty."

## Evaluation: Proving the Assistant Works

**Definition:** Evaluation is the system that measures whether the assistant's answers are good, using data rather than vibes. Without it, every change to the model, the prompt, or the retrieval pipeline is a guess.

The evaluation system has three parts:

**Golden datasets** — a set of questions with known-good answers, covering the tasks the assistant must handle — curated by humans and versioned like code, because an evaluation is only as good as its dataset.

**Metrics** — for grounded answers, the checks are groundedness (is every claim supported by a retrieved document?), faithfulness (does the answer contradict the source?), and relevance (does it answer the question asked?). Automated judges — a second model scoring the answer — scale this, but must be calibrated against human judgement on a sample, or they drift.

**Gates** — evaluation runs in CI/CD. A change to the prompt, the chunking, or the model version must pass the golden dataset before it ships. A regression in groundedness blocks the deploy, the same way a failing test blocks a code release. Production traffic is also sampled and evaluated continuously, so a slow degradation is caught before users complain.

**Data engineering example:** Evaluation is a batch pipeline over conversation logs. Raw conversations land in the lakehouse, a sampling job picks a representative subset, the judge scores them, and the results land in a metrics table with a dashboard and alerts. This is the same log → transform → measure → alert pattern as any observability pipeline.

**The trade-off to say out loud:** "Automated evaluation buys scale at the cost of judgement quality, so I calibrate the judge against humans and gate deploys on the metrics that matter — groundedness first, fluency last."

## Putting It Together: The Architecture

A clean AI assistant system has these components:

- **API gateway** — authentication, rate limiting, request routing. Stateless.
- **Conversation service** — session state, history storage, summarization. Owns the conversation ID and the short-term memory store.
- **Retrieval service** — the vector index, the reranker, and permission filtering. Reads from the index the ingestion pipeline maintains.
- **Model serving fleet** — GPU instances with continuous batching and KV-cache management. The most expensive component, so it is the one you scale most carefully.
- **Ingestion pipeline** — chunking, embedding, and indexing of source documents, run incrementally.
- **Evaluation pipeline** — golden datasets, automated judging, CI/CD gates, and production sampling.
- **Guardrail service** — input and output filtering, cost controls, and abuse detection.


## Common Mistakes

- **Treating the model as the system.** The model is one component. The interview is about the state, retrieval, streaming, limits, and evaluation around it — that is where the design lives.
- **Retrieving without permission filtering.** If the retriever can fetch a document the user may not see, the model will quote it. Filter at retrieval time, not after generation.
- **Ignoring the KV cache.** People size the fleet by model weights and forget the cache, which grows with context length and concurrency and is usually the real memory budget.
- **Shipping prompt changes without evaluation.** A prompt is code. If you would not ship an untested code change, do not ship an untested prompt change.

## Related Reading

- [What Are Large Language Models?](/blog/what-is-large-language-modelsllm/) — the model layer this system serves.
- [What Is Retrieval-Augmented Generation?](/blog/what-is-retrieval-augmented-generation/) — grounding answers in retrieved data.
- [Machine Learning](/blog/machine-learning/) — foundations behind model serving.
- [Traffic Management: DNS, Load Balancers, and Rate Limiters](/blog/traffic-management-dns-load-balancers-rate-limiters/) — rate limiting expensive inference.
- [Caching and CDNs for System Design](/blog/caching-and-cdns-for-system-design/) — caching repeated prompts and responses.
- [Data Pipeline](/blog/data-pipeline/) — pipelines for evaluation and feedback data.

## Key Takeaways

- An assistant is a system around a model: state, retrieval, streaming, limits, evaluation.
- Continuous batching and KV-cache management are the two serving decisions that drive cost.
- Memory is a storage problem: short-term history, summarization, and selective long-term retrieval.
- Retrieval grounds answers; its failure modes are staleness, irrelevance, and permission leaks.
- Streaming optimizes time-to-first-token and needs partial-failure handling.
- Rate limits and abuse handling are layered: per-user buckets, tiers, and global circuit breakers.
- Evaluation is a pipeline: golden datasets, automated judging calibrated against humans, CI/CD gates.

## Resources

- Designing Data-Intensive Applications, Martin Kleppmann — https://dataintensive.net/
- vLLM documentation — https://docs.vllm.ai/
- LangChain documentation — https://python.langchain.com/docs/
- Apache Kafka documentation — https://kafka.apache.org/documentation/
- MLflow documentation — https://mlflow.org/docs/latest/
- OpenAI Evals — https://github.com/openai/evals
- OWASP Top 10 for LLM Applications — https://owasp.org/www-project-top-10-for-large-language-model-applications/
