---
title: "What is a Data Governance Council, and What Does a CDO Actually Do?"
description: "A data governance council approves data policies and resolves ownership disputes, while the chief data officer owns data strategy and accountability."
pubDate: 2027-10-13
author: "nitendratech"
category: "Data Engineering"
subcategory: "Data Governance"
draft: false
tags: ["data-governance", "metadata", "data-engineering", "career"]
image: "/images/featured/data-governance-council-and-role-of-cdo.jpg"
imageAlt: "What is a Data Governance Council, and What Does a CDO Actually Do?"
---

A Data Governance Council is a cross-functional decision body for data, and a Chief Data Officer, or CDO, is the executive accountable for data strategy and governance. Without named accountability of this kind, governance tends to become a wiki: well written, rarely followed, and unclear when two teams disagree. The council and the CDO exist to make decisions, assign ownership, and resolve disputes.

Many organisations now formalise these structures, but prevalence is not the argument. The reason to have these roles is to make accountability explicit.

## What a Data Governance Council Does

A Data Governance Council, sometimes called a Data Governance Board, brings together representatives from business, data, security, privacy, legal, and risk. Because it is cross-functional, it can decide questions that no single team should decide alone.

Its core work has three parts. First, it approves policies. Those policies set the rules that data owners, stewards, and engineering teams then implement in their domains and platforms. Second, it resolves definition and ownership disputes. When two domains disagree about what a term means or who owns a dataset, the council is the place where that disagreement is settled rather than left to drift. Third, it prioritises remediation. When there are more quality, lineage, or ownership gaps than teams can fix at once, the council helps decide what gets fixed first.

To do that work well, a council needs a charter, terms of reference, and a decision log. The charter explains why it exists and what it may decide, the terms of reference explain how it meets and escalates, and the decision log records what was decided so questions are not relitigated from memory.

## What a CDO Actually Does

The CDO is the executive accountable for data strategy and governance. In banks, the role is often paired with a Chief Data & Analytics Officer title, reflecting a combined remit for governance and analytics. The important point is executive accountability: someone senior owns the direction of travel, the governance model itself, and escalation when domain-level decisions cannot resolve an issue.

That does not mean the CDO personally defines every term or approves every dataset. It means the CDO is accountable for whether a functioning system exists: clear roles, a working council, current policies, and prioritised remediation. An escalation reaches the CDO when an owner-level or council-level decision could not settle it.

The CDO should not be confused with supporting roles. The Data Governance Office provides programme staff. The Data Protection Officer, or DPO, is a statutory and independent role, and is not the same as the CDO. Other supporting functions include the CISO, Model Risk, and a Data Quality lead.

## The Roles Beneath the Council: Owner, Steward, and Custodian

Most governance confusion happens not at council level, but in three roles that are often blurred.

A Data Owner is a senior business role, accountable for a domain or dataset. The owner is accountable for its definition, its classification, who may access it, whether its quality is fit for its intended use, and its retention. This is a business role, not an engineering role, because the judgements involved are about meaning, use, and risk.

A Data Steward operationalises the owner's decisions. Stewards maintain definitions in the glossary, triage quality issues, review access requests, and curate metadata. If the owner decides what should be true, the steward does the day-to-day work that keeps it true.

A Data Custodian implements the controls. This is typically an IT, platform, or data engineering role: storage, access enforcement, backup, masking, and lineage capture. Custodians make a decision real in systems, but implementing a control is not the same as owning the business decision behind it.

That distinction explains a common failure. A Lead Data Engineer is usually a custodian, sometimes a steward, and rarely the owner. Confusing custodian with owner is described in governance practice as the most common governance failure, because it leaves engineering teams approving their own definitions, access, and fitness judgements without business accountability.

For example, for a marketing dataset, a business owner is accountable for what its key terms mean and who may use it, a steward keeps definitions current, and a data engineer, as custodian, builds the storage, access controls, and lineage that enforce those decisions.

## How the Model Works in Practice

In practice, stewardship has to be recorded where engineers and users will see it. Owner, steward, and custodian should be recorded in the catalog for each dataset, and those fields should be treated as mandatory metadata, not optional extras. If a critical dataset has no named owner in the catalog, that is a governance gap to fix, not a detail to overlook.

Escalation should also be predictable. The normal path is owner first, then the council if the owner cannot resolve it or the issue crosses domains, then the CDO if it still needs executive resolution. A clear path prevents two unhelpful extremes: every small question going straight to the top, and important disputes having nowhere to go.

## What This Means for a Data Engineer and a Data Leader

A data leader does not need to run the council to work well inside this model. They do need to respect its boundaries.

First, name the owner and the steward for every critical dataset you ship. If you cannot name them, raise that gap before the dataset is treated as trusted. Second, never approve your own access, or your own definition change, for a regulated report. That separation is not bureaucracy. It is what keeps a custodian from quietly becoming an unaccountable owner.

Used well, the council and the CDO make a data leader's job easier. Definitions get settled once, ownership is visible in the catalog, and disputes have a legitimate place to go. That is far more effective than trying to govern data through documentation alone.

## Related Reading

- [What is Data Steward?](/blog/data-steward/) — The steward role beneath the council.
- [Metadata Governance for Big Data Clusters](/blog/metadata-governance-bigdata/) — Metadata governance the council oversees.
- [What is Data Privacy, and Why is it important?](/blog/data-privacy/) — Privacy accountability in governance structures.
- [What is a Data Platform?](/blog/data-platform/) — Platform decisions governance bodies approve.
- [Why Do Organizations Need Data Analysts?](/blog/organizations-data-analysts/) — How analyst organizations relate to governance.
- [What is Data Engineering and Why It is Important? A Guide for a career in Data Engineering](/blog/data-engineering/) — Engineering work governance policies constrain and enable.

## Key Takeaways

- A Data Governance Council is a cross-functional decision body that approves policies, resolves definition and ownership disputes, and prioritises remediation.
- A CDO is the executive accountable for data strategy and governance; in banks the role is often paired with a Chief Data & Analytics Officer remit.
- A Data Owner is a senior business role accountable for definition, classification, access, quality fitness, and retention for a domain or dataset.
- A Data Steward operationalises the owner's decisions, while a Data Custodian, often in IT, platform, or data engineering, implements the controls.
- A Lead Data Engineer is usually a custodian, sometimes a steward, and rarely the owner; confusing custodian with owner is a common governance failure.
- Stewardship should be recorded in the catalog per dataset, with escalation running from owner to council to CDO.

## Resources

- DAMA Body of Knowledge — https://www.dama.org/cpages/body-of-knowledge
- Microsoft Purview documentation — https://learn.microsoft.com/en-us/purview/
- Databricks Unity Catalog documentation — https://docs.databricks.com/en/data-governance/unity-catalog/index.html
