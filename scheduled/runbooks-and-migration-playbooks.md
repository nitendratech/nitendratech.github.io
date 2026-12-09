---
title: "Runbooks and Migration Playbooks for Data Platforms"
description: "Runbooks, architecture checklists, and migration playbooks for data platforms: documentation that decides whether a migration survives production."
pubDate: 2028-05-10
author: "nitendratech"
category: "Data Engineering"
subcategory: "Data Architecture"
draft: false
tags: ["data-engineering", "devops", "data-pipeline", "cloud-computing"]
image: "/images/featured/runbooks-and-migration-playbooks.jpg"
imageAlt: "Runbooks and Migration Playbooks for Data Platforms"
---

A data platform is only as reliable as the documentation that explains how to run it. Pipelines fail at 2 AM, source systems change their schemas without warning, and the engineer who built a job leaves the team. In each of those moments, the difference between a quick recovery and a long outage is usually a document: a runbook that tells the on-call engineer what to check, or a playbook that tells a team how a migration is supposed to work.

Runbooks and playbooks are not paperwork. They are the written form of the judgment a platform team has built up over years of operating production systems. This post covers what belongs in each, how they fit together, and the mistakes that make them useless.

## Runbooks: what to do when something breaks

A runbook is a step-by-step guide for one specific operational situation: a pipeline fails, a job runs long, a table stops updating, a consumer reports wrong numbers. A good runbook answers four questions, in order:

- **How do I know this is happening?** The alert or symptom, and how to confirm it is real rather than a false alarm.
- **How bad is it?** Which downstream tables, reports, or teams are affected, and how to tell.
- **What do I do first?** The immediate containment step — restart, backfill a partition, pause the consumer — with the exact commands or links.
- **When do I escalate?** The threshold at which this stops being a routine fix and becomes an incident, and who owns it then.

The test of a runbook is simple: can an engineer who has never seen this pipeline follow it at 2 AM and reach the right outcome? If the answer is no, the runbook is a description of the system, not a guide for operating it. Descriptions belong in architecture documents. Runbooks belong on the page with the alert.

One habit that pays off: every production incident should end with a runbook update. If the on-call engineer improvised a fix, that fix becomes a step. If a step was wrong, it gets corrected. A runbook that never changes after an incident is a runbook nobody reads.

## Architecture checklists: the gate before launch

A checklist is the lightest form of a standard. Before a pipeline or a platform change goes to production, a short list of checks catches the failures that are expensive to fix later:

- **Data quality gates.** Are the validation checks in place, and do they fail the pipeline or just warn? A check that only warns is a dashboard nobody looks at.
- **Lineage and ownership.** Is the table registered in the catalog, does lineage show where it came from, and is there a named owner who gets paged?
- **Cost review.** Has the job been run at production volume, and is the compute cost within the expected range? A job that costs ten times the estimate is a design problem, not a billing surprise.
- **Recovery path.** If this pipeline fails, can it be re-run, and from where? Backfill and replay are not features to add later; they are part of the launch.
- **Security review.** Who can read this data, and is that access intentional? Sensitive data that lands in a table with broad access is a governance incident waiting to happen.

I learned the value of a launch checklist while defending the high-level design document (HLDD) for migrating on-prem data workloads to a Databricks-on-AWS Lakehouse. The HLDD approval was not a single meeting — it was a series of reviews with architects and security teams, each asking what happens when something goes wrong. Having the answers written down, as checklists and as design decisions, is what got the design approved for production. The checklist is the evidence that the thinking happened.

## Migration playbooks: moving workloads without breaking them

A migration playbook is the plan for moving a workload from one platform to another, written so that any team can follow it for their own workload. For the lakehouse migration I led, the playbook had to cover the technical evaluation, the implementation plan, and the decision points:

- **Inventory first.** List every workload, its owner, its schedule, its data volume, and its downstream consumers. Migrations fail when a workload nobody inventoried turns out to be critical.
- **Classify, don't copy.** Some workloads move as-is, some need rewriting, and some should be retired. The playbook should say how to decide which, not assume everything moves the same way.
- **Prove value early.** We proved a 3x price-performance gain on the first workloads before asking for executive buy-in on the rest. A migration that cannot show a win early loses momentum and budget.
- **Run both systems in parallel.** Dual-running the old and new pipelines, and reconciling their outputs, is how you catch the differences that unit tests miss. The parallel period is a cost; skipping it is a larger one.
- **Cut over in stages.** Move one workload, one team, or one domain at a time. A big-bang cutover concentrates all the risk into one weekend.

A playbook is also where the standards live: naming conventions, medallion layering, file layout, partitioning rules. When I built the AWS Databricks lake foundation on medallion architecture, the standards were what let other teams onboard without each one inventing its own layout. A platform that ten teams use ten different ways is not a platform — it is ten platforms sharing a bill.

## Reusable templates: standards that write themselves

The most effective standards are the ones engineers do not have to remember. A pipeline template — a starting point with the quality checks, logging, alerting, and lineage registration already wired in — makes the right way the easy way. A team that starts from a template gets the standards for free; a team that starts from a blank file has to be reminded of them in code review.

Templates should cover the boring parts: project structure, configuration, testing, deployment. The interesting parts — the business logic, the transformations — stay with the engineer. The point is not to remove judgment; it is to remove the need to re-decide the same things on every pipeline.

## Common Mistakes

- **Writing runbooks nobody can find.** A runbook stored in a personal drive or a chat thread does not exist. It lives with the pipeline, linked from the alert, or it will not be used.
- **Documenting the happy path only.** A runbook that describes how the pipeline works when it works is not a runbook. The failures are the content.
- **Checklists that grow forever.** A checklist with fifty items gets skipped. Keep it short enough to actually run, and move the rest into the design document.
- **Migrating everything the same way.** Workloads differ. A playbook that treats a nightly batch report and a real-time stream as the same problem will be wrong for both.
- **Treating documentation as a one-time task.** A runbook written at launch and never updated is worse than no runbook, because it gives false confidence. Update it after every incident and every migration lesson.

## Related Reading

- [data migration](/blog/data-migration/) — moving workloads between platforms.
- [data pipelines](/blog/data-pipeline/) — the systems runbooks operate.
- [production support models](/blog/production-support-models/) — who uses runbooks at 3 a.m..
- [continuous integration](/blog/continuous-integration/) — the delivery discipline playbooks assume.
- [data platforms](/blog/data-platform/) — the estate being migrated.
- [data lakes](/blog/learn-datalake/) — a common migration destination.

## Key Takeaways

- A runbook is judged by whether an unfamiliar engineer can follow it under pressure — symptom, impact, first action, escalation.
- Architecture checklists are the lightest form of a standard, and they are the evidence that launch thinking happened.
- A migration playbook classifies workloads, proves value early, dual-runs, and cuts over in stages.
- Reusable templates make the right way the easy way, so standards do not depend on memory.
- Documentation that is never updated after incidents and migrations is worse than no documentation, because it gives false confidence.

## Resources

- Databricks Lakehouse Architecture — https://docs.databricks.com/en/lakehouse-architecture/
- Databricks Medallion Architecture — https://www.databricks.com/glossary/medallion-architecture
- Google SRE Workbook — https://sre.google/workbook/table-of-contents/
- AWS Well-Architected Framework — https://aws.amazon.com/architecture/well-architected/
- Microsoft Azure Well-Architected Framework — https://learn.microsoft.com/en-us/azure/architecture/framework/
- Google Cloud Architecture Framework — https://cloud.google.com/architecture/framework
