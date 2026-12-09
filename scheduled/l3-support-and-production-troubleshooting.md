---
title: "L3 Support and Production Troubleshooting for Data Engineers"
description: "L3 support for data engineers: triaging failed pipelines, reading Spark logs and query plans, finding skew, and choosing code, data, or re-run fixes."
pubDate: 2028-04-03
author: "nitendratech"
category: "Data Engineering"
subcategory: "Operations"
draft: false
tags: ["data-engineering", "apache-spark", "data-pipeline", "devops"]
image: "/images/featured/l3-support-and-production-troubleshooting.jpg"
imageAlt: "L3 Support and Production Troubleshooting for Data Engineers"
---

L3 support is the deepest tier of support for a data platform. L1 handles the known issues with a runbook. L2 handles the recurring issues with a workaround. L3 handles the problems nobody has seen before — the pipeline that fails in a new way, the job that suddenly takes four times as long, the data that is wrong in a way no check predicted. If you run a petabyte-scale platform in production, L3 is not a rotation you avoid. It is where you learn how your platform actually behaves.

The work is part debugging, part judgment: debugging finds the cause, judgment decides what to do about it, how fast, and who needs to know.

## Triaging a failed pipeline

The first question is never "how do I fix this." It is "what kind of problem is this." A failed pipeline usually falls into one of four buckets.

- **Source problem.** The data did not arrive, arrived late, or arrived in a different shape. Check the extract: file counts, sizes, arrival times, schema. If the source changed and nobody told you, no code fix will help.
- **Code problem.** The transformation itself is broken — a bad join, a wrong filter, a null handling bug. This is the only bucket where the fix is a code change.
- **Infrastructure problem.** The cluster ran out of memory, a node died, the storage layer throttled the job. The logs point here: executor failures, out-of-memory errors, timeouts that have nothing to do with the data.
- **Data problem.** The code is fine and the infrastructure is fine, but the data itself is bad — a corrupted file, an unexpected value, a sudden spike in volume that turns a normal job into a monster. The fix is a data fix or a re-run, not a code change.

Sorting the failure into the right bucket first saves the most time. The common mistake is to start rewriting code before checking whether the source even delivered.

## Reading Spark logs and the Spark UI

When a Spark job fails or slows down, the Spark UI is the first place to look, and it tells a story in stages.

- **Stages and tasks.** A job is split into stages, each stage into tasks. If one stage takes most of the time, the problem is there. If a few tasks in a stage take far longer than the rest, you are looking at skew.
- **Shuffle read and write.** A stage that shuffles gigabytes is expensive by design. If the shuffle is much larger than the input, something is wrong — usually a join that fans out, or a grouping key with too few distinct values.
- **Executor failures and out-of-memory errors.** An executor that dies with an out-of-memory error is often holding too much data in a single partition, or collecting a large result to the driver. The fix is usually partitioning, not a bigger cluster.
- **The driver log.** The driver log holds the error that killed the job and the stack trace that explains it. Read the first error, not the last — everything after it is a consequence.

Read the evidence before forming a theory: the UI shows where the time went, the log shows what failed. Guessing first is how a one-hour outage becomes a four-hour one.

## Reading query plans

For SQL-heavy pipelines, the query plan is the equivalent of the Spark UI. `EXPLAIN` shows what the engine intends to do, and the difference between the plan and reality is where the bugs live.

- **Full scans where a filter should have pruned.** If a query scans every partition when it only needs one, the filter is not being pushed down — often because it is on a computed column, or the partition column is cast to a different type.
- **Broadcast joins that are not broadcasting.** A small dimension table should be broadcast to every executor. If the plan shows a sort-merge join instead, the table may exceed the broadcast threshold.
- **Join order.** The engine joins in the order that minimizes the data moved. If a large-to-large join happens before a filter that would have shrunk one side, the plan is doing the expensive work first.
- **Exchange and shuffle nodes.** Every exchange in the plan is data moving across the network. A plan with three exchanges where one would do needs restructuring.

You do not need to memorize every operator. Look at a plan and answer two questions: where is the data moving, and where is it being filtered. Most performance problems are one of those two.

## Skew and bad partitions

Data skew is the most common cause of a Spark job that is slow for no obvious reason. One partition holds most of the data, one task runs for an hour while the rest finish in minutes, and the job's total time is the slowest task's time.

Skew usually comes from a key with too few distinct values — a status column with three values, a country column dominated by one country, a null key collecting every unmatched row. The signs are unmistakable in the Spark UI: a few tasks with far more records and shuffle read than the rest.

The fixes depend on the cause. Salting the key spreads a hot key across partitions. Filtering out nulls before the join stops them collecting in one place. Broadcasting the small side avoids the shuffle entirely. Sometimes the right answer is to change the partitioning of the source table. What does not work is adding executors — the skewed task still runs on one executor, and the extra capacity sits idle.

