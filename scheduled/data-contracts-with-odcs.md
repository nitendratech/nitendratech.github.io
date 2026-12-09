---
title: "Data Contracts with ODCS: Enforceable Interfaces for Data Products"
description: "Data contracts with the Open Data Contract Standard: ODCS YAML structure, versioning, breaking changes, freshness SLAs, quality rules, and CI enforcement."
pubDate: 2027-06-14
author: "nitendratech"
category: "Data Engineering"
subcategory: "Data Governance"
draft: false
tags: ["data-governance", "data-quality", "data-engineering", "metadata", "data-pipeline"]
image: "/images/featured/data-contracts-with-odcs.jpg"
imageAlt: "Data Contracts with ODCS: Enforceable Interfaces for Data Products"
---

A data contract is the agreement between the team that produces a dataset and the teams that consume it: what the data contains, what quality it guarantees, and how it may change. The Open Data Contract Standard (ODCS) turns that agreement into a machine-readable file — a single YAML document that describes a dataset's structure, semantics, quality rules, ownership, and service guarantees. The point of the standard is not the YAML. The point is that a contract written in ODCS can be enforced: checked in CI, tested on every change, and versioned like code, so a breaking change fails a build instead of breaking a dashboard at 2 a.m. This post is about ODCS specifically — the standard, its structure, and how it is enforced — not a general introduction to data contracts.

## Key Concepts

### What ODCS is

ODCS is an open standard for data contracts, maintained under the Linux Foundation. A contract written in ODCS is a YAML file that describes one dataset: its schema, its meaning, its quality rules, its service-level guarantees, its owners, and the servers where the data lives. Because the contract is a file, it lives in version control next to the pipeline code, it is reviewed in pull requests, and it is validated by tooling — the `datacontract` CLI can lint a contract, test a dataset against it, and export it to other formats. The standard is deliberately vendor-neutral: the same contract can describe a Delta table, a Snowflake table, or a Kafka topic.

### The ODCS YAML structure

A contract has a small set of top-level sections, and knowing them is the fastest way to read any ODCS file. **Dataset** identifies the dataset and its owner, with a description of what it is and what it is for. **Schema** lists the fields, their types, whether they are required, and any constraints such as uniqueness or allowed values. **Quality** states the rules the data must satisfy — freshness, completeness, accuracy, and custom checks — each with a threshold. **Service level agreement (SLA)** states the guarantees: how fresh the data must be, how often it updates, and what happens when the guarantee is missed. **Roles** names the people and teams: the owner, the stewards, the consumers. **Servers** names where the data lives: the platform, the database, the table or topic. **Price and support** are optional but common in enterprise contracts: what the dataset costs to run and who to contact when it breaks. The interview answer is not a recitation of section names; it is the idea that every one of those sections is a promise a machine can check.

### The contract as an interface

The useful mental model is an API contract. A REST API has a schema, a version, and a breaking-change policy; consumers build against it because the producer promises not to change it silently. A data contract does the same for a dataset. The producer owns the contract; the consumers depend on it; and a change to the dataset that breaks the contract is a breaking change to the interface, not a private implementation detail. That is why principal-level postings ask for contracts as *enforceable* interfaces with named owners, named consumers, enforceable quality rules, freshness expectations, and an explicit breaking-change policy. A wiki page describing a table is documentation. A versioned, tested contract is an interface.

### Versioning and breaking-change policy

Contracts are versioned, and the version carries meaning. A backward-compatible change — adding a nullable column, adding a new value to an enumeration that consumers ignore — bumps the minor version and is safe to ship. A breaking change — renaming a column, changing a type, removing a field, tightening a constraint — bumps the major version and requires a migration: the old version stays available for a deprecation window while consumers move. The policy itself belongs in the contract or in the team's standards: what counts as breaking, how long a deprecated version lives, and who approves a major version. The interview point is the deprecation window: a breaking change with no window is a production incident; a breaking change with a window and a named owner is a managed migration.

### SLA and SLOs: freshness, completeness, and support

The SLA section is where the contract becomes an operational promise. **Freshness** states how old the data may be — for example, no more than one hour behind the source. **Update frequency** states how often new data lands. **Completeness** states what fraction of expected records must be present. **Availability** states when the dataset must be queryable. Each guarantee needs two things interviewers check: a measurement (how freshness is computed — usually the difference between the event timestamp and the load timestamp) and a consequence (an alert, a ticket, a named on-call). An SLA without measurement is a wish; an SLA with measurement and an alert is a contract. SLOs are the targets inside the SLA — the numbers you actually monitor — and the distinction matters when someone asks how you know the contract is being kept.

