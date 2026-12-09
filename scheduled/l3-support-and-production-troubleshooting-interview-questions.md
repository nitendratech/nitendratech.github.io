---
title: "L3 Support and Production Troubleshooting Interview Questions and Answers"
description: "L3 support interview questions on triaging failed pipelines, reading Spark logs and query plans, separating skew from bad joins, and running incidents."
pubDate: 2028-09-11
author: "nitendratech"
category: "Data Engineering"
subcategory: "Operations"
draft: false
tags: ["data-engineering", "interview-questions", "apache-spark", "data-pipeline"]
image: "/images/featured/l3-support-and-production-troubleshooting-interview-questions.jpg"
imageAlt: "L3 Support and Production Troubleshooting Interview Questions and Answers"
---

L3 support questions test whether an engineer can restore service under pressure and then remove the cause. Strong answers show a disciplined triage order, evidence gathered before changes are made, clear communication with affected consumers, and a follow-up that converts the incident into prevention.

## Interview Questions

A pipeline that ran fine yesterday fails today. Where do you start?

**Classify before you fix.** Check what changed: source delivery, schema, code deployment, data volume, and platform health, in that order, because most sudden failures enter through a change. Read the first real error, not the last cascading one. Restarting blindly destroys evidence and can republish partial data over good partitions.

How do you read a Spark job that is suddenly slow?

**Find the longest stage.** The Spark UI shows stage durations, task skew, shuffle volume, spill, and garbage-collection time, which together separate data growth from code regression. Compare against a healthy run of the same job before tuning anything. Raising executor memory without that comparison treats symptoms and often just makes the failure more expensive.

How do you tell data skew from a bad join?

**Inspect key distribution first.** Skew shows a few tasks running far longer with much larger input than their peers, usually from one hot key. A bad join inflates shuffle and output rows across many tasks because keys match too broadly. Salting fixes skew; it cannot rescue a join condition that multiplies rows.

When do you fix the data, fix the code, or simply re-run?

**Match remedy to cause.** Re-run when the failure was transient and the job is idempotent. Fix code when logic is wrong, then reprocess affected partitions from raw data. Correct data at the source or through a governed restatement, never by hand-editing curated tables. Manual edits vanish on the next backfill and leave no audit trail.

How do you communicate during a production incident?

**Impact, status, next update.** Tell consumers which datasets and periods are affected, what is known, what is being done, and when the next update arrives, even if the update is that investigation continues. Avoid speculative root causes. Silence forces every consumer to open their own ticket, multiplying work during the incident.

What do you do after the incident is resolved?

**Convert pain into prevention.** Write a blameless review covering timeline, root cause, detection gap, and corrective actions with owners and dates. Add the check, alert, or runbook step that would have caught it earlier, and verify backfilled data reconciles. Closing the ticket without changing the system guarantees a repeat performance.

How do you triage when the job succeeds but the numbers are wrong?

**Trust checks over status.** Compare row counts, totals, null rates, and key distributions against prior periods and source reconciliation, then walk lineage upstream to the first layer where values diverge. Green status only proves execution finished. The trap is debugging the final report when corruption entered three layers earlier.

A source file arrives late every Monday. Is that an incident or a design problem?

**Pattern means design problem.** Repeated lateness is a contract and scheduling issue: renegotiate delivery expectations, move the schedule, add wait-and-recheck logic with a deadline, or publish with a stated freshness caveat. Paging humans weekly for a predictable event trains them to ignore pages, including the one that matters.

How do you use logs without drowning in them?

**Search by correlation, not volume.** Structured logs carrying job, partition, and run identifiers let you follow one execution across systems. Start from the first error at the right severity, then expand context around it. Reading raw logs chronologically during an incident wastes the scarcest resource available, which is responder attention.

When do you escalate to a vendor or platform team?

**Escalate with evidence, early.** Once local causes are ruled out and impact is platform-level, escalate with timestamps, job identifiers, error text, and what changed, while continuing consumer communication locally. Waiting hours to prove it is not your code delays the only team that can fix it. Escalation is coordination, not surrender.

How do you handle a backfill that must not disturb current reporting?

**Reprocess into isolation first.** Backfill into a staging or versioned location, reconcile against expectations, then swap or merge during an agreed window with consumers notified. Partition-scoped, idempotent writes keep the blast radius small. Running a historical backfill directly over live tables invites readers to consume half-corrected data.

What makes a runbook useful at 3 a.m.?

**Decisions pre-made, steps testable.** A good runbook names symptoms, checks in order, safe remedies, escalation contacts, and the verification that proves recovery, written for a tired engineer who did not build the pipeline. Links to dashboards beat screenshots that age. A runbook that only says contact the owner is a phone number, not a procedure.

How do you prioritise when several pipelines fail at once?

**Rank by consumer impact.** Regulatory deadlines, customer-facing data, and upstream jobs blocking many consumers outrank internal reports, regardless of which alert arrived first. Communicate the order so stakeholders can plan. Fixing in alert order feels fair and routinely leaves the highest-impact dataset broken longest.

What evidence proves recovery is complete?

**Reconcile, do not assume.** Quality checks pass, affected partitions match source totals, freshness returns inside objective, and downstream consumers confirm their outputs. Then monitor the next scheduled run before closing. Declaring recovery at job success, without data verification, is how incidents reopen during the business review.

## Related Reading

- [production support models](/blog/production-support-models/) — how support tiers divide responsibility.
- [data observability](/blog/data-observability-modern-data-tech-stack/) — detecting freshness and volume problems early.
- [Apache Spark interview questions](/blog/apache-spark-interview-questions/) — execution concepts behind troubleshooting.
- [log levels explained](/blog/log-levels/) — reading operational evidence effectively.
- [data pipeline fundamentals](/blog/data-pipeline/) — the systems under support.
- [technical interview preparation](/blog/technical-interviews/) — structuring troubleshooting answers.

## Key Takeaways

- Triage first, and check the extract before rewriting code.
- The Spark UI and the query plan show where the time went; read them before guessing.
- Skew is a key problem, not a capacity problem; a bad join shows up in the row counts.
- Match the fix to the cause, make it reproducible, and communicate during the incident.
- Leave a runbook, an alert, or a fix behind — otherwise the next identical incident costs the same time.

## Resources

- Apache Spark documentation — https://spark.apache.org/docs/latest/
- Google SRE Book — https://sre.google/sre-book/table-of-contents/
- Apache Airflow documentation — https://airflow.apache.org/docs/
