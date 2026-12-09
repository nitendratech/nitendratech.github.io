---
title: "AI Building Blocks Interview Questions and Answers"
description: "Interview questions and answers on AI building blocks — model serving under a latency budget, vector search, index freshness, RAG evaluation, and training-serving skew."
pubDate: 2027-03-15
author: "nitendratech"
category: "Data Engineering"
subcategory: "System Design"
draft: false
tags: ["artificial-intelligence", "machine-learning", "system-design", "interview-questions", "data-engineering"]
image: "/images/featured/ai-building-blocks-interview-questions.jpg"
imageAlt: "AI Building Blocks Interview Questions and Answers"
---

These interview questions treat AI features as distributed systems rather than isolated models. A strong answer names the latency budget, the data path, the failure mode, and the measurement that proves the design works. The questions below cover serving, retrieval, evaluation, feature consistency, cost control, and safe rollout. They are study-level design answers, so they describe patterns and trade-offs rather than claiming a particular production history. Candidates should adapt each answer to the scale, freshness, and risk limits stated in the interview prompt. For the broader design context, start with [how system design interviews work](/blog/what-is-system-design-and-how-interviews-work/) and then practice applying the same reasoning to AI workloads.

## Interview Questions

**1. How would you design model serving with a 100 ms latency budget?**

**Budget every millisecond first.** The request path includes network time, feature lookup, preprocessing, inference, and postprocessing, so the model cannot consume the entire budget. Keep replicas warm, place them near callers, cache repeated inputs, use bounded dynamic batching, and scale on queue depth and tail latency. Define a timeout and a simpler fallback before launch. The failure mode is a healthy average hiding a poor p99 caused by cold starts or queueing.

**2. How does vector search work, and why use approximate nearest neighbor search?**

**Approximation buys practical scale.** An embedding model converts text or other content into a numeric vector, and the system retrieves vectors closest to the query vector under a chosen distance measure. Exact comparison against every stored vector becomes expensive as the collection grows. Approximate nearest neighbor indexes such as HNSW or IVF search a promising subset instead. The trade-off is recall for latency and cost. The failure mode is tuning for speed while silently dropping the documents the answer needed.

**3. How do you keep a retrieval index fresh and correct?**

**Treat indexing as pipelines.** Each source change should flow through extraction, chunking, embedding, and an idempotent upsert keyed by document and chunk identity. Re-embed changed chunks, propagate deletes, record the embedding model version, and reconcile source counts against index counts. Apply permission filters during retrieval, before content reaches the model. The failure mode is a fast index that serves deleted or restricted material because freshness work ignored correctness.

**4. How do you evaluate a retrieval-augmented generation system?**

**Evaluate retrieval and generation separately.** A golden dataset with known sources measures whether retrieval returns the right passages, while groundedness checks whether the answer stays supported by those passages. Use automated judges for scale and human review to calibrate them. Run the suite as a release gate, then monitor feedback, refusal rate, latency, and sampled production traces. The failure mode is improving fluent answers while retrieval quietly supplies weaker evidence. This distinction matters in any [retrieval-augmented generation design](/blog/what-is-retrieval-augmented-generation/).

**5. What is training-serving skew, and how do you prevent it?**

**Define features exactly once.** Skew occurs when production inputs differ from training inputs in definition, timing, units, defaults, or distribution. Share feature definitions between training and serving, version features with the model, log served values, and compare production distributions with the training baseline. Point-in-time correctness also prevents future information from leaking into training rows. The failure mode is an offline metric that looks excellent because training used data unavailable at prediction time.

**6. When should a design use retrieval instead of fine-tuning?**

**Retrieve facts, tune behavior.** Retrieval suits changing, permissioned, or source-specific knowledge because teams can update documents and cite evidence without retraining. Fine-tuning suits stable tone, format, classification behavior, or a narrow task pattern. Many systems combine both, but each added layer creates evaluation and maintenance work. The failure mode is fine-tuning private or fast-changing facts into weights, where correction, deletion, and provenance become difficult to prove.

**7. How would you choose chunk size for document retrieval?**

**Match chunks to questions.** Small chunks improve precision and reduce irrelevant context, but they can sever definitions, tables, and qualifications from the passage that needs them. Large chunks preserve context while diluting similarity and consuming more prompt space. Preserve headings and metadata, test several sizes against a golden question set, and consider parent-child retrieval. The failure mode is choosing a universal token count without measuring retrieval quality on representative documents.

