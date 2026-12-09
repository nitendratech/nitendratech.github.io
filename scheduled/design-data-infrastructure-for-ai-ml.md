---
title: "Design Data Infrastructure for AI/ML"
description: "Design data infrastructure for AI and ML: ingestion, feature stores, training pipelines, model registries, offline-online consistency, and monitoring."
pubDate: 2027-07-28
author: "nitendratech"
category: "Data Engineering"
subcategory: "System Design"
draft: false
tags: ["system-design", "machine-learning", "data-pipeline", "data-engineering", "artificial-intelligence"]
image: "/images/featured/design-data-infrastructure-for-ai-ml.jpg"
imageAlt: "Design Data Infrastructure for AI/ML"
---

## What Is Data Infrastructure for AI/ML?

Data infrastructure for AI/ML is the platform that turns raw data into trained, deployed, monitored models. It has two halves that must agree with each other: the **offline world** (lakes, warehouses, batch training) and the **online world** (feature serving, real-time inference, live monitoring). The central design problem is that these two worlds compute the same features in different ways, at different speeds, on different data — and if they disagree, the model behaves differently in production than it did in training.

For a data engineer, this is home territory: ingestion is ETL, the feature store is a cache with a contract, training is a batch job, the model registry is a versioned artifact store, and drift monitoring is a data-quality pipeline. The interview skill is assembling those familiar parts into a system that serves models correctly and can prove it.

## Ingestion: Feeding Training and Serving

**Definition:** Ingestion is getting data from its sources into the platform, in the shape and at the freshness that training and serving each need. Training wants complete, historical, correct data; serving wants fresh, low-latency, point-in-time-correct data. One ingestion layer must satisfy both.

Sources are the usual ones: transactional databases (via change data capture), event streams (Kafka), files (S3), third-party feeds. Ingestion lands them in a **bronze zone** — raw, immutable, source timestamps preserved — then transforms them into a **silver zone** of cleaned, typed, deduplicated records. Bronze matters more here than in a normal warehouse, because training data must be reproducible: retraining in six months needs the same data as the first run, and only an immutable raw layer guarantees that.

**Point-in-time correctness** is the subtle requirement: a training row must contain feature values as they were at the moment of the example, not as they are now. If a balance changed after the example's timestamp, using the current balance leaks future information into training. The ingestion layer must therefore keep history — every feature value with its effective timestamp, so a training query can ask "what was this feature at time T?"

**Data engineering example:** A lakehouse with Delta Lake gives you this almost for free: bronze tables are append-only, silver tables carry `valid_from` and `valid_to` timestamps, and time travel reads the table as it was at any point. A Spark job building training data joins events to features on `event_time between valid_from and valid_to` — a temporal join that is the whole point of the design.

**The trade-off to say out loud:** "Ingestion trades freshness against reproducibility. Serving needs fresh data now; training needs the exact data as it was then. I keep an immutable raw layer and versioned features so both are true at once."

## Feature Stores: One Definition, Two Paths

**Definition:** A feature store is the component that defines, computes, stores, and serves the features a model uses. Its job is to make the feature a model trains on identical to the feature it is served in production.

The feature store has two stores inside it:

- **The offline store** is the lakehouse: feature values computed in batch, with full history, used for training and backtesting. It is optimized for large scans and temporal queries.
- **The online store** is a low-latency key-value store (Redis, DynamoDB): the latest value of each feature, keyed by entity ID, used for real-time inference. It is optimized for point lookups in milliseconds.

The hard part is **keeping them consistent**. The standard approach is to define each feature once — as code, in a feature definition — and compute it through two paths that share that definition: a batch job that writes the offline store, and a streaming job that writes the online store. If the two paths are written separately, they will drift. If they share the definition, they can still drift on edge cases (late data, different null handling), which is why the platform must compare them.

**Data engineering example:** Take "purchases in the last 7 days," defined once in SQL or Python. The batch path is a Spark job computing it nightly from silver tables into the offline store; the streaming path is a Structured Streaming job reading the same Kafka events and maintaining the same 7-day window into the online store. A daily job samples entities and compares the two values — a mismatch is a data-quality alert, not a silent error.

