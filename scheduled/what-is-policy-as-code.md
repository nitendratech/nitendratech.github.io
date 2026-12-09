---
title: "What is Policy-as-Code?"
description: "Policy-as-code means writing governance, access, and quality rules as version controlled code that systems check automatically. How it works in practice."
pubDate: 2029-03-07
author: "nitendratech"
category: "Data Engineering"
subcategory: "Data Governance"
draft: false
tags: ["data-governance", "data-privacy", "devops", "data-engineering"]
image: "/images/featured/what-is-policy-as-code.jpg"
imageAlt: "What is Policy-as-Code?"
---

Policy-as-code is the practice of defining governance rules, who can access data, how long it is kept, what quality it must meet, how sensitive data is labeled, as code, stored in version control and checked automatically by machines instead of by people in review meetings.

The idea comes from infrastructure as code. Just as server configuration moved from manual checklists into declarative files, governance rules move from policy documents and ticket approvals into executable definitions. A rule written in code can be tested, reviewed in a pull request, rolled back, and applied the same way every time. A rule that lives only in a PDF cannot.

For data engineers, policy-as-code matters because data platforms now change too fast for manual governance. New tables, new consumers, and new AI workloads appear weekly. If every change needs a human review board, governance becomes either a bottleneck or a formality. Encoding the rules lets the platform enforce them continuously.

## How Policy-as-Code Works

A policy-as-code system has three parts: a language for writing rules, an engine that evaluates them, and enforcement points where decisions are made.

The best-known engine is **Open Policy Agent (OPA)**, an open source, general-purpose policy engine. Policies in OPA are written in **Rego**, a declarative language designed for expressing rules over structured data. A Rego policy answers questions such as: given this user, this dataset, and this action, is it allowed? The input is JSON-like data describing the request; the output is a decision, allow, deny, or a set of obligations.

A simplified example of the thinking, in plain terms:

- Input: a query from a user in the "marketing analyst" group, requesting a table tagged `classification: pii`.
- Policy rule: users may read PII-tagged tables only if their group is on the approved list for that classification.
- Decision: deny, and log the attempt.

The same pattern works beyond access control. Policies can require that every new table has an owner and a classification tag, that retention periods match the data class, that a pipeline deployment fails if a schema change drops a column used downstream, or that an AI training dataset contains no tables tagged as restricted.

## Where Policies Are Enforced

Enforcement points are where policy-as-code becomes real. Common ones for data platforms include:

- **Continuous integration checks:** a pull request that creates a table without an owner, a description, or a classification tag fails the build.
- **Data catalogs:** the catalog evaluates policies when a dataset is registered or when access is requested, and can require tags before a dataset becomes discoverable.
- **Query and access layers:** the engine in front of a warehouse or lakehouse checks each request against access policies based on user, group, and data classification.
- **Pipeline deployment:** infrastructure and pipeline changes are checked before deployment, so a change that widens access or disables encryption never reaches production.

Because the policies are code, the same rule is evaluated identically in a test environment and in production, which is the core advantage over manual review.

## Policy-as-Code, Governance-as-Code, and Data Contracts

Policy-as-code is the enforcement mechanism inside two broader ideas. **Governance-as-code** (sometimes called DataGovOps when it is folded into delivery pipelines) means managing the whole governance lifecycle, definitions, approvals, audits, through code and automation. Policy-as-code supplies the executable rules that make that practical.

It also complements **data contracts**. A contract states what a producer promises: schema, quality levels, retention. Policies are the checks that verify those promises and the access rules around them. Contracts describe intent; policies enforce it.

## Example Policies a Data Team Might Write

- Every table containing columns tagged as personally identifiable information (PII) must have encryption enabled and a named data owner.
- Access to tables tagged `restricted` is limited to named groups, and all access is logged.
- Tables tagged `financial reporting` must be retained for the period the compliance team specifies, and deletion jobs must refuse to run before that date.
- A new dataset cannot be published to the catalog without a classification tag and a freshness expectation.
- An extract for model training must exclude tables whose classification forbids AI use.

Each of these is small, testable, and reviewable, which is exactly the point. Governance stops being a quarterly audit and becomes part of the build.

## Benefits and Limits

The benefits are consistency (the same rule everywhere), speed (checks run in seconds, not meeting cycles), auditability (every rule change is a commit with an author and a reason), and testability (policies can be unit-tested against sample inputs before they are enforced).

The limits are real too. Not every governance judgment can be encoded, deciding whether a new use of data is ethical or lawful still needs humans. Policies also become code that must be maintained: badly written rules can block legitimate work, and teams need an exception process for the cases the rules did not foresee. Policy-as-code works best when it automates the clear, repetitive rules and escalates the genuinely ambiguous ones.

## A simple example

Suppose our rule says that tables with customer email addresses must be tagged as sensitive and must not be shared outside the company account. In a document, this rule depends on people remembering it. As policy-as-code, the rule runs in the pipeline. When an engineer creates a table with an email column and no sensitive tag, the check fails and the deployment stops with a clear message.

That message matters. It should say which rule failed and how to fix it. A check that only says "policy violation" teaches nothing and slows everyone down. Good policy code behaves like a helpful reviewer, not like a locked door.

We also need a way to handle exceptions. Sometimes a team has a valid reason to break a rule for a short time. The exception should be written in code too, with an owner and an expiry date. Then the exception is visible in review, and it ends on schedule instead of living forever.

## How to start small

Pick one rule that causes real pain today. Good first rules are simple: every production table needs an owner tag, public storage buckets are not allowed, or pipelines must declare a data classification.

Run the check in warning mode first. See how many violations exist. Fix the common ones, improve the message, and then switch the check to blocking mode. If we block everything on day one, teams will find ways around the system, and we will lose trust in the whole idea.

Policy-as-code works when the rules are few, clear, and close to the work. Ten good rules beat two hundred rules nobody understands.

## Related Reading

- [metadata governance](/blog/metadata-governance-bigdata/): Governance ideas policy-as-code automates.
- [data privacy basics](/blog/data-privacy/): Privacy rules that become machine checks.
- [security in big data systems](/blog/security-bigdata/): Access control in big data platforms.
- [continuous integration](/blog/continuous-integration/): Where policy checks run in a pipeline.
- [data quality fundamentals](/blog/data-quality/): Quality rules expressed as code.
- [Git command cheatsheet](/blog/git-command-cheatsheet/): Version control for policy definitions.

## Key Takeaways

- Policy-as-code means governance, access, and quality rules written as version-controlled code and checked automatically.
- Open Policy Agent, using the Rego language, is the best-known general-purpose engine for evaluating such policies.
- Enforcement points include CI checks, data catalogs, query layers, and pipeline deployments.
- It is the enforcement mechanism inside governance-as-code/DataGovOps, and it complements data contracts by verifying their promises.
- Typical data policies cover PII tagging, access by classification, retention, ownership, and AI-use restrictions.
- It automates clear, repetitive rules well; ambiguous legal or ethical judgments still belong with people.

## Resources

- Open Policy Agent documentation — https://www.openpolicyagent.org/docs
- Open Policy Agent: policy language — https://www.openpolicyagent.org/docs/policy-language
