---
title: "Code and Design Reviews for Data Pipelines"
description: "Code and design reviews for data pipelines: reviewing SQL for correctness and cost, design reviews, checklists, and mentoring through review."
pubDate: 2028-01-17
author: "nitendratech"
category: "Engineering Leadership"
subcategory: "Leadership"
draft: false
tags: ["data-engineering", "software-engineering", "sql", "data-quality", "career"]
image: "/images/featured/code-and-design-reviews-for-data-pipelines.jpg"
imageAlt: "Code and Design Reviews for Data Pipelines"
---

A data pipeline is a promise: the same input always produces the same correct output, on time, at a cost the team can defend. A code review is where that promise gets checked before it reaches production. A design review is where it gets checked before a line of code is written. Both are cheap compared with the alternative — a silent data corruption that surfaces three weeks later in a regulatory report.

I learned this the practical way. As a lead data engineer I have reviewed hundreds of pipeline changes, defended a high-level design document for a cloud data platform through architecture and security review, and mentored more than fifteen engineers through their first reviews — both giving them and receiving them. The reviews that caught real problems were never about style. They were about correctness, cost, and whether the next person could understand what the code was doing.

## Code review: what to actually look for

A pipeline code review has a different checklist from an application code review, because the failure modes are different. An application bug usually crashes loudly. A pipeline bug usually runs fine and writes wrong data.

**Correctness first.** The first question is always: does this transformation produce the right result for every input, not just the happy path? Look for joins that can fan out and duplicate rows, filters that silently drop records, and aggregations that double-count. A deduplication step that uses the wrong key is a classic — the pipeline passes every test on a small sample and corrupts the full dataset. Review the join keys and the grain of the output as carefully as the logic itself.

**Cost second.** A query that is logically correct can still be a problem if it scans ten times the data it needs or triggers a full shuffle on every run. In Spark, that means checking partition pruning, broadcast joins for small dimensions, and whether a wide transformation is really necessary. A reviewer who has seen a pipeline bill triple after a small change will always ask: how much data does this touch, and how often does it run? Cost is a design question, not a billing question.

**Testability third.** If a change cannot be tested, it cannot be reviewed with confidence. A transformation that can run against a small sample of real-shaped data — with row counts, null rates, and a known expected output — is reviewable. A transformation that only runs against the full production dataset is not. Ask the author: what did you run, what did you expect, and what did the result look like? A review without evidence is an opinion.

**Readability always.** Pipelines are read far more often than they are written. A future engineer debugging a failed run at midnight needs to understand the intent in minutes, not hours. Clear naming, one transformation per step, and a comment where the logic is non-obvious — a business rule, a workaround for a source quirk — are worth more than clever code. If the reviewer cannot explain what the code does after reading it once, the code is not ready.

## Design review: before the code exists

A design review happens before implementation, when the cost of changing direction is still low. When I authored the high-level design document for migrating on-prem data workloads to a Databricks lakehouse on AWS, the document went through architecture review and security review before any pipeline was built. The reviewers did not ask about code. They asked about the shape of the system: where data enters, where it is validated, how failures are detected, how the platform scales, and what happens when a source changes its schema.

That is the template for a good pipeline design review. The author should be able to answer five questions:

1. **What is the source of truth, and how do we know it is correct?** Every pipeline needs a defined input contract — schema, expected volume, freshness — and a way to detect when the source breaks that contract.
2. **What is the grain of the output, and who consumes it?** A dataset without a defined grain and a named consumer is a liability. The reviewer should be able to name the downstream table or report and say what changes if the grain changes.
3. **What happens when it fails?** Failure is not an edge case. The design should say how a failed run is detected, whether it retries, whether it can be reprocessed from the raw layer, and how long recovery takes.
4. **What does it cost at scale?** A design that works on a thousand rows and collapses on a billion is not a design. The reviewer should ask about partitioning, incremental processing, and the expected compute and storage footprint.
5. **How will we know the data is right?** Validation checkpoints — row counts, null rates, reconciliation against the source — belong in the design, not as an afterthought.

A design review that cannot answer these five questions is a discussion, not a review. Send it back with the questions written down.

## Reviewing SQL and transformations

SQL deserves its own attention in review, because it is where most pipeline logic lives. Three checks catch most problems:

**The grain check.** Read the SELECT and the GROUP BY together and ask: is each output row what I think it is? A missing grouping key or an extra join can change the grain silently. Count the output rows on a sample and compare them with what the grain implies.

**The filter check.** Every WHERE clause is a decision to drop data. Ask whether the filter is intentional and documented. A filter that removes nulls, for example, is a data quality decision — it should be visible, not buried in a predicate.

**The cost check.** Read the query plan, not just the query. A full scan of a partitioned table, a sort on an unpartitioned key, or a join that shuffles the largest table first will show up in the plan before it shows up in the bill. On a lakehouse, Z-ordering and liquid clustering make some of these cheaper, but they do not fix a query that reads everything to return a little.

For transformations in Python or PySpark, the same instincts apply: check the partitioning, check the shuffle, and check that the code handles skewed keys and null values explicitly rather than by accident.

## A checklist for reviewers

A short, shared checklist makes reviews consistent and fast. Ours fits on one page:

- Does the change produce the correct result on the full data shape, not just the sample?
- Are the join keys and the output grain correct?
- Is there a validation checkpoint — row counts, null rates, reconciliation?
- Can the run be reprocessed from the raw layer if it fails?
- Is the cost reasonable for the data volume and the run frequency?
- Can the next engineer read it and explain it back?
- Is the change tested, with expected and actual results shown?

A checklist is not a substitute for judgment. It is a way to make sure the obvious questions are never skipped because the reviewer was in a hurry.

## How reviews upskill a team

The best thing a review does is teach. When I mentor engineers, the review is where the teaching happens — not in a lecture, but in a comment on a real change: why this join duplicates rows, why this shuffle is avoidable, why this validation matters. The engineer who gets a careful review writes a better change next time, and eventually gives careful reviews to others.

That only works if reviews are respectful and specific. "This is wrong" teaches nothing. "This join will duplicate rows when the dimension has two records for the same key — here is a sample that shows it" teaches everything. A review culture that is fast, specific, and kind is a force multiplier: it is how a team of fifteen engineers ships pipelines that a lead can stand behind.

## Common mistakes

- **Reviewing style instead of correctness.** Formatting is automated. Correctness, cost, and recoverability are not.
- **Approving without running anything.** A review that never asks for evidence — sample output, row counts, a test result — is a rubber stamp.
- **Skipping the design review.** A bad design reviewed late costs ten times more than the same design reviewed early.
- **Treating the review as a gate instead of a conversation.** The goal is a better pipeline and a better engineer, not a blocked pull request.
- **Reviewing only the diff.** A change that is correct in isolation can break the pipeline it lands in. The reviewer should understand what the change touches downstream.

## Related Reading

- [Git command cheatsheet](/blog/git-command-cheatsheet/) — the version control workflow reviews happen inside.
- [continuous integration](/blog/continuous-integration/) — automated checks that support human review.
- [ETL testing](/blog/etl-testing/) — verifying transformations beyond reading them.
- [data quality](/blog/data-quality/) — the correctness reviews are trying to protect.
- [data pipeline fundamentals](/blog/data-pipeline/) — the systems under review.
- [SQL joins](/blog/sql-joins/) — a frequent source of silent duplication bugs.

## Key Takeaways

- A pipeline bug usually runs fine and writes wrong data — correctness is the first review question, not an afterthought.
- Review join keys and output grain, cost and data volume, testability, and readability — in that order.
- A design review should answer five questions: source of truth, output grain, failure behavior, cost at scale, and how correctness is verified.
- Read the query plan, not just the query, when reviewing SQL.
- A short shared checklist keeps reviews consistent; specific, respectful comments turn reviews into mentoring.

## Resources

- Google Engineering Practices — How to Do a Code Review — https://google.github.io/eng-practices/review/
- GitHub Docs — About Pull Request Reviews — https://docs.github.com/en/pull-requests/collaborating-with-pull-requests/reviewing-changes-in-pull-requests/about-pull-request-reviews
- Databricks — CI/CD for Data Pipelines — https://docs.databricks.com/en/dev-tools/ci-cd.html
- dbt Docs — Testing Data Models — https://docs.getdbt.com/docs/build/tests