**8. How do you prevent restricted documents from leaking through an AI assistant?**

**Authorize before retrieval completes.** Identity and access rules must constrain the candidate set, not merely hide citations after generation. Store permission metadata with chunks, enforce tenant and group filters in the search layer, and test with users who should receive no result. Audit retrieved document identifiers for each answer. The failure mode is post-filtering generated text after restricted content has already influenced the response or entered logs.

**9. How would you control inference cost without damaging quality?**

**Route work by difficulty.** Cache stable answers, trim retrieved context, batch offline jobs, select smaller models for simple requests, and reserve larger models for ambiguous or high-value tasks. Measure cost per successful task rather than cost per token alone, because retries and poor answers also consume budget. Set per-tenant quotas and alerts. The failure mode is saving tokens while increasing escalations, latency, or user correction work.

**10. How do you roll out a new model or prompt safely?**

**Canary with rollback ready.** Version the model, prompt, embedding model, index, and feature definitions as one release unit. Run offline evaluation, shadow traffic where appropriate, then a small canary with quality, latency, cost, and error thresholds. Keep the previous version deployable and define who can stop the rollout. The failure mode is changing the prompt and index together, then lacking evidence about which change caused a regression.

**11. What belongs in an online feature store, and what does not?**

**Serve only decision-time features.** An online store should provide low-latency, versioned features that the model needs during a request, with freshness timestamps and consistent defaults. Historical training data belongs in the offline store, joined point-in-time correctly for training. Expensive aggregates should be precomputed when request-time calculation threatens the budget. The failure mode is rebuilding features differently online, which creates skew even when each implementation looks reasonable alone.

**12. How would you handle a model provider outage or severe slowdown?**

**Degrade deliberately, not accidentally.** Set strict timeouts, limit retries, open a circuit breaker, and route to a secondary model, cached answer, rules-based path, or a clear unavailable response according to risk. Queue work that can wait and shed optional enrichment first. Protect downstream systems from retry storms. The failure mode is every caller retrying at once, turning a provider slowdown into a self-inflicted outage.

**13. How do you monitor an AI feature after launch?**

**Monitor outcomes, not just uptime.** Track latency percentiles, error rate, token and infrastructure cost, retrieval hit quality, groundedness samples, user feedback, escalation rate, and input distribution drift. Segment results by tenant, use case, model version, and prompt version so averages do not hide a broken cohort. Feed confirmed failures into the evaluation set. The failure mode is a green availability dashboard while answer quality deteriorates for one important group.

**14. How would you design guardrails for generated answers?**

**Layer controls by risk.** Validate inputs, restrict tools and data access, require citations for factual answers, check outputs against policy and schema rules, and route uncertain or high-impact cases to a person. Guardrails should fail closed where an unsafe answer costs more than no answer. Log decisions without retaining unnecessary sensitive content. The failure mode is relying on a prompt instruction as the only control for authorization, safety, or format.

## Related Reading

- [Large language models explained](/blog/what-is-large-language-modelsllm/) — the model layer that retrieval and serving systems support.
- [Machine learning and why it matters](/blog/machine-learning/) — the broader discipline behind training, evaluation, and deployment.
- [Caching and CDNs for system design](/blog/caching-and-cdns-for-system-design/) — caching patterns that also apply to repeated inference requests.
- [Data observability in the modern data stack](/blog/data-observability-modern-data-tech-stack/) — monitoring principles for the pipelines behind AI features.

## Key Takeaways

- A credible AI design states its latency, freshness, quality, and cost budgets before selecting a model.
- Retrieval quality, permission enforcement, and evaluation deserve the same engineering attention as generation.
- Feature consistency, versioned releases, and deliberate fallbacks prevent the most common production failures.
- Monitoring must connect system health with answer quality and user outcomes, not stop at availability.

## Resources

- vLLM documentation — https://docs.vllm.ai/
- NVIDIA Triton Inference Server documentation — https://docs.nvidia.com/deeplearning/triton-inference-server/
- MLflow documentation — https://mlflow.org/docs/latest/
- FAISS documentation — https://faiss.ai/
