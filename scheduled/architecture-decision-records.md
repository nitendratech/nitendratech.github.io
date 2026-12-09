---
title: "Architecture Decision Records: How Principal Engineers Document Trade-offs"
description: "Architecture decision records preserve why a system was built a certain way, which alternatives were rejected, and what trade-offs the team accepted."
pubDate: 2027-09-01
author: "nitendratech"
category: "Data Engineering"
subcategory: "System Design"
draft: false
tags: ["system-design", "software-engineering", "data-engineering", "distributed-systems"]
image: "/images/featured/architecture-decision-records.jpg"
imageAlt: "Architecture Decision Records: How Principal Engineers Document Trade-offs"
---

Every system carries decisions nobody remembers making. A team chose a lakehouse over a warehouse, picked a streaming engine, or settled on a partitioning scheme. Two years later, a new engineer asks why, and nobody can answer. The person who made the choice has moved on, and the reasoning is lost. Architecture decision records exist to prevent that loss.

## What Is an Architecture Decision Record?

An architecture decision record, or ADR, is a short document that captures one significant architectural decision: its context, the decision, the alternatives considered, and the consequences. It is deliberately small: one decision per record, written in plain language, stored alongside the code it describes.

Michael Nygard popularized the format, observing that architecture decisions are the hardest knowledge to recover after the fact. Code shows what was built. An ADR explains why it was built that way, which is the part that disappears first. A design document describes a system. An ADR describes a single choice inside it, and the reasoning behind it.

## The Structure of an ADR

An ADR follows a fixed template, which forces the author to answer the questions a future reader will ask.

**Title and status.** The title states the decision in a few words, such as "Use Delta Lake as the storage format for the gold layer." Status tracks the record through its life: proposed, accepted, deprecated, or superseded. A superseded record is never deleted. It stays in the set, linked to its replacement, so the history remains visible.

**Context.** The context describes the situation that forced a decision: the problem, the constraints, and the forces pulling in different directions. Good context is specific. It names the workload, the scale, the cost pressure, or the compliance requirement behind the decision. Vague context produces vague decisions.

**Decision.** The decision states what was chosen, in one or two sentences. It names the option and the scope it applies to. It does not argue. It states the outcome.

**Alternatives considered.** This section lists the rejected options, with a sentence on why each was rejected. It is the most valuable part of the record. Future readers rarely need to know what was chosen. They need to know what was already considered and ruled out, so they do not repeat the evaluation.

**Consequences.** The consequences section records what the decision costs and enables. It covers positive outcomes, negative outcomes, and risks. It also notes what would make the decision worth revisiting, such as a change in scale, a new capability, or a cost threshold being crossed.

## Evaluating Trade-offs: Latency, Throughput, Fault Tolerance, and TCO

A principal-level ADR evaluates a decision across four dimensions. Latency is the time a single operation takes. Throughput is the volume the system sustains. Fault tolerance is the behavior when components fail. Total cost of ownership covers compute, storage, operations, and the engineering time to run the system.

These dimensions pull against each other. Minimizing latency usually spends more on compute or caching. Maximizing fault tolerance adds replication, which costs storage and increases write latency. Minimizing cost often accepts slower recovery or weaker consistency. The ADR makes these tensions explicit rather than leaving them implicit.

The evaluation should be quantitative where possible. A latency target of 200 milliseconds at the 95th percentile is a real constraint. "Fast enough" is not. A cost figure of $40,000 per month is a real constraint. "Cheap" is not. Numbers make the decision testable: if measured latency or cost diverges from the ADR, the decision is a candidate for review.

## A Worked Example: Adopting a Medallion Lakehouse

The following example is illustrative. It shows how an ADR documents an architectural choice. It is not a record from any specific employer's system.

**Context.** The platform team runs batch pipelines that land raw data in object storage, transform it with Spark, and serve it from a warehouse. The raw layer has no schema enforcement, so malformed records reach downstream tables. The warehouse copy duplicates storage and adds a second system. Data volume grows at roughly 40 percent per year, and the team needs one governed storage layer for batch and interactive workloads.

**Decision.** Adopt a medallion architecture on a lakehouse platform, with bronze, silver, and gold layers as Delta Lake tables. Bronze holds raw data as landed. Silver holds cleaned, validated, deduplicated data. Gold holds business-ready aggregates. The warehouse copy is retired.