Bad partitions cause the opposite problem: thousands of tiny files, each a separate task, and the job spends more time opening files than reading data. The fix is compaction at write time and partition pruning at read time — write fewer, larger files, and read only the partitions the query needs.

## Code fix vs data fix vs re-run

Once you know the cause, the next judgment call is what kind of fix it needs.

- **A re-run** is right when the cause was transient: a failed node, a throttled API, a source file that arrived late. Re-run the failed tasks, not the whole pipeline, and confirm the data afterward. If the same failure happens twice, it is not transient.
- **A data fix** is right when the data itself is wrong: a corrupted file, a bad value, a duplicated extract. Fix the data at the source if you can, quarantine the bad records if you cannot, and reprocess the affected partitions. Never edit the output table by hand — the next run will overwrite it, and the fix is not reproducible.
- **A code fix** is right when the logic is wrong: a join that duplicates rows, a filter that drops valid records, a window function with the wrong frame. A code fix goes through the normal path — a change, a review, a test, a deploy — even during an incident. A hotfix applied directly to production without review is how one incident becomes two.

The discipline is to match the fix to the cause and make it reproducible. An incident fixed by hand, with no record of what changed, is one that will happen again and nobody else can fix.

## Escalation and communication during an incident

Technical debugging is half the job. The other half is telling people what is happening, and that half is where most L3 engineers fail.

- **Say what you know, and what you do not know.** "The pipeline failed at 3 AM. The extract arrived but the load step failed with an out-of-memory error. I do not yet know whether the data is affected." That is more useful than silence, and more honest than a guess.
- **Give a time estimate with a confidence level:** "I expect a fix in an hour, but I am not certain" lets stakeholders plan. "It will be fixed soon" does not.
- **Escalate early, not late.** If the failure affects a regulatory report or a downstream team, escalate within the first hour, not after three hours of silent debugging. Escalation is not admitting defeat; it gives the people who own the risk a chance to manage it.
- **Write it down as you go.** A short running note — what failed, what you checked, what you tried — becomes the incident record, and means the next person on call does not start from zero.

## Runbooks and post-incident follow-up

Every incident that takes more than an hour should leave something behind: a runbook entry, a monitoring alert, or a fix. If the same failure happens twice and the second time is as slow as the first, the first incident was wasted.

A runbook entry is short: the symptom, how to confirm it, the fix, and how to verify it worked. An alert is better — it catches the failure before a human does. A code fix is best — it removes the failure entirely. The goal is fewer repeat problems over time, not the same ones on a schedule.

## Common Mistakes

- **Rewriting code before checking the source.** Most pipeline failures are source or data problems, not logic problems. Check the extract first.
- **Reading the last error instead of the first.** The last error is usually a consequence. The first error is the cause.
- **Adding executors to a skewed job.** Skew runs on one task. More executors do not help; fixing the key does.
- **Fixing output tables by hand.** A hand edit is not reproducible and will be overwritten or forgotten. Fix the source or reprocess the partition.
- **Debugging in silence.** A short status update every hour is part of the fix.
- **Closing an incident without a follow-up.** If nothing changes after an incident, the next identical incident costs the same time all over again.

## Related Reading

- [production support models](/blog/production-support-models/) — how L1, L2, and L3 responsibilities divide.
- [data observability](/blog/data-observability-modern-data-tech-stack/) — detecting pipeline problems before users do.
- [Apache Spark](/blog/apache-spark/) — the engine behind most of these failures.
- [log files](/blog/log-files/) — the first evidence in any investigation.
- [log levels](/blog/log-levels/) — reading severity signals correctly.
- [data pipelines](/blog/data-pipeline/) — the systems L3 support keeps running.

## Key Takeaways

- Triage first: source, code, infrastructure, or data — each leads to a different fix.
- The Spark UI and the query plan show where time and data go; read the evidence before forming a theory.
- Skew is a key problem, not a capacity problem; fix the key, not the cluster size.
- Match the fix to the cause: re-run for transient, data fix for bad data, code fix for bad logic — and make every fix reproducible.
- Communicate during the incident and leave a runbook, an alert, or a fix behind afterward.

## Resources

- Apache Spark — Tuning guide — https://spark.apache.org/docs/latest/tuning.html
- Apache Spark — Web UI — https://spark.apache.org/docs/latest/web-ui.html
- Databricks — Optimize and troubleshoot — https://docs.databricks.com/en/optimizations/index.html
- Delta Lake — Documentation — https://docs.delta.io/latest/index.html
- Kubernetes — Documentation — https://kubernetes.io/docs/home/
