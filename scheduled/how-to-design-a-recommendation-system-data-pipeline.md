---
title: "How to Design a Recommendation System Data Pipeline"
description: "Design a recommendation data pipeline: impression logging, point-in-time training data, candidate generation, exploration, and feedback-loop control."
pubDate: 2028-01-31
author: "nitendratech"
category: "Data Engineering"
subcategory: "System Design"
draft: false
tags: ["data-engineering", "machine-learning", "system-design", "data-pipeline", "streaming"]
image: "/images/featured/how-to-design-a-recommendation-system-data-pipeline.jpg"
imageAlt: "How to Design a Recommendation System Data Pipeline"
---

## The Problem and Requirements

Design the data pipeline behind a recommendation system — "users who watched this also watched," product suggestions, a ranked feed. The data platform's responsibilities are specific: collect interaction data faithfully, build training data that reflects what the model actually saw, maintain the item and user features the ranker needs at serving time, and close the loop by logging impressions and outcomes so the next model generation learns from reality rather than from assumptions.

Assume a large catalog (millions of items), a heavy-tailed interaction stream (a small share of items gets most engagement), serving latency measured in tens of milliseconds for the data portion, and model retraining on a daily to weekly cadence with continuous candidate refresh.

## High-Level Architecture

**Ingest.** Interaction events — impressions, clicks, plays, purchases, dismissals — stream in through the same governed event pipeline as the clickstream platform, with one addition that is easy to miss and fatal to omit: impression logging must record what was shown, in what position, by which model version, not only what was clicked. Clicks without impressions are uninterpretable; you cannot distinguish "user disliked it" from "user never saw it."

**Store.** Raw interactions land in the lakehouse. Two derived structures matter most: the item corpus with its metadata and embeddings, and the interaction history aggregated by user and item. Embeddings — vector representations of items and users produced by models — are data products with versions, stored in a vector index for candidate retrieval and in the lakehouse for training.

**Process.** Batch pipelines build training data: join impressions to outcomes within an attribution window, compute labels (engaged or not), and attach point-in-time features — the user and item features as they were at impression time, not as they are today. Streaming pipelines maintain fresh signals: trending items, a user's current session intent, item availability. Candidate generation runs as a data process too: periodic jobs compute item-to-item similarity and per-user candidate sets into serving stores, so the online ranker starts from hundreds of plausible candidates rather than scanning the catalog.

**Serve.** The ranking service pulls the candidate set, the user's stored features from the online feature store, and fresh context, scores with the model, applies business rules (diversity, dedup, policy filters), and logs the final slate with scores. Everything the ranker used is logged — this log is tomorrow's training data.

## Key Design Decisions and Trade-Offs

The first decision is where candidate generation lives. Precomputing candidates in batch is cheap and simple but stale; generating online from a vector index (approximate nearest neighbor over embeddings) is fresh but adds serving infrastructure and tail-latency risk. Most large systems hybridize: batch candidates as the reliable base, online retrieval for freshness-sensitive surfaces, merged before ranking. Design the merge and the fallback — if the vector index is down, batch candidates carry the surface alone.

The second decision is the label definition, which is a data design decision disguised as a modeling one. What counts as positive — a click, thirty seconds of watch time, a purchase — and over what window, determines what the model optimizes and therefore what the product becomes. The pipeline must support multiple label definitions over the same impression log, because the business will revisit this choice; a pipeline that hardcodes one label forces a rebuild for every strategy discussion.

The third decision is exploration data. A ranker trained only on what previous rankers showed learns a narrowing feedback loop. The design should reserve a small, logged slice of traffic for exploration (diverse or randomized slates) so training data covers items the current model would never show; without it, new items starve (the cold-start problem as a data problem) and offline evaluation lies.

## Reliability, Quality, Governance, and Cost

Reliability: serving degrades gracefully — if fresh features fail, rank with stored features; if the ranker fails, fall back to a popular-items slate rather than an empty surface; every degradation is logged so its effect is measurable rather than anecdotal. Quality: monitor impression-to-click joins for completeness (a broken impression logger silently poisons training), embedding index freshness, and feature null rates; run the training pipeline's point-in-time join as a tested platform capability shared with the feature platform, not re-implemented per model. Governance: recommendation data is behavioral data — consent, retention, and the ability to exclude a user's history from training are platform requirements, and policy filters (age-appropriateness, regulatory exclusions) belong in the serving path with audit logs. Cost: embedding computation and vector index serving, plus training data volume, dominate; tier the catalog — full embedding refresh for active items, slower cadence for the long tail.

## Failure Modes

The impression logger drops a fraction of events after an app release; training data now over-weights the surfaces that still log — caught by join-completeness monitoring per surface. A popular item's features go stale and it is recommended after it goes out of stock — the availability signal belongs in the serving path as a hard filter fed by a fresh stream. Feedback loop collapse — recommendations narrow to a few categories — is detected by catalog coverage metrics in the impression log, and countered with exploration and diversity rules. Position bias (items clicked because they were shown first) is handled at training time with position-aware labels or examination modeling; the data design contribution is logging position faithfully, without which no correction is possible.

## Lead Versus Principal Depth

A Lead designs the ingestion, training data, and candidate pipelines with correct impression logging and point-in-time joins. A Principal designs the platform across surfaces and teams: one interaction and impression standard for the company, the shared embedding and candidate infrastructure, cold-start and exploration policy as platform features, and the evaluation data strategy — offline replay, counterfactual evaluation datasets — that lets the organization compare rankers honestly before shipping them.

## Related Reading

- [Machine learning fundamentals](/blog/machine-learning/) — the ranking models this pipeline feeds.
- [Data pipeline design](/blog/data-pipeline/) — batch and streaming patterns for interaction data.
- [Apache Kafka fundamentals](/blog/apache-kafka/) — streaming impressions and clicks into the platform.
- [Data quality basics](/blog/data-quality/) — catching broken logging before it poisons training.
- [Caching fundamentals](/blog/cache/) — serving candidates and features within latency budgets.
- [Data analysis essentials](/blog/data-analysis/) — measuring whether recommendations actually improve.

## Key Takeaways

- Log impressions with position and model version, not just clicks — clicks alone are uninterpretable.
- Training data must reconstruct what the model saw, at the moment it saw it.
- Keep label definitions plural and revisitable; they encode product strategy.
- Reserve logged exploration traffic, or the feedback loop narrows the catalog.
- Degrade gracefully at serving — a popular-items slate beats an empty surface.

## Resources

- TensorFlow Recommenders — https://www.tensorflow.org/recommenders
- Apache Kafka Documentation — https://kafka.apache.org/documentation/
- Feast Documentation — https://docs.feast.dev/