**The trade-off to say out loud:** "A feature store trades a second system to maintain against the alternative — training-serving skew, which is a silent correctness bug that no dashboard catches. The store is worth it the moment a model serves real users."

## Training Pipelines: From Data to a Model Artifact

**Definition:** A training pipeline is the orchestrated job that takes a dataset, trains a model, evaluates it, and produces a versioned artifact. It is a batch pipeline with a model at the end.

The pipeline has five stages: **data selection** (a temporal join over the offline feature store, with point-in-time correctness), **preprocessing** (the same transformations serving will apply — scaling, encoding, imputation — sharing code with serving, or the model sees different inputs in production), **training** (Spark for preparation, GPU instances for the model), **evaluation** (scored on a held-out set and compared against the production model — a champion/challenger test), and **packaging** (model, preprocessing code, and metadata to the registry).

Orchestration is Airflow or Dagster: the pipeline runs on a schedule or a trigger (new data, detected drift), and every run is logged with its inputs — dataset version, code version, hyperparameters — so any model can be reproduced from its run record.

**Data engineering example:** A Spark job preparing the training set is the same job you would write for any large aggregation — the difference is that the output is a dataset with a schema contract, and the consumer is a training step rather than a BI tool. Reproducibility is the same discipline as reprocessing history: versioned inputs, deterministic transforms, a run log.

**The trade-off to say out loud:** "Training trades compute cost against model freshness. Retraining nightly is expensive; retraining monthly lets the model go stale. I retrain on a trigger — new data volume or detected drift — rather than on a fixed calendar."

## The Model Registry: Versioning What You Ship

**Definition:** A model registry is the versioned store for trained models, with their metadata, lineage, and lifecycle state. It answers the questions "which model is in production, what data trained it, and how do I roll it back?"

Each registered model carries the artifact, the dataset and code versions that produced it, the evaluation metrics, and a lifecycle stage — staging, production, or archived. Promotion to production is a deliberate, reviewable action, not an automatic side effect of training; rollback is one step — point serving at the previous version.

The registry also enforces **lineage**: a production model must be traceable to its training data, feature definitions, and training run. If a source table is found corrupt, lineage tells you which models trained on it — and therefore which need retraining. Without lineage, a bad dataset poisons models silently.

**Data engineering example:** A model registry is an artifact store with metadata, like a data catalog for models — MLflow's registry is the common implementation, with versioned models, explicit stages, and lineage in the run metadata. Nothing ships without a version, an owner, and a lineage record.

**The trade-off to say out loud:** "A registry trades a little process against the alternative — a model in production that nobody can explain or roll back. The registry is the audit trail for the model, the way the ledger is the audit trail for money."

## Evaluation Data and Offline/Online Consistency

**Definition:** Offline/online consistency is the guarantee that the features and preprocessing a model sees in production match what it saw in training. Evaluation data is the held-out dataset used to measure the model before it ships — and the same data, in production form, is what catches consistency breaks after it ships.

The consistency problem has three sources: **feature skew** (online and offline values differ for the same entity and time — usually a bug in one path), **preprocessing skew** (serving applies a different transformation than training — different scaling, different missing-value default), and **data skew** (the production distribution differs from training — new behaviour, a new product, a season).

The defence is a **consistency check job**: sample live requests, recompute the features from the offline store as they should have been, and compare. A mismatch rate above a threshold alerts, and a sustained mismatch blocks the model. The evaluation dataset is also re-run through the live path to catch preprocessing skew before users do.

**The trade-off to say out loud:** "Consistency checks cost a sampling job and a comparison pipeline. The alternative is a model that silently degrades, which is worse than a model that fails loudly — because a loud failure gets fixed."

## Monitoring Model Drift

**Definition:** Model drift is the change in the relationship between inputs and outcomes over time. There are two kinds: data drift (the inputs changed) and concept drift (the same inputs now mean something different). Monitoring is the system that detects both and triggers a response.

