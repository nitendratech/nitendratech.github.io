---
title: "Runbooks and Migration Playbooks Interview Questions and Answers"
description: "Runbook and migration playbook interview questions for data platforms: architecture checklists, validation, cutover, rollback, and current documentation."
pubDate: 2028-09-27
author: "nitendratech"
category: "Data Engineering"
subcategory: "Data Architecture"
draft: false
tags: ["data-engineering", "interview-questions", "data-pipeline", "system-design"]
image: "/images/featured/runbooks-and-migration-playbooks-interview-questions.jpg"
imageAlt: "Runbooks and Migration Playbooks Interview Questions and Answers"
---

These questions test whether an engineer can make operational knowledge repeatable and migrations reversible. Strong answers treat runbooks and playbooks as tested engineering artifacts, sequence migration by risk and value, and define validation and rollback before cutover begins.

## Interview Questions

What should a runbook for a data pipeline contain?

**Symptoms, checks, remedies, proof.** A runbook names the failure symptoms, diagnostic checks in order, safe remedies, escalation paths, and the verification that confirms recovery, with dashboard and log links. It is written for an engineer who did not build the pipeline. A document that only explains architecture will not help anyone at 3 a.m.

How do you decide what goes on a pre-launch architecture checklist?

**Check failure modes, not features.** Items come from past incidents and known risks: idempotency, backfill path, data-quality gates, access control, cost ceilings, alerting, and rollback. Each item must be verifiable, not aspirational. A checklist nobody can fail is decoration; a useful one blocks launch until evidence exists.

How would you plan a migration of on-premises workloads to a cloud lakehouse?

**Sequence by value and risk.** Inventory workloads, classify by criticality and complexity, prove the platform on a representative workload, then migrate in waves with parallel runs and reconciliation. Cutover, rollback, and decommissioning criteria are defined before each wave. Big-bang migration converts every unknown into a simultaneous production incident.

What is the difference between a runbook, a playbook, and a checklist?

**Incident, programme, gate.** A runbook handles a specific operational incident step by step. A playbook guides a larger repeated programme, such as a migration wave, with decisions and roles. A checklist verifies readiness at a gate. Confusing them produces documents too vague for incidents and too detailed for planning.

How do you keep documentation from going stale?

**Attach docs to change.** Runbooks live in version control beside the code, update in the same pull request as behaviour changes, and get exercised during incidents and game days. Owners review them after every use. Documentation maintained as a separate quarterly chore is always describing last quarter's system.

How do reusable templates help a platform stay maintainable?

**Paved roads beat memorised routes.** Templates encode ingestion patterns, quality checks, alerting, and deployment steps so new pipelines inherit proven behaviour instead of reinventing it. Teams may deviate with documented reasons. Templates nobody updates become the stale standard new engineers copy, which spreads yesterday's mistakes efficiently.

How do you validate migrated data before cutover?

**Reconcile independently, not visually.** Compare row counts, totals, key coverage, and sampled records between source and target, run consumer reports in parallel, and investigate every material difference. Validation queries should be written from the business definitions, not copied from migration code. Checking output with the same logic that produced it proves nothing.

What does a rollback plan for a data migration look like?

**Return path rehearsed, data protected.** The plan states trigger conditions, who decides, how consumers switch back, and how data written during the failed cutover is preserved or replayed. Raw data remains immutable throughout. A rollback that has never been rehearsed is a hope, and hopes fail under incident pressure.

How do you handle workloads that cannot migrate as-is?

**Classify, then decide explicitly.** Some workloads need redesign for cloud storage and compute patterns, some should retire, and some stay until a dependency moves. Each gets an owner and a decision date. Quietly forcing an unsuitable workload onto the new platform imports its worst properties at cloud prices.

How do you estimate migration effort honestly?

**Pilot before promising.** Migrate one representative workload end to end, measure the real effort across code, validation, security review, and consumer testing, then extrapolate by workload class with stated uncertainty. Estimates built from table counts alone ignore the long tail. Executives forgive ranges; they do not forgive confident dates that slip repeatedly.

What belongs in a migration wave plan?

**Scope, owners, evidence, exit criteria.** Each wave names its workloads, dependencies, validation method, cutover window, rollback trigger, and the evidence required to declare success. Communication to consumers is scheduled, not improvised. A wave defined only by a date and a table list will discover its dependencies in production.

How do you test a runbook before an incident does?

**Exercise it with strangers.** Game days simulate failures while an engineer who did not write the runbook follows it literally, surfacing missing access, stale links, and ambiguous steps. Fix the document, not the participant. Untested runbooks fail exactly when their author is on leave.

When should a checklist item block a launch?

**Block on irreversible risk.** Missing rollback, untested access control, absent quality gates on regulated data, and unowned alerting justify delay because failure costs exceed schedule cost. Minor documentation gaps can carry dated exceptions. Blocking on everything teaches teams to route around the checklist entirely.

How do you measure whether playbooks are working?

**Track outcomes, not document counts.** Measure incident resolution time, migration wave rework, validation defects found before cutover, and repeat incidents. Falling rework means the playbook captures real knowledge. A growing document library with unchanged incident patterns is compliance theatre.

How do you hand over operational knowledge when an owner leaves?

**Transfer by doing, not documents.** The incoming owner runs incidents, migrations, and reviews alongside the departing owner, then leads while the expert observes, with runbooks corrected from real use. Access, dashboards, and escalation paths transfer explicitly. A folder of documents handed over on the last day preserves files, not capability.

## Related Reading

- [data migration fundamentals](/blog/data-migration/) — moving data between platforms safely.
- [production support models](/blog/production-support-models/) — operational responsibility after launch.
- [data platform design](/blog/data-platform/) — the target architecture migrations build.
- [lakehouse architecture](/blog/what-is-lakehouse-architecture/) — a common migration destination.
- [data observability](/blog/data-observability-modern-data-tech-stack/) — proving migrated data is healthy.
- [data pipeline fundamentals](/blog/data-pipeline/) — the workloads being migrated.

## Key Takeaways

- A runbook is judged by whether an unfamiliar engineer can follow it under pressure.
- A launch checklist is short, and it covers the failures that are expensive to fix later.
- A migration playbook inventories, classifies, proves value early, dual-runs, and cuts over in stages.
- Documentation stays alive only if incidents and migration lessons feed back into it.

## Resources

- Google SRE Book — https://sre.google/sre-book/table-of-contents/
- AWS migration guidance — https://docs.aws.amazon.com/prescriptive-guidance/latest/migration-strategy/
- Databricks documentation — https://docs.databricks.com/
