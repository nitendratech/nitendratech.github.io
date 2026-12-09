---
title: "Code and Design Reviews Interview Questions and Answers"
description: "Code and design review interview questions for data pipelines: correctness, SQL review, failure modes, mentoring through review, and common team mistakes."
pubDate: 2028-10-23
author: "nitendratech"
category: "Engineering Leadership"
subcategory: "Leadership"
draft: false
tags: ["software-engineering", "interview-questions", "data-engineering", "data-quality"]
image: "/images/featured/code-and-design-reviews-for-data-pipelines-interview-questions.jpg"
imageAlt: "Code and Design Reviews Interview Questions and Answers"
---

These questions test whether a leader uses reviews to protect correctness and grow engineers, rather than to enforce taste. Strong answers separate design review from code review, name the failure modes each must catch, and describe feedback that teaches instead of merely blocking.

## Interview Questions

What do you look for first in a pipeline code review?

**Correctness before style.** Check grain, keys, join conditions, deduplication, late-data handling, and whether quality assertions guard the output, because those decide whether numbers are right. Naming and formatting come after, ideally automated. A beautifully formatted pipeline that double-counts revenue is still a production incident.

How is a design review different from a code review?

**Decisions versus implementation.** Design review examines the data model, layering, partitioning, failure modes, backfill path, and consumer contract before code hardens around them. Code review verifies the implementation honours that design. Reviewing design only at pull-request stage means the expensive decisions are already embedded.

How do you review a SQL transformation for correctness?

**Trace grain through every join.** Confirm each join's cardinality, watch for fan-out that multiplies measures, check null handling in filters and aggregations, and verify deduplication keys. Demand reconciliation evidence against source totals. SQL that runs without error proves syntax, not semantics.

What should a pipeline design review be able to answer?

**Failure, recovery, ownership.** The design states what happens with late, duplicate, and malformed data, how reprocessing works, which quality gates protect consumers, who owns the pipeline, and what it costs to run. Unanswered questions become production discoveries. A diagram of happy-path boxes is not a design.

How do you make code reviews a way to mentor a team?

**Explain why, calibrate bar.** Comments cite the failure mode behind a request, distinguish blocking issues from preferences, and praise strong patterns so they repeat. Pair on hard changes instead of rejecting repeatedly. Reviews that only list defects teach engineers to fear submission, not to improve design.

What is the most common mistake teams make with reviews?

**Reviewing late and superficially.** Large pull requests arriving after design decisions harden get skimmed, because nobody can reason about two thousand lines under deadline pressure. Small changes, early design discussion, and automated checks keep human attention on judgement. Approval without reading is worse than no review, because it manufactures false confidence.

How do you review for idempotency and reprocessing safety?

**Test the second run.** Look for deterministic keys, partition-scoped overwrites or merges, and handling of late-arriving corrections, then check that a backfill path exists and is documented. Retries are guaranteed in production. A pipeline that duplicates data on re-run converts every transient failure into manual cleanup.

What testing evidence should a reviewer require?

**Assertions at the output boundary.** Unit tests for logic, data-quality checks on representative samples, and reconciliation totals for material changes, with results visible in the pull request. Edge cases such as empty partitions and duplicate keys deserve explicit tests. Screenshots of a successful run prove execution, not correctness.

How do you handle disagreement in a review?

**Argue failure modes, decide, record.** Each side states the risk it is protecting against and the cost of its preference, then the owner decides and the decision is recorded where future engineers can find it. Personal taste disguised as correctness poisons review culture. Disagree-and-commit beats endless comment threads.

How do you review performance and cost in pipeline code?

**Price the scan first.** Check partition pruning, join strategy, shuffle volume, and whether filters apply before expensive operations, then estimate run cost at production volume. Small-sample speed proves little. The expensive query discovered on the monthly bill was visible in the plan at review time.

What security and privacy checks belong in review?

**Least privilege, classified data.** Verify job roles read only required sources, restricted fields are masked or excluded, secrets come from managed stores, and outputs inherit correct classification and access. Review is the last cheap checkpoint before exposure. Broad service accounts approved for convenience become audit findings later.

How do you keep reviews fast without lowering the bar?

**Automate mechanics, shrink changes.** Linters, formatters, schema checks, and test suites run automatically, pull requests stay small, and reviewers respond within an agreed window. Speed comes from removing waiting and rework, not from skipping scrutiny. Slow reviews train engineers to batch changes, which makes review harder.

How do you review a change to a metric definition?

**Treat as contract change.** Confirm the new definition, affected consumers, historical restatement policy, and communication plan before approving code. Version the change and keep old and new definitions distinguishable during transition. Silent definition changes destroy trust in every number the team publishes.

How do you know a review culture is healthy?

**Defects fall, engineers grow.** Production incidents traceable to reviewed changes decline, junior engineers submit earlier and smaller changes, and disagreements resolve on evidence. Measure review latency and escaped defects together. Fast approvals with rising incidents indicate rubber-stamping, not efficiency.

What should a reviewer do when they lack context on a change?

**Ask, then record the answer.** Request the design context, consumer impact, and testing evidence needed to judge the change, and have durable answers added to the pull request or design record. Approving without context transfers risk silently. Repeated context gaps signal missing design documentation, not reviewer failure.

## Related Reading

- [technical interview preparation](/blog/technical-interviews/) — structuring review-process answers.
- [data engineering interview questions](/blog/data-engineering-interview-questions/) — pipeline concepts reviewers check.
- [Git interview questions](/blog/git-interview-questions/) — pull-request workflow fundamentals.
- [ETL testing practices](/blog/etl-testing/) — evidence a reviewer should demand.
- [data quality fundamentals](/blog/data-quality/) — assertions that guard outputs.
- [data pipeline fundamentals](/blog/data-pipeline/) — the systems under review.

## Key Takeaways

- Correctness first, cost second, testability third — style is automated and never the focus.
- A design review answers five questions: source of truth, output grain, failure behavior, cost at scale, and verification.
- Review SQL by grain, filters, and query plan — not by reading the query text alone.
- Specific, respectful review comments are the most effective mentoring a lead can do.

## Resources

- Google engineering practices: code review — https://google.github.io/eng-practices/review/
- dbt documentation — https://docs.getdbt.com/
- Great Expectations documentation — https://docs.greatexpectations.io/