The monitoring pipeline computes statistics over serving traffic — feature distributions, prediction distributions, and accuracy where labels arrive — and compares them against the training baseline. Comparisons run on a schedule as batch jobs over logged predictions, with results in a metrics table and alerts. Common signals: a feature mean shifting past a threshold, the prediction distribution moving, or the label rate dropping.

The response to drift is a decision, not an automatic retrain: minor drift gets an alert and a review, sustained drift triggers a retraining run, and severe drift triggers a rollback. Drift is one of the inputs that starts a training run.

**Data engineering example:** Drift monitoring is a data-quality pipeline over prediction logs: raw predictions land in bronze, a Spark job computes distributions and compares them to the training baseline in silver, and the results are a gold table with an alerting rule — the same bronze/silver/gold pattern, with model health as the product instead of a dashboard.

**The trade-off to say out loud:** "Drift monitoring trades alert noise against detection speed. Tight thresholds catch drift early and cry wolf; loose thresholds are quiet and late. I tune the thresholds from the baseline's natural variance, not from a guess."

## Putting It Together: The Architecture

A clean data infrastructure for AI/ML has these components:

- **Ingestion layer** — CDC, Kafka, and file ingestion into an immutable bronze zone, with temporal history preserved.
- **Lakehouse** — the offline store: silver feature tables with validity timestamps, gold training datasets, and time travel for reproducibility.
- **Feature store** — one feature definition, two paths: batch to the offline store, streaming to the online key-value store, plus a consistency check job.
- **Training pipeline** — orchestrated data selection, preprocessing, training, evaluation, and packaging, with full run lineage.
- **Model registry** — versioned artifacts with metadata, lineage, lifecycle stages, and one-step rollback.
- **Serving layer** — the online store and the model serving fleet, fed by the registry.
- **Evaluation and drift monitoring** — golden datasets, consistency checks, distribution comparisons, and retraining triggers.


## Common Mistakes

- **Computing features twice, in two places.** If the batch path and the streaming path are written separately, they will drift. Define each feature once and share the definition.
- **Ignoring point-in-time correctness.** Training on current feature values instead of as-of values is a leak, and it makes evaluation meaningless.
- **Treating the model as the system.** The interview is about the platform around the model — ingestion, features, registry, monitoring. A model without those is a notebook, not a system.
- **Monitoring accuracy only where labels exist.** Most production models have no immediate labels. Monitor the feature and prediction distributions — they are the signals you actually have.

## Related Reading

- [Machine Learning](/blog/machine-learning/) — model concepts the platform supports.
- [Data Platform](/blog/data-platform/) — platform foundations for ML workloads.
- [Data Pipeline](/blog/data-pipeline/) — pipeline patterns for training data.
- [Data Quality](/blog/data-quality/) — quality gates for features and labels.
- [Data Observability in the Modern Data Tech Stack](/blog/data-observability-modern-data-tech-stack/) — monitoring data and model health.
- [What Is Lakehouse Architecture?](/blog/what-is-lakehouse-architecture/) — storage for training datasets.

## Key Takeaways

- Data infrastructure for AI/ML is two worlds — offline and online — that must agree on the same features.
- Ingestion must preserve history: an immutable bronze zone and validity timestamps give you reproducibility and point-in-time correctness.
- A feature store is one definition with two paths: batch to the offline store, streaming to the online store, plus a consistency check.
- Training is a batch pipeline with lineage; the registry is the versioned, auditable home for what it produces.
- Offline/online consistency is enforced by a comparison job, not by hope.
- Drift monitoring is a data-quality pipeline over prediction logs, and its output is a retraining decision.
- The feedback loop — serving logs back into retraining — is what keeps a model honest after it ships.

## Resources

- Designing Data-Intensive Applications, Martin Kleppmann — https://dataintensive.net/
- Apache Spark documentation — https://spark.apache.org/docs/latest/
- Apache Kafka documentation — https://kafka.apache.org/documentation/
- Delta Lake documentation — https://docs.delta.io/latest/delta-intro.html
- MLflow documentation — https://mlflow.org/docs/latest/
- Google Site Reliability Engineering books — https://sre.google/books/