**Alternatives considered.** Keep the warehouse as the serving layer and treat the lake as staging only. Rejected because it preserves two systems, two cost centers, and the duplication that caused the original problem. Use plain Parquet files without a table format. Rejected because it provides no ACID transactions, no time travel, and no schema enforcement, which the silver layer's validation requires. Use Apache Iceberg instead of Delta Lake. Rejected because the team already operates Delta Lake in production, and the evaluation found no capability gap justifying a second table format.

**Consequences.** Positive: one storage layer, ACID transactions on every layer, time travel for debugging and reprocessing, and schema enforcement at silver. Negative: the team must learn table maintenance, including compaction and vacuum, and the gold layer needs a new serving pattern for dashboards that previously read from the warehouse. The decision is revisited if gold-layer query latency exceeds the 200-millisecond target for interactive dashboards, or if a new workload requires a second table format.

## The Closest Parallel in Practice

The discipline behind ADRs is the same discipline behind a high-level design document. In my own lakehouse work, I spearheaded and defended a high-level design document for a Databricks-on-AWS lakehouse through architecture and security review to production approval, and built the AWS Databricks lake foundation on medallion architecture. That review forced the same questions an ADR forces: what alternatives were considered, what the security trade-offs were, and what the cost and performance consequences would be.

The difference is durability. A design document is written once, approved, and then goes stale as the system evolves. ADRs are written continuously, one per decision, and they stay with the codebase. The design document captures the architecture at a point in time. The ADR set captures how it changed, decision by decision, and why.

## Why ADRs Outlive the People Who Wrote Them

Systems outlast teams. A platform built by one group is operated by another, and the second group inherits the constraints of decisions it did not make. Without a record, the new team treats those constraints as facts of nature. It works around them, or reverses them without knowing what will break.

An ADR set turns tribal knowledge into a searchable history. A new engineer can read the record for a partitioning choice and learn the alternative was tested and rejected. A reviewer can check a proposed change against accepted decisions, starting from the recorded reasoning instead of from zero. An auditor can trace a compliance-relevant choice to its justifying document.

The records also discipline the decision itself. Writing down the alternatives forces the author to consider them. Writing down the consequences forces acceptance of the cost. A decision that looks obvious in a meeting often looks less obvious when its consequences are written out, and that is when the record earns its keep.

## Common Mistakes

The most common mistake is writing ADRs for trivial choices. A library upgrade or a naming convention is not one. Reserve ADRs for choices that are expensive to reverse, affect several teams, or constrain future work.

The second mistake is writing the record after the fact, from memory. The context section is accurate only while the decision is fresh. A record written three months later reconstructs the reasoning instead of capturing it, and the alternatives become a guess.

The third mistake is letting the record set go stale. A superseded ADR must be marked superseded and linked to its replacement. A record set full of accepted decisions that no longer describe the system is worse than no record set, because it misleads the reader.

## Related Reading

- [What Is System Design? Interviews, Prep](/blog/what-is-system-design-and-how-interviews-work/) — How system design decisions are structured and evaluated.
- [What is a Data Platform?](/blog/data-platform/) — What a modern data platform includes and why it matters.
- [What is a Lakehouse Architecture?](/blog/what-is-lakehouse-architecture/) — The lakehouse pattern used in the worked example.
- [The Modern Data Stack: Empowering Data-Driven Organizations](/blog/modern-data-stack/) — The components that architecture decisions must fit together.
- [What is Data Engineering and Why It is Important? A Guide for a career in Data Engineering](/blog/data-engineering/) — The discipline behind the platform decisions in this post.
- [Non-Functional Requirements: Availability, Reliability, Scalability, Fault Tolerance](/blog/non-functional-requirements-for-system-design/) — Latency, reliability, and cost constraints that shape decisions.

## Key Takeaways

- An architecture decision record captures one significant decision: its context, the decision, the alternatives rejected, and the consequences.
- The alternatives section is the most valuable part, because it stops future engineers from repeating evaluations already completed.
- A principal-level ADR evaluates latency, throughput, fault tolerance, and total cost of ownership, with numbers where possible, keeping the decision testable.
- ADRs are written continuously, one per decision, and stored with the system they describe, making them durable in a way a one-time design document is not.
- The record set turns tribal knowledge into searchable history, and it disciplines the decision by forcing the author to state cost as well as benefit.
- ADRs are reserved for expensive-to-reverse choices, written while the decision is fresh, and kept current by marking superseded records and linking them to replacements.

## Resources

- Architecture Decision Records — https://adr.github.io/
- Documenting Architecture Decisions (Michael Nygard) — https://cognitect.com/blog/2011/11/15/documenting-architecture-decisions
- Architecture Decision Record Templates and Examples — https://github.com/joelparkerhenderson/architecture-decision-record
