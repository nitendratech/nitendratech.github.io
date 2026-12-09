---
title: "Data SLAs and SLOs: Reliability Targets for Pipelines"
description: "Data SLAs, SLOs, and SLIs turn pipeline promises into measurable targets for freshness, completeness, and correctness, with real error budgets."
pubDate: 2027-10-27
author: "nitendratech"
category: "Data Engineering"
subcategory: "Data Quality"
draft: false
tags: ["data-quality", "data-pipeline", "data-engineering", "devops"]
image: "/images/featured/data-slas-and-slos.jpg"
imageAlt: "Data SLAs and SLOs: Reliability Targets for Pipelines"
---

Every pipeline has an implicit promise: the data will be there, on time, and right. A data SLA makes that promise explicit. It is a written agreement with the consumers of a dataset — the dashboard will be fresh by 8 AM, the report will contain every record, the numbers will reconcile to the source. An SLO is the internal target behind the SLA, usually set slightly stricter so there is room to recover before the agreement is breached. An SLI is the measurement itself: the percentage of days the data arrived on time, the percentage of records that passed validation, the number of minutes between the source event and the warehouse row.

These terms come from site reliability engineering, and they transfer to data work well, because a pipeline is a service with consumers who plan their day around it. The difference is what gets measured. A web service measures uptime and latency. A data pipeline measures freshness, completeness, and correctness — and a pipeline can be "up" while all three are broken, which is exactly the failure mode that SLAs are meant to catch.

## The three dimensions of a data SLA

**Freshness** is whether the data arrived when it was supposed to. A regulatory report that must be filed by a deadline is a freshness problem first: the data can be perfect and still useless if it arrives after the filing window. Freshness SLIs are usually expressed as a deadline plus a percentage — data available by 8 AM on 99% of days — or as a maximum latency, such as events visible in the warehouse within 15 minutes of occurring.

**Completeness** is whether all of the expected data is there. A pipeline that silently drops 2% of records is complete enough to look fine on a dashboard and wrong enough to fail an audit. Completeness is measured with record counts against the source, with reconciliation checks that compare totals between systems, and with anomaly detection on volume: a table that normally receives a million rows a day and receives fifty thousand today has a completeness problem even if no validation rule fired.

**Correctness** is whether the values are right. This is the hardest dimension to measure, because it requires knowing what "right" means for each field. In practice it is measured with validation rules — null rates, ranges, referential integrity, business rules like "a payment amount is never negative" — and with reconciliation against a second system that should agree. Correctness targets are usually expressed as the percentage of records passing all checks, or as zero tolerance for specific critical fields.

A useful SLA covers all three. A pipeline that is fresh but incomplete is a fast way to publish wrong numbers. A pipeline that is complete but late is a reliable way to miss a deadline. The three dimensions are the reason data SLAs look different from service uptime SLAs: uptime is one number, data reliability is three.

## Setting targets with stakeholders

The most common mistake in setting SLAs is setting them from the engineering side alone. An SLA is a negotiation between what consumers need and what the platform can actually guarantee, and both sides have information the other lacks. Consumers know the real deadline and the real cost of a miss — a report that feeds a filing has a hard date, while an exploratory dashboard can be a day late without anyone noticing. Engineers know the real failure modes — the source system that goes down every month, the upstream team that changes a schema without notice, the job that takes four hours on a good day and nine on a bad one.

The conversation that works starts from the consumer's deadline and works backwards. If the report must be filed at noon, the data must be ready by 10 AM to leave time for review, which means the pipeline must finish by 9 AM, which means the source extract must start by 6 AM. Each step in that chain gets its own SLO, and the chain makes the trade-offs visible: if the source cannot be ready by 6 AM, the filing time has to move or the pipeline has to get faster. That is a business decision, not an engineering preference, and it should be made by the people who own the deadline.

Targets should also be honest about the platform's actual reliability. Setting a 99.9% freshness target on a pipeline that has hit 97% for the last six months does not make the pipeline better; it makes the SLA a fiction that everyone learns to ignore. A target the team can hit most of the time, with an error budget that allows for real failures, is more useful than an aspirational number. The 99.9% pipeline reliability I have run was achieved by designing for it — idempotent reruns, monitoring that pages a person, and recovery paths that do not require heroics — not by writing the number down and hoping.

