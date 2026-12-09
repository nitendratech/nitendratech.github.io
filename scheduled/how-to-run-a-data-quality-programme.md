---
title: "How to Run a Data Quality Programme: Who Owns the Rules?"
description: "Run a data quality programme with ownership: quality dimensions, Critical Data Elements, owner-steward-custodian split, and metrics with denominators."
pubDate: 2028-03-08
author: "nitendratech"
category: "Data Engineering"
subcategory: "Data Governance"
draft: false
tags: ["data-quality", "data-governance", "data-engineering", "metadata"]
image: "/images/featured/how-to-run-a-data-quality-programme.jpg"
imageAlt: "How to Run a Data Quality Programme: Who Owns the Rules?"
---

This is a general explainer based on public framework sources, not a description of any specific organisation's programme.

A data quality programme is a managed set of explicit rules, owners, thresholds, and remediation commitments that keeps data fit for decisions and reports that depend on it. It is not a dashboard, a one-off cleansing project, or a tool purchase. Those can support a programme, but none is the programme.

The defining question is ownership. For every important rule, someone must own what it means, someone must ensure the check runs and alerts the right person, and someone must explain the overall position to senior governance. When any is missing, quality is no one's job in practice.

## Quality Is Measured on Dimensions, Not Opinions

Data quality is measured on dimensions — the DAMA-DMBOK set is accuracy, completeness, consistency, timeliness, validity, and uniqueness. A programme turns each relevant dimension into explicit rules for a dataset or critical field.

An explicit rule states what is checked, the threshold that counts as passing, the owner, and the remediation service level. For example, a generic completeness rule might require a field to be populated above an agreed threshold for a daily feed to be publishable. A validity rule might require a code to contain only values from an agreed reference list. A timeliness rule might require data to arrive by an agreed time for a downstream report.

Without a threshold, a check is an observation. Without an owner, a failure is a notification no one must act on. Without a remediation commitment, the same failure can recur daily.

## The Ownership Question

The governance question is not "is there a dashboard?" It is: who owns the rule, who is paged when it fails, and who may grant an exception — especially for a regulatory report?

Those are different people. The person who understands what a value should mean is rarely the person who should be paged when a pipeline job fails. The person who fixes the pipeline should not decide that a known failure is acceptable in a submitted report. That decision carries business and regulatory accountability, and must sit with a business owner, visibly, with a record.

Ask those three questions when a rule is created, not after its first failure. If answers are vague — a team name, a shared mailbox — the rule is not yet owned.

## Why Unowned Quality Fails

Regulators and auditors test ownership directly. BCBS 239 includes Principle 3 on accuracy and integrity and Principle 7 on report accuracy. Both fail on unowned quality: if no one can say who defined accuracy for a report's inputs, who verified it, and who accepted a known defect, accuracy is an assertion, not a demonstrable control. SOX creates a similar test for financial reporting data.

Quality is also a product promise in data-as-a-product and data mesh models. If no owner stands behind a product's freshness or completeness commitment, consumers build private checks, trust erodes, and the organisation pays for the same assurance many times over. Unowned quality transfers risk silently to whoever consumes the data last.

## Tier the Programme: Critical Data Elements First

No programme can give every field the same intensity of control, and it should not try. Critical Data Elements — the subset feeding risk, finance, and regulatory outputs — get stricter rules, closer monitoring, and formal change control than general analytics data. A programme tiers its effort, starting with Critical Data Elements first.

Tiering makes the programme credible and measurable: you can state what proportion of critical elements are under managed rules. Lower tiers get lighter treatment: periodic profiling, basic checks, and a route to promotion if use changes. With no tiering, effort spreads thinly and the most consequential data gets no more attention than the least.

## The Ownership Split in Practice

The core is a three-way split, written down role by role.

The domain data owner or steward owns the rule's meaning and threshold — what "good" is. The Data Owner is a business role, senior and accountable for a domain or dataset. The Data Steward operationalises the owner's decisions: definitions, triage, and metadata. Together they decide whether a threshold tightens or an exception can be granted.

Data engineering owns implementation and alerting: the check runs in the right place, and the right person is paged on failure. This is the Data Custodian — the IT and data engineering function implementing controls. A Lead Data Engineer is usually custodian, sometimes steward, and rarely owner. That clarity protects engineers from accountability for business meaning they did not set, and protects the business from assuming an engineer silently accepted a reporting risk.

The governance office owns the scorecard roll-up reported to the Data Governance Council. It does not own individual rules or fixes. It owns consistency: comparable scorecards, honest coverage reporting, and recurring failures reaching the council as a governance issue, not just a backlog item.

When a rule fails before a deadline: engineering confirms fact and impact, the steward triages and proposes options, and the owner decides — hold publication, publish with a disclosed limitation, or grant a time-bound exception.

## How the Programme Runs Day to Day

Start with profiling to discover current state before setting thresholds, so thresholds are set against reality. Add quality and observability tooling to run checks continuously and surface trends. Use contract-style checks inside pipelines, so producer–consumer expectations are tested at handover, not downstream.

Choose deliberately between quarantine and fail-fast. Fail-fast stops a pipeline when a critical rule breaks, protecting consumers at the cost of timeliness. Quarantine diverts suspect records and lets the clean remainder proceed, protecting timeliness at the cost of completeness that must be explained. Critical regulatory data often justifies fail-fast; high-volume operational data often justifies quarantine.

Maintain scorecards per Critical Data Element, and an issue log linked to lineage so impact is visible.

## Metrics That Mean Something

Report coverage with denominators, not vanity counts. "We run 500 checks" means nothing. Reporting what percentage of Critical Data Elements have passing rules means something, because the denominator shows what is not covered.

Useful metrics include the proportion of Critical Data Elements with an owned, thresholded rule, pass rates for the critical tier, open issues by severity and age, exceptions past expiry, and time to remediate. Together they show whether quality is improving and whether ownership is working.

## Related Reading

- [Data quality basics](/blog/data-quality/) — the dimensions every programme measures.
- [Improving data quality](/blog/improving-data-quality/) — practical checks inside pipelines.
- [What Great Expectations is](/blog/what-is-great-expectations/) — contract-style validation tooling.
- [The data steward role](/blog/data-steward/) — stewardship inside the ownership split.
- [Metadata governance for big data](/blog/metadata-governance-bigdata/) — scorecards, lineage, and coverage reporting.
- [Learning data profiling](/blog/learn-data-profiling/) — profiling before thresholds are set.

## Key Takeaways

- Data quality is measured on accuracy, completeness, consistency, timeliness, validity, and uniqueness — through explicit rules with thresholds, owners, and remediation commitments.
- For every critical rule, answer in advance: who owns it, who is paged when it fails, and who may grant an exception.
- The owner or steward owns meaning and threshold; data engineering owns implementation and alerting; the governance office owns the scorecard roll-up.
- A Lead Data Engineer is usually custodian, sometimes steward, and rarely owner — and that clarity protects everyone.
- Tier the effort: Critical Data Elements feeding risk, finance, and regulatory outputs come first.
- Report coverage with denominators, such as the percentage of Critical Data Elements with passing rules, not vanity counts.

## Resources

- DAMA International — Body of Knowledge (DAMA-DMBOK) — https://www.dama.org/cpages/body-of-knowledge
- Basel Committee — BCBS 239 principles — https://www.bis.org/publ/bcbs239.htm
- Great Expectations Documentation — https://docs.greatexpectations.io/
