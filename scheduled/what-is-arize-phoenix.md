---
title: "What is Arize Phoenix?"
description: "What Arize Phoenix is: an open-source, OpenTelemetry-based platform for tracing, evaluating, and debugging large language model applications."
pubDate: 2028-03-13
author: "nitendratech"
category: "AI & ML Platforms"
subcategory: "AI Observability"
draft: false
tags: ["artificial-intelligence", "machine-learning", "logging", "data-quality"]
image: "/images/featured/what-is-arize-phoenix.jpg"
imageAlt: "What is Arize Phoenix?"
---

This is a learning-oriented explainer based on the project's public documentation.

Arize Phoenix is an open-source AI observability platform developed by Arize AI for understanding how large language model applications behave during development and testing. It helps developers inspect what an application actually did during a run — which prompts were sent, which documents were retrieved, which tools were called, and what the model returned — instead of judging the system only by its final answer.

Phoenix is built on OpenTelemetry, the vendor-neutral standard for traces, metrics, and logs. That choice separates instrumentation from storage and visualization. An application can emit OpenTelemetry traces once, and those traces can then be viewed in Phoenix or sent to another compatible system later, rather than being locked into a single proprietary format.

## Why It Matters

Large language model applications are difficult to debug with traditional logging alone. A single request may involve several steps: rewriting a question, embedding it, searching a vector database, reranking documents, calling a large language model, and then calling a tool or a second model. If the final answer is wrong, the cause could be in any step. The retrieved documents may have been irrelevant, the prompt may have omitted important context, or the model may have ignored information that was correctly retrieved.

Without structured tracing, teams are often left reading scattered log lines and reconstructing the sequence manually. Phoenix presents each run as a trace made up of spans. Each span represents one operation, with its inputs, outputs, timing, and metadata attached, so a developer can move from a failed answer down to the specific retrieval or model call that contributed to it.

Observability also matters for evaluation. Improving a system requires more than fixing one example by hand. Developers need to compare versions of a prompt, a retrieval strategy, or a model across representative examples and see whether quality improves overall. Phoenix connects tracing with evaluation workflows so those comparisons are based on recorded behavior rather than impressions.

## How Phoenix Works

### Tracing for Large Language Model Applications

The core of Phoenix is trace inspection. When an application is instrumented, Phoenix records the chain of operations as nested spans. A parent span might represent a full question-and-answer request, while child spans represent embedding generation, vector search, prompt construction, and model completion.

In the user interface, a developer can open a trace, review timing, and inspect each span's attributes — for a model call, the model name, prompt, completion, and token usage when provided; for retrieval, the query and documents returned. This makes intermediate decisions visible instead of treating the application as a black box.

### Retrieval and Retrieval-Augmented Generation Debugging

Phoenix includes specific support for debugging retrieval-augmented generation, commonly shortened to RAG. In a RAG system, answer quality depends heavily on the context supplied to the model. Phoenix allows developers to examine retrieved documents in context, see how they relate to the query and response, and identify patterns such as frequently retrieved but unhelpful documents, or questions for which no relevant document was retrieved.

That visibility helps separate two kinds of failure. If relevant documents were retrieved but the answer is still incorrect, the problem is more likely in prompt design or model reasoning. If relevant documents were never retrieved, the problem is more likely in indexing, chunking, embedding choice, or search configuration. The fixes for those cases are very different, so making the distinction early saves time.

### Evaluation Workflows

Phoenix supports running evaluations on recorded traces and datasets. An evaluation scores an output or intermediate result against a criterion — for example, whether a response is grounded in the retrieved context, whether a retrieved document is relevant to a query, or whether an answer matches an expected reference.

Evaluations can use human labels, programmatic checks, or a large language model acting as a judge. Scores are attached back to traces or dataset examples for filtering and comparison in the same interface, creating a loop: observe a failure, add it to a dataset, make a change, and rerun.

### Embeddings Analysis

Phoenix also provides tools for exploring embeddings, the numerical vector representations used for search, clustering, and classification. Its embeddings views can project high-dimensional vectors into a lower-dimensional visualization and color points by metadata or evaluation results.

This helps spot structure hard to see in a table: clusters that mix topics that should be separate, or regions where retrieval performs poorly. It complements tracing by showing patterns across many examples at once.

### A Notebook-Friendly, Local-First Workflow

A distinctive aspect of Phoenix is its local-first, notebook-friendly workflow. Developers can start Phoenix from a Python environment, including a Jupyter notebook, instrument a small experiment, and view traces in a local interface without first setting up a hosted observability stack.

This lowers the barrier for exploration: a developer testing a prompt or reproducing a failure can capture traces immediately and move between code, data, and the trace view in the same session. Phoenix can also run as a persistent service for shared deployments, but the local experience is central to its design.

## How Phoenix Relates to the Arize Platform

Phoenix is the open-source project from Arize AI. Arize also offers a commercial platform focused on AI observability and evaluation for teams operating models and large language model applications at organizational scale. The two share a common purpose — monitoring, troubleshooting, and evaluating AI systems — but serve different deployment and support needs.

In practical terms, Phoenix is the tool a developer can install and run locally. The commercial platform is positioned for managed, team-wide, and production-scale use.

## Related Reading

- [What retrieval-augmented generation is](/blog/what-is-retrieval-augmented-generation/) — the applications Phoenix helps debug.
- [What large language models are](/blog/what-is-large-language-modelsllm/) — the model calls inside each trace.
- [Log files explained](/blog/log-files/) — why structured traces beat scattered log lines.
- [Data observability in the modern stack](/blog/data-observability-modern-data-tech-stack/) — observability discipline beyond AI systems.
- [Machine learning fundamentals](/blog/machine-learning/) — evaluation thinking for model applications.
- [Data quality basics](/blog/data-quality/) — separating retrieval failures from model failures.

## Key Takeaways

- Arize Phoenix is an open-source AI observability platform from Arize AI, built on OpenTelemetry.
- It records large language model application runs as traces of nested spans, making prompts, retrieval steps, tool calls, and model responses inspectable.
- Its retrieval-augmented generation features help distinguish retrieval failures from prompt or model failures.
- Evaluation scores can be attached to traces and datasets, supporting systematic comparison of prompts, models, and retrieval strategies.
- Embeddings analysis provides a visual way to explore clusters, outliers, and problem areas across many examples.
- Its local-first, notebook-friendly workflow makes it accessible for experimentation, while Arize's commercial platform addresses managed, production-scale needs.

## Resources

- Arize Phoenix Documentation — https://docs.arize.com/phoenix
- OpenTelemetry Documentation — https://opentelemetry.io/docs/
