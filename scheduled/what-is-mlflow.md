---
title: "What is MLflow?"
description: "MLflow is an open-source platform for the machine learning lifecycle: experiment tracking, model packaging, a model registry and deployment support."
pubDate: 2028-12-27
author: "nitendratech"
category: "AI & ML Platforms"
subcategory: "MLOps"
draft: false
tags: ["machine-learning", "artificial-intelligence", "data-pipeline", "devops"]
image: "/images/featured/what-is-mlflow.jpg"
imageAlt: "What is MLflow?"
---

Ask an ML team how their best model was produced and you often get archaeology: a notebook, a person's memory, parameters nobody recorded. MLflow exists to replace that archaeology with a system of record. It is the most widely adopted open-source tool for managing the machine learning lifecycle.

## What is MLflow?

MLflow is an open-source platform, originally created at Databricks, with four components that map to the four recurring pains of production ML:

### 1. Tracking, experiments with receipts

Every training run logs its parameters, metrics, artifacts, and code version to a central tracking server. Runs become comparable: which data, which parameters, which result. "The model from Tuesday" becomes a queryable fact instead of a rumor.

```python
import mlflow

with mlflow.start_run():
    mlflow.log_param("max_depth", 6)
    mlflow.log_metric("accuracy", 0.94)
    mlflow.log_model(model, "model")
```

Three lines is the typical integration cost, the low-friction design is a large part of why MLflow won.

### 2. Projects, reproducible runs

A packaging format (code + environment definition + entry points) so a training job runs the same way on a laptop, a CI runner, or a cluster. Reproducibility stops being a virtue and becomes a property of the artifact.

### 3. Models, one packaging format, many destinations

A trained model is saved in a standard format with its signature (expected inputs/outputs) and environment. The same packaged model can be served by MLflow's own serving, loaded into Spark for batch scoring, exported to containers, or handed to cloud platforms, including SageMaker and Azure ML, which integrate with MLflow directly.

### 4. Model Registry, governance for models

A central registry where model versions carry a lifecycle: registered → validated → approved → production → archived, with annotations and approval workflows. The registry is where "which model is live, who approved it, and what trained it" is answered, the artifact model governance and audits actually inspect.

## MLflow vs platform-native tooling

Cloud platforms bundle equivalents (SageMaker's registry and experiment tools, Vertex AI's metadata and registry). The practical difference:

- **MLflow** is platform-neutral and open source, the same tracking and registry across Databricks, AWS, Azure, and on-prem. Databricks offers it as a managed service; other clouds integrate with varying depth.
- **Platform-native tools** integrate more deeply with their own cloud's IAM, networking, and deployment targets.

Mixed estates standardize on MLflow to avoid fragmenting the model record across clouds; single-cloud shops often take the native path. Job postings name MLflow so frequently because it is the common denominator either way.

## Where MLflow stops

MLflow is lifecycle *management*, not the whole MLOps stack: it does not compute features (feature stores do), does not orchestrate pipelines by itself (it integrates with Airflow and friends), and its serving is a convenience layer rather than a high-scale inference platform. Knowing its boundaries is precisely what interviewers probe.

## The data engineering angle

MLflow's tracking server and registry sit on ordinary data infrastructure, a relational backend store and object storage for artifacts, and its logs are data: run metrics are routinely loaded into the lakehouse for team-level reporting on experiments, costs, and model performance. Data engineers also meet MLflow at batch scoring, where Spark loads registered models and scores tables, MLflow models as a pipeline step.

## A Training Run Example

Suppose we train a model to predict late deliveries. We try three sets of parameters. One run uses last year of data. Another run adds weather features. A third run changes the model type.

Without tracking, these runs live in notebooks and chat messages. A month later, nobody can say which run produced the model in production, or which data it used. When the model performs badly, we cannot reproduce it to debug it.

With MLflow Tracking, each run records parameters, metrics, and artifacts. We can compare the three runs in one table. We can see that the weather features helped, and we can open the exact run that produced the deployed model.

The following steps show the basic habit we need.

- Start a run before training begins.
- Log the parameters and the data version or data path.
- Log metrics on a fixed test set.
- Save the model as an artifact with the run.

This habit takes a few lines of code. The value appears later, during an incident or an audit, when we must explain how a model was made.

## Where Teams Still Need Other Tools

MLflow does not prepare features. It does not run our data pipelines, and it does not watch production data for drift by itself. We still need the warehouse, the orchestrator, and monitoring around it.

We also need a rule for promotion. A model should move from staging to production only after evaluation on a fixed test set and a review of data quality. The registry gives us stages and versions. The rule for using them is a team decision.

This is study content for me at the platform level. I am explaining the components as I learn them. The tracking habit, though, is the same discipline we use in data engineering. Version the input, record the run, and make the output reproducible. A model we cannot reproduce is a model we cannot trust.

We should also record who ran the training and when. A run without an owner is hard to question later. A simple naming rule helps here. Use the model name, the date, and a short note about the change, such as adding weather features or removing duplicate rows. Six months later, that name will tell the next engineer where to start. Good tracking is mostly good housekeeping, done at the time of the run instead of from memory later. We should review old runs from time to time and archive the ones we no longer need, so the registry stays readable for the whole team.

## Related Reading

- [machine learning](/blog/machine-learning/) - the work MLflow tracks.
- [artificial intelligence](/blog/artificial-intelligence/) - the wider field.
- [data pipelines](/blog/data-pipeline/) - pipelines that prepare training data.
- [ETL testing](/blog/etl-testing/) - testing data before training.
- [data quality](/blog/data-quality/) - why training data quality matters.
- [the modern data stack](/blog/modern-data-stack/) - where MLflow sits beside other tools.

## Key Takeaways

- MLflow = Tracking (runs with receipts) + Projects (reproducible packaging) + Models (one format, many targets) + Registry (governed model lifecycle).
- It became the default because integration costs three lines and it runs across every platform.
- It manages the model lifecycle; features, orchestration, and heavy serving live in neighboring tools it integrates with.

## Resources

- MLflow documentation — https://mlflow.org/docs/latest/
- MLflow Model Registry documentation — https://mlflow.org/docs/latest/model-registry/