### Enforcement in CI: contract tests as code

A contract that is never tested is documentation with extra steps. Enforcement happens in CI, on every pull request that touches the pipeline or the contract. The `datacontract` CLI lints the contract file for validity and can test a dataset against it — schema matches, quality rules pass, SLA definitions are present. dbt model contracts add a second layer: the model declares its schema in the dbt project, and dbt fails the build if the model produces anything different, which catches a breaking change before it reaches production. Data-quality tools add a third layer: expectations (a column must not be null, a value must be in a set, a row count must be within a range) run as tests against the produced data. The pattern is the same at every layer: the rule is written once, in a file, and a machine checks it on every change.

### Schema and quality rules as code

Writing rules as code has one advantage that matters more than the others: the rules are reviewed, versioned, and tested like any other code. A quality rule written in a contract file goes through the same pull request as the pipeline change that affects it, so the reviewer sees both together. A rule written in a dashboard or a runbook does not. The practical shape: the contract declares the schema and the quality thresholds; the pipeline's tests assert them; the orchestrator runs the tests before promoting the data to the gold layer. When a test fails, the data does not promote — the failure is caught at the boundary, not discovered by a consumer.

### Contracts, data products, and governance

A data product is a dataset packaged for consumption: governed, documented, quality-tested, with a named owner. A contract is the interface that makes the packaging real — it is the document that says what the product guarantees. Governance tools complete the picture: a catalog (Unity Catalog, or an open catalog) records the contract and its lineage, access control enforces who may read the data, and lineage shows which consumers depend on which contract version, so a breaking change can be planned against the real consumer list instead of a guess. The interview framing: the contract is the interface, the data product is the packaged dataset, and governance is the system that records both and enforces access.

## Common Mistakes

- **Writing the contract and never enforcing it.** A contract file that no CI job reads is documentation with extra steps. If nothing fails a build when the contract is violated, you do not have a contract — you have a wiki page in YAML.
- **No breaking-change policy.** Versioning without a policy is decoration. The policy — what counts as breaking, the deprecation window, who approves a major version — is the part that prevents incidents.
- **An SLA without measurement.** Freshness, completeness, and availability guarantees need a metric and an alert. An SLA nobody measures is a wish, and it will be the first thing a consumer quotes back when data is late.
- **Treating the contract as the producer's document.** A contract is an interface between a producer and named consumers. If the consumers were not involved in writing it, it will promise the wrong things.
- **Confusing a contract with a schema.** The schema is one section. Quality rules, SLA, ownership, and servers are the parts that make it a contract rather than a table definition.
- **Big-bang rollout.** Trying to write contracts for every dataset at once fails. Start with the five most-consumed datasets, enforce those, and expand — the pattern that works is one enforced contract, then ten, not a hundred unenforced ones.

## Related Reading

- [Data Quality](/blog/data-quality/) — The guarantees contracts make explicit.
- [Improving Data Quality](/blog/improving-data-quality/) — Practices contracts help institutionalize.
- [What Is Great Expectations?](/blog/what-is-great-expectations/) — Quality validation tooling contracts can drive.
- [Metadata Governance in Big Data](/blog/metadata-governance-bigdata/) — Governance around contract metadata.
- [Data Pipeline](/blog/data-pipeline/) — Where contract checks run.
- [Data Steward](/blog/data-steward/) — Ownership roles contracts depend on.

## Key Takeaways

- ODCS is a machine-readable contract format — a YAML file describing schema, quality, SLA, roles, and servers — so a contract can be versioned, reviewed, and tested like code.
- The contract is an interface, like an API: the producer owns it, consumers depend on it, and a breaking change is a change to the interface, not a private edit.
- Versioning follows API rules: backward-compatible changes bump the minor version; breaking changes bump the major version and ship with a deprecation window.
- An SLA is only real if it is measured: freshness, completeness, and availability each need a metric and an alert.
- Enforcement happens in CI: the `datacontract` CLI, dbt model contracts, and data-quality tests check the contract on every change, before data promotes.
- Start with the most-consumed datasets and enforce those; a hundred unenforced contracts are worth less than five enforced ones.

## Resources

- Open Data Contract Standard (ODCS) — https://datacontract.com/
- ODCS specification (datacontract-cli docs) — https://github.com/datacontract/datacontract-cli/blob/HEAD/docs/docs/open-data-contract-standard.md
- dbt model contracts — https://docs.getdbt.com/docs/collaborate/govern/model-contracts
- dbt: Get started with dbt — https://docs.getdbt.com/docs/get-started-dbt
- OpenLineage — https://openlineage.io/
