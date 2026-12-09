---
title: "How to Design an Experimentation Data Platform for A/B Testing"
description: "Design an experimentation data platform for A/B testing: deterministic assignment, exposure logging, metrics, SRM checks, and trustworthy results."
pubDate: 2028-02-07
author: "nitendratech"
category: "Data Engineering"
subcategory: "System Design"
draft: false
tags: ["data-engineering", "data-analytics", "system-design", "data-quality"]
image: "/images/featured/how-to-design-an-experimentation-data-platform-for-ab-testing.jpg"
imageAlt: "How to Design an Experimentation Data Platform for A/B Testing"
---

## The Problem and Requirements

Design the data platform behind a product experimentation program: hundreds of A/B tests a year, run by many teams, whose results drive ship-or-kill decisions. The data engineering challenge is trust. If assignment is biased, exposure is mislogged, or metrics are joined incorrectly, the platform produces confident, wrong answers — worse than no platform. Requirements: deterministic, consistent assignment of users to variants; complete logging of assignments and exposures; metric computation that joins outcomes only to genuinely exposed users; and guardrails that catch broken experiments early.

Assume a large-scale consumer product with web and mobile traffic, a shared metrics layer for outcome definitions, and experiment lifecycles from a day to several weeks.

## High-Level Architecture

**Configure.** An experiment registry holds each experiment's definition: variants, allocation percentages, targeting rules, start and end, owner, and primary and guardrail metrics. The registry is the source of truth that both assignment and analysis read from, and it is versioned — changing allocation mid-flight is a new version, because analysis must know what was true at any moment.

**Assign.** Assignment is a deterministic hash of the experiment ID plus the unit ID (user, device, account) mapped into allocation buckets. Consistent hashing gives the properties the design needs: the same unit always lands in the same variant, allocation can ramp without reshuffling existing users, and assignment can be computed identically in the client, the server, or a batch job without a lookup service. Layers and mutual-exclusion groups prevent interfering experiments from colliding on the same users when that matters.

**Log.** Two logs are the platform's foundation. The assignment log records which variant each unit was assigned. The exposure log records when a unit actually encountered the experiment — the feature was rendered, the new flow was entered. Analysis runs on exposure, not assignment, because assigned-but-never-exposed users dilute effects and can bias results when exposure correlates with behavior. Both logs stream into the lakehouse with the same event discipline as any clickstream: stable IDs, client and server timestamps, deduplication.

**Analyze.** Batch jobs join exposures to outcome events and metrics, compute per-variant aggregates, and run the statistical layer: effect sizes with confidence intervals or Bayesian posteriors, sequential-testing corrections for teams that peek at results daily, and variance-reduction techniques such as CUPED, which uses pre-experiment behavior to sharpen estimates. Sample ratio mismatch (SRM) checks compare actual allocation against configured allocation and flag the experiment as untrustworthy when they diverge — the single most valuable automated check in the system.

## Key Design Decisions and Trade-Offs

Unit of randomization versus unit of analysis is the classic trap. Randomizing by user but analyzing by session inflates significance; randomizing by account but analyzing by user breaks independence. The design must carry the unit through every layer and make mismatches hard. Cluster randomization (by team, geography, or social graph) is needed when treatment spills over between users — marketplace and social experiments often cannot randomize individuals honestly.

A second decision is centralized versus federated analysis. A central platform team computing every experiment's results ensures consistent statistics but becomes a bottleneck; self-serve computation on governed inputs scales but risks statistical misuse. The workable design centralizes the hard parts — assignment, logging, SRM, the stats engine, metric definitions from the shared metrics layer — and lets teams configure and read results self-serve.

A third decision is precomputation versus on-the-fly analysis. Daily precomputed results for configured metrics keep dashboards fast and consistent; ad hoc slicing (by country, by platform) can be computed on demand from the exposure-joined event data, which must therefore be retained in queryable detail for the experiment's life plus an analysis window.

## Reliability, Quality, Governance, and Cost

Reliability: assignment must be available wherever the product is — the hash function ships in SDKs with the registry configuration cached locally, so assignment never depends on a synchronous service call at page load. Logging pipelines inherit the clickstream platform's durability requirements. Quality is the product: SRM checks, exposure-rate monitoring, assignment-versus-exposure reconciliation, and automated detection of instrumentation breaks (an experiment whose exposure events stop mid-flight). Governance: a registry with owners and review for experiments touching pricing, ranking, or sensitive surfaces; retention limits on user-level experiment data; and a decision log linking results to the ship decision, so the organization learns which kinds of experiments actually pay off. Cost is dominated by exposure-joined event retention and daily analysis compute; both are modest compared to the cost of one wrong ship decision at scale.

## Failure Modes

A buggy SDK assigns everyone to control but logs treatment exposure — SRM and assignment/exposure reconciliation catch the divergence. Allocation is changed mid-flight and early users are reshuffled — prevented by versioned configuration and stable hashing. A guardrail metric (latency, error rate, revenue per user) craters while the primary metric improves — automated guardrail alerting with auto-pause for severe breaches is the control. Peeking inflates false positives across the org — addressed by sequential methods and by reporting discipline in the results UI, which should show the corrected intervals by default.

## Lead Versus Principal Depth

A Lead designs assignment, logging, and the analysis pipeline with correct statistics plumbing. A Principal designs the experimentation program's architecture across products: shared versus per-product platforms, the interplay with the metrics layer and feature flag systems, experimentation in interference-heavy domains (marketplaces, ads), and the organizational standards that decide which decisions require experimental evidence at all.

## Related Reading

- [Data analysis essentials](/blog/data-analysis/) — the measurement discipline experiments depend on.
- [Data quality basics](/blog/data-quality/) — detecting broken instrumentation early.
- [Data pipeline design](/blog/data-pipeline/) — moving exposure and outcome events reliably.
- [Machine learning fundamentals](/blog/machine-learning/) — where experimentation meets model evaluation.
- [Data engineering fundamentals](/blog/data-engineering/) — platform patterns behind the design.
- [How system design interviews work](/blog/what-is-system-design-and-how-interviews-work/) — presenting trust and correctness trade-offs.

## Key Takeaways

- Trust is the product: assignment, exposure logging, and SRM checks matter more than dashboards.
- Analyze exposure, not assignment — and carry the randomization unit through every layer.
- Deterministic consistent hashing makes assignment identical everywhere, with no runtime dependency.
- Centralize the statistically hard parts; let teams self-serve configuration and results.
- Automate guardrails and the decision log, so experiments compound into organizational learning.

## Resources

- GrowthBook Documentation — https://docs.growthbook.io/
- Apache Kafka Documentation — https://kafka.apache.org/documentation/
