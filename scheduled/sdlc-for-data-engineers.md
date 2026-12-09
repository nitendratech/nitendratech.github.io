---
title: "SDLC for Data Engineers"
description: "The software development lifecycle for data work: requirements as contracts, design for reprocessing, testing code and data, and safe deployment paths."
pubDate: 2028-09-06
author: "nitendratech"
category: "Engineering Leadership"
subcategory: "SDLC"
draft: false
tags: ["software-engineering", "data-engineering", "devops", "career"]
image: "/images/featured/sdlc-for-data-engineers.jpg"
imageAlt: "SDLC for Data Engineers"
---

The software development lifecycle is the same discipline for data engineering as for application engineering — requirements, design, build, test, deploy, maintain — but the "product" is a dataset or a pipeline, and that changes every phase. A pipeline that runs once is not done. Done means scheduled, monitored, tested, documented, and recoverable. This post is the SDLC as it applies to data work, and how to talk about it in an interview for a lead role.

## The lifecycle, phase by phase

**Requirements.** For a pipeline, requirements are not a feature list — they are the contract with the consumer. What grain is the data? How fresh must it be? What does "correct" mean — row counts, null rates, totals, freshness? The most expensive requirements mistake in data work is building a pipeline before agreeing on the definition of the metric it feeds. Get the grain, the freshness SLA, and the quality rules written down before you write a transformation.

**Design.** Design for a pipeline means the data model, the layering, the partitioning, and the failure modes. Which layer does each transformation belong in — raw, cleaned, curated? How is the data partitioned, and what happens when a partition arrives late or out of order? What is the backfill and reprocessing path when logic changes? A design that has no answer for late data and reprocessing is not finished. In lakehouse terms, this is the medallion layering decision: bronze for raw, silver for cleaned and validated, gold for business-ready — and the rule that the raw layer is immutable.

**Development.** Pipeline code is code: version-controlled, reviewed, and written to be read. SQL and Spark transformations live in a repository like any other code, with the same review bar. The habit that separates a lead from a junior here is writing transformations as small, testable units with named expectations, instead of one long script that only its author understands.

**Testing.** Testing a pipeline has two layers. Code tests: unit tests for transformation logic, run against small sample data. Data tests: assertions on the output — row counts, null rates, uniqueness, referential checks, totals against a known source. Write the data-quality assertion before the transformation it guards. That is test-driven development applied to data: the check defines "correct" before you write the logic.

**Deployment.** Deployment for a pipeline means promotion through environments with a rollback path. A change runs in a staging environment against production-like data before it reaches production, and the deploy can be reversed — either by rolling back the code or by reprocessing the affected partitions. A bad deploy in data work corrupts data silently, which is worse than a bad deploy in application work that crashes loudly.

**Maintenance and operations.** A pipeline in production needs monitoring, alerting, and ownership. Who gets paged when it fails? What does the runbook say? When does an alert mean "fix the pipeline" versus "the source changed"? Maintenance is where most pipeline teams actually spend their time, and it is the phase interviewers probe when they ask how you run a team.

## Agile, Scrum, and Kanban as delivery methods

**Agile** is an iterative approach: work in short cycles, collaborate with stakeholders, adapt to change, improve continuously. Requirements evolve through the work rather than being fixed up front. **Waterfall** is the linear alternative: each phase completes before the next begins. It works when requirements are fixed and well understood — a one-off regulatory extract with a frozen specification, for example. It fails when requirements change, which is most data work.

**Scrum** is an Agile framework: a small cross-functional team works in sprints, typically one to four weeks, to deliver a working increment. Roles are Product Owner, Scrum Master, and the team. Ceremonies are sprint planning, daily stand-up, sprint review, and retrospective. It is built on transparency, inspection, and adaptation.

**Kanban** is an Agile method focused on flow: visualize work on a board, limit work in progress, and continuously improve the flow. There are no fixed sprints — work is pulled when capacity frees up.

**Which one for a data team? Both, for different work.** Scrum fits planned platform work with a roadmap — a new ingestion connector, a migration, a lakehouse layer. Kanban fits operational work — incidents, broken pipelines, ad-hoc requests — because it arrives unpredictably and cannot wait for a sprint boundary. A pipeline team usually needs both, and the interview answer that shows judgment is the one that says so.

**Sprint planning for a platform team** holds two kinds of work: planned platform features and a reserved slice for data-quality incidents and stakeholder requests. If the slice is zero, the sprint plan is fiction — the incidents will arrive anyway and displace the planned work.

**Story pointing for data tasks** is the same idea as for application work, with one difference: the points should cover the whole lifecycle, not just writing the transformation. A story is not done when the job runs once; the points include the tests, the scheduling, the monitoring, the documentation, and the reprocessing path.

**Definition of done for a dataset or pipeline:** scheduled, monitored, alerting configured, data-quality checks passing, documented, and a rollback or reprocessing path exists. Anything less is not done — it is a demo.

## Common Mistakes

- **Reciting ceremonies without judgment.** Knowing what a retrospective is matters less than knowing when a process is failing and what you would change.
- **No place for operational work.** A pipeline team lives on incidents and ad-hoc requests. If the process has no place for them, it is a textbook answer, not a real one.
- **Confusing Agile with "no planning".** Agile plans constantly — in small cycles with feedback. Iterating without a backlog or a definition of done is not Agile.
- **Calling a pipeline done when it runs once.** Scheduling, monitoring, alerting, tests, documentation, and a reprocessing path are part of done, not extras.
- **Testing only the code.** A transformation can be logically correct and still produce wrong data. Data assertions on the output are the other half of testing.

## Related Reading

- [continuous integration basics](/blog/continuous-integration/) — automating build and test on every change.
- [ETL testing practices](/blog/etl-testing/) — validating transformations and outputs.
- [data quality fundamentals](/blog/data-quality/) — assertions that define correct data.
- [data pipeline fundamentals](/blog/data-pipeline/) — the product the lifecycle delivers.
- [data engineering overview](/blog/data-engineering/) — the discipline this lifecycle serves.
- [technical interview preparation](/blog/technical-interviews/) — explaining process judgment under questioning.

## Key Takeaways

- The SDLC is the same discipline for data work, but the product is a dataset — so requirements become a data contract and deployment needs a reprocessing path.
- Scrum fits planned platform work; Kanban fits operational work. A real pipeline team needs both.
- Definition of done for a pipeline: scheduled, monitored, alerting configured, quality checks passing, documented, recoverable.
- Test twice: the code and the data. Write the data-quality assertion before the transformation.
- Process judgment beats process recitation — interviewers want to hear what you would change, not what the ceremonies are called.

## Resources

- The Agile Manifesto — https://agilemanifesto.org/
- The Scrum Guide — https://scrumguides.org/
- Kanban, Atlassian guide — https://www.atlassian.com/agile/kanban
- Great Expectations documentation (data-quality checks in CI) — https://docs.greatexpectations.io/
