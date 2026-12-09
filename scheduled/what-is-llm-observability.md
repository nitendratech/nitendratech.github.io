---
title: "What is LLM Observability?"
description: "LLM observability explained for data engineers: traces and spans, prompt and completion capture, token and cost tracking, feedback, and evaluation scores."
pubDate: 2028-04-12
author: "nitendratech"
category: "AI & ML Platforms"
subcategory: "AI Observability"
draft: false
tags: ["artificial-intelligence", "machine-learning", "logging", "data-quality"]
image: "/images/featured/what-is-llm-observability.jpg"
imageAlt: "What is LLM Observability?"
---

## What is LLM Observability?

LLM observability is the practice of recording, inspecting, and analysing what happens inside an application that uses a large language model. It covers the full request: the input prompt, any retrieved context, the model that was called, its settings, the generated completion, token usage, latency, errors, and any later user feedback or evaluation score attached to that request.

The goal is practical. When an answer is wrong, slow, expensive, or unsafe, a team needs enough recorded detail to understand why it happened and whether a change fixed it. Without that record, debugging becomes guesswork based on a few example prompts.

## Why It Matters

A language model call is not like a normal function call. The same prompt can produce different outputs, the input and output are unstructured text, and quality is often a matter of judgement rather than a simple pass or fail. A system can return a successful HTTP response while still giving a misleading, incomplete, or off-topic answer.

That gap matters in production. Product teams need to know which prompts users actually send, which responses they accept or reject, and how changes to a prompt, model, or retrieval step affect quality over time. Platform and engineering teams also need to track token usage and latency, because those drive both cost and user experience. LLM observability brings the content, the operational metrics, and the quality signals together in one place.

## Why Traditional APM and Logging Are Not Enough

Traditional application performance monitoring is good at tracking requests, errors, database calls, and service latency. It was designed for deterministic software where the same input should produce the same output and where a status code tells you most of what you need to know.

LLM applications break those assumptions in three main ways. First, they are non-deterministic: sampling settings mean repeated calls can differ, so a single log line saying a call succeeded says little about quality. Second, the important information is the content itself — the prompt, the retrieved documents, and the completion — which generic logs either omit, truncate, or store without structure for review and search. Third, usage is measured in tokens, not just requests, so cost and limits cannot be understood from request counts alone.

General logging can still be part of the setup, but on its own it does not provide linked traces across chained model calls, prompt versioning, evaluation scores, or feedback tied to a specific generation.

## How It Works

### Traces and spans

Observability for LLM applications is usually organised around traces. A trace represents one end-to-end operation, such as answering one user question. Inside a trace, spans represent individual steps: a retrieval query, an embedding call, a model generation, a tool call, or a post-processing step. Each span records its start and end time, its inputs and outputs, and metadata such as the model name and parameters. This structure makes it possible to see where time was spent and which step introduced a problem.

### Capturing prompts and completions

For each generation, the platform records the prompt as it was actually sent — including system instructions, conversation history, and retrieved context — together with the completion that came back. Storing the exact prompt matters because small template changes can change behaviour. It also allows a failing case to be replayed or added to a test dataset later. Because prompts and completions can contain sensitive user data, teams need clear retention, redaction, and access rules before they capture content in production.

### Token and cost tracking

Each model call reports how many input and output tokens it used. An observability platform aggregates that usage by trace, user, feature, model, and time period, and can associate it with cost based on the model's pricing configuration. This helps teams spot unexpectedly long prompts, runaway loops that call a model repeatedly, and features where a cheaper model or a shorter context might be sufficient.

### User feedback and evaluation scores

Content and metrics alone do not say whether an answer was good. Platforms therefore allow scores to be attached to a trace or generation. Scores can come from users, for example a thumbs-up or thumbs-down or a correction; from human reviewers who label examples; or from automated evaluation, including rules, another model acting as a judge, or offline checks against a dataset. Over time, those scores let a team compare prompt versions, model versions, and releases using evidence rather than anecdotes.

## Common Platform Capabilities

A typical LLM observability platform provides tracing for chains and agents, a searchable view of prompts and completions, dashboards for latency, token usage and cost, prompt management with versions, datasets built from real traces, and evaluation tools for scoring outputs. Many also offer session and user views, so several related traces from one conversation can be reviewed together.

Langfuse is one example of an open-source platform in this category. According to its documentation, it provides tracing, prompt management, evaluation, and metrics for LLM applications, and it can be used with different models and frameworks through its integrations and APIs. Other platforms offer a similar core set of ideas, even when their deployment and product focus differ.

In practice, getting value does not require using every feature at once. A sensible starting point is to trace every production request, record model and token metadata, capture user feedback where the product already collects it, and review a small sample of traces regularly. Evaluation and prompt management become more important as the application and team grow.

## Related Reading

- [large language models](/blog/what-is-large-language-modelsllm/) — the systems being observed.
- [retrieval-augmented generation](/blog/what-is-retrieval-augmented-generation/) — a common architecture that needs tracing.
- [log files](/blog/log-files/) — the foundation observability builds on.
- [log levels](/blog/log-levels/) — severity signals in application telemetry.
- [data observability](/blog/data-observability-modern-data-tech-stack/) — the pipeline counterpart to LLM observability.
- [machine learning](/blog/machine-learning/) — the discipline behind evaluation scores.

## Key Takeaways

- LLM observability records prompts, completions, model settings, latency, token usage, and quality scores for each request.
- Traditional APM shows that a call succeeded, but not whether the generated answer was correct or useful.
- Traces and spans link retrieval, model calls, and tool calls into one end-to-end view that can be debugged.
- Token and cost tracking makes usage visible by feature, user, and model.
- User feedback and evaluation scores turn individual examples into a way to compare changes over time.
- Prompt and completion data can be sensitive, so retention and access controls should be decided before production capture begins.

## Resources

- Langfuse Documentation — https://langfuse.com/docs
- OpenTelemetry Documentation — https://opentelemetry.io/docs/