## Error budgets

An error budget is the allowed amount of failure inside an SLO, and it is the mechanism that keeps reliability work honest. If the SLO is 99% freshness over a month, the error budget is roughly seven hours of lateness per month. Spend it, and the team stops shipping features and works on reliability until the budget recovers. Do not spend it, and the team can take on risk — a migration, a new source, a bigger change — because there is room to absorb a failure.

For data pipelines, the error budget needs to be tracked per dimension, not as a single number. A pipeline that burns its freshness budget in the first week of the month but has never missed a correctness check should not be treated the same as one that is always on time but silently drops records. Separate budgets for freshness, completeness, and correctness make the trade-offs explicit and stop one dimension's failures from hiding behind another's success.

## What happens when a target is missed

An SLA without a consequence is a wish. The consequence does not have to be a penalty; in internal data work it usually is not. What it has to be is a defined response: who is notified, how quickly, what the interim data looks like, and when the consumer can expect a fix. The worst outcome of a missed SLA is not the miss itself — it is the consumer discovering it from their own dashboard instead of from the data team.

The pattern that works is a short, honest notification at the moment the miss is known, not after the post-mortem. "The 8 AM refresh is delayed; the source extract failed at 6 AM; we expect data by 10 AM; yesterday's data is still available." That message takes a minute to write and saves hours of downstream confusion. The post-mortem comes later, and its job is to find the systemic fix — a retry that should have existed, a dependency that should have been monitored, a runbook step that was missing — not to assign blame.

Over time, the record of misses is itself useful. A pipeline that misses its freshness target on the same day every month has a pattern worth investigating. A pipeline that has never missed anything is either genuinely reliable or unmonitored. The SLA record is how you tell the difference.

## Common Mistakes

- **Measuring uptime instead of data reliability.** A pipeline that runs successfully and writes wrong data has met its uptime target and failed its consumers.
- **Setting SLAs without the consumers in the room.** Targets written by engineers alone are either unachievable or irrelevant.
- **One number for everything.** Freshness, completeness, and correctness need separate targets and separate error budgets.
- **Aspirational targets with no error budget.** A 99.9% target on a 97% pipeline teaches everyone to ignore the SLA.
- **Silent misses.** Consumers should hear about a delay from the data team, not discover it themselves.
- **No consequence and no post-mortem.** A missed SLA that produces no change in how the pipeline is run will be missed again.

## Related Reading

- [Data Observability and Its Importance in Modern Data Tech Stack](/blog/data-observability-modern-data-tech-stack/) — Observability that measures SLA compliance.
- [What is Data Quality?](/blog/data-quality/) — Quality dimensions behind correctness targets.
- [What do you understand by Data Pipeline in Data Engineering?](/blog/data-pipeline/) — Pipelines that carry reliability promises.
- [Production Support Models in Software Companies](/blog/production-support-models/) — Supporting production data systems.
- [How to Improve Data Quality in an Organization?](/blog/improving-data-quality/) — Raising the reliability SLAs promise.
- [What is a Data Platform?](/blog/data-platform/) — Platform reliability as a product concern.

## Key Takeaways

- A data SLA covers freshness, completeness, and correctness — not just whether the job ran.
- SLOs are the internal targets behind the SLA, and SLIs are the measurements that tell you whether you are meeting them.
- Targets are negotiated with consumers from their deadline backwards, and must be honest about the platform's actual reliability.
- Error budgets, tracked per dimension, decide when the team stops shipping features and works on reliability.
- A missed SLA needs a fast, honest notification and a post-mortem that finds the systemic fix.

## Resources

- Site Reliability Engineering, Google — https://sre.google/sre-book/table-of-contents/
- The Site Reliability Workbook, Google — https://sre.google/workbook/table-of-contents/
- SLA vs SLO vs SLI, Atlassian — https://www.atlassian.com/incident-management/kpis/sla-vs-slo-vs-sli
- Data tests, dbt Documentation — https://docs.getdbt.com/docs/build/data-tests
