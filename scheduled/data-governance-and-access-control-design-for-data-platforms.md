---
title: "Data Governance and Access Control Design for Data Platforms"
description: "Designing governance and access control for a data platform: classification, RBAC and ABAC, masking, lineage, audit, and erasure workflow design."
pubDate: 2027-10-06
author: "nitendratech"
category: "Data Engineering"
subcategory: "System Design"
draft: false
tags: ["data-governance", "data-privacy", "system-design", "data-engineering", "metadata"]
image: "/images/featured/data-governance-and-access-control-design-for-data-platforms.jpg"
imageAlt: "Data Governance and Access Control Design for Data Platforms"
---

## The Problem and Requirements

Design the governance and access control layer for a company-wide data platform. The tension is structural: the platform exists to make data easy to use, and governance exists to make sure only the right people use it in the right ways. A design that only restricts will be routed around; a design that only enables will eventually produce a breach or a regulatory finding. Requirements: classify data by sensitivity, enforce access at the platform level rather than per-tool, support row- and column-level restrictions, keep a complete audit trail, and execute erasure and retention obligations across every copy of the data — including the backups and derived tables people forget.

Assume several hundred datasets, several consuming tools (warehouse, lakehouse, notebooks, BI), and at least one regulated data class — personal data under a privacy regime, or in finance and health care, an industry regime as well. Some interview loops add differential privacy for external data sharing; treat it as an extension for aggregate releases, not the core design.

## High-Level Architecture

**Classify.** Every dataset enters the platform through registration in the catalog with a classification: public, internal, confidential, restricted — plus tags for the specific sensitivities it carries (personal identifiers, contact data, financial data, health data). Classification is assigned at ingestion with automated detection (scanners that sample content for identifier patterns) confirmed by the dataset owner. Untagged data defaults to restricted access: unknown means locked, not open.

**Authorize.** A central policy engine decides access; enforcement happens at the data layer. The model combines role-based access control (RBAC) for the coarse structure — which teams and job functions can touch which domains — with attribute-based access control (ABAC) for the fine rules: this analyst may see this table, but only rows for her region, and only with the email column masked. Policies are defined once and enforced by the query engines and storage layer (through views, row filters, and column masking), so a user cannot bypass them by switching from the BI tool to a notebook. Access is granted to datasets and purposes, time-boxed for sensitive classes, and recertified on a cadence.

**Observe.** Lineage — which tables derive from which, which jobs and users touched them — is captured automatically from the platform's execution, not documented by hand. An immutable audit log records every access decision and every query against restricted data. Lineage and audit together answer the two questions every incident and regulator asks: where did this data go, and who saw it?

**Erase and retain.** Retention policies attach to classifications and execute automatically. Erasure requests resolve through lineage: the subject's records are located in source tables, derived tables, feature stores, and exports, then deleted or anonymized, with the table format's deletion capabilities doing the physical work and a completion report proving it. Legal holds override retention where required.

## Key Design Decisions and Trade-Offs

The first decision is enforcement point. Enforcing in each BI tool is quick and leaky; enforcing at the storage and engine layer is slower to build and actually works. Choose layer enforcement, and accept the consequence: engines that cannot enforce row and column policies cannot be connected to restricted data at all.

The second decision is masking versus separate datasets. Maintaining a de-identified copy of every sensitive table doubles pipelines and drifts out of sync; dynamic masking over one governed table keeps one source of truth but pushes complexity into the policy engine and can surprise analysts (aggregates computed over masked values). The practical design: dynamic masking for interactive access, and separately materialized, minimized datasets for the specific approved uses (model training, external sharing) where reproducibility matters.

The third decision is how access gets granted. Ticket-based manual approval does not scale and quietly becomes rubber-stamping; fully automated approval against purpose and classification scales but needs strong purpose definitions. The middle path most platforms land on: automated approval for low-sensitivity data with post-hoc audit, human approval from the data owner for restricted data, and expiry by default so access decays unless renewed.

## Reliability, Quality, Governance, and Cost

Reliability: the policy engine is in every query's path — design it to fail closed for restricted data and fail open (with alerting) for public data, and cache policy decisions so an engine outage does not take down all analytics. Quality: governance metadata is data, and it rots — schedule classification reviews, scan for untagged new tables, and measure the share of datasets with owners and current certifications as platform health metrics. Cost: lineage capture, audit storage, and scanning are real platform costs; audit logs need their own retention design or they become the largest dataset you own. Governance of the governance system — who can change policies, with what approval — is itself part of the design: policy changes are code, reviewed and versioned like any other production change.

## Failure Modes

A new table lands without classification and a dashboard exposes it — prevented by default-restricted registration and by scanners that quarantine untagged data. A service account with broad rights is shared by a whole team — prevented by per-workload identities and audit that attributes queries to humans through the tools. An erasure request deletes the warehouse copy but the data survives in a notebook export and a feature store — mitigated by lineage-driven erasure and by treating exports as governed events, acknowledging honestly that perfect recall of every copy is an aspiration the design approaches rather than guarantees. Policy drift between engines — one enforces row filters, another does not — is prevented by the single-enforcement-layer decision and by conformance tests per engine.

## Lead Versus Principal Depth

A Lead designs classification, access control, and audit for a platform or domain, and implements masking and retention in pipelines. A Principal designs the company-wide governance operating model: the classification taxonomy, the policy-as-code standard, the exception process and its expiry, alignment with legal and compliance on what the regulations actually require (versus what engineers assume), and governance metrics reported to leadership. At Principal level, expect to discuss governance as an adoption problem — self-service with guardrails — rather than a gate.

## Related Reading

- [What is Data Privacy, and Why is it important?](/blog/data-privacy/) — Privacy principles behind access design.
- [What is the Best Way to Secure a Big Data cluster?](/blog/security-bigdata/) — Security considerations for big data platforms.
- [Metadata Governance for Big Data Clusters](/blog/metadata-governance-bigdata/) — Metadata governance at platform scale.
- [What is Data Steward?](/blog/data-steward/) — Stewardship in access decisions.
- [What is a Data Platform?](/blog/data-platform/) — The platform this governance layer protects.
- [What is Data Lake? Feature and Architecture](/blog/learn-datalake/) — Data lake foundations for governed access.

## Key Takeaways

- Classify at ingestion; untagged data defaults to restricted, not open.
- Enforce at the data layer with RBAC for structure and ABAC for row and column rules — never per BI tool.
- Lineage and audit are captured automatically, or they do not exist when you need them.
- Erasure and retention resolve through lineage and include derived data and feature stores.
- Governance that blocks everything gets routed around; design self-service with guardrails.

## Resources

- AWS Lake Formation documentation — https://docs.aws.amazon.com/lake-formation/latest/dg/what-is-lake-formation.html
- Databricks Unity Catalog documentation — https://docs.databricks.com/en/data-governance/unity-catalog/index.html
- Microsoft Purview documentation — https://learn.microsoft.com/en-us/purview/
