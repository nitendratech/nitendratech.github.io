---
title: "Non-Functional Requirements Interview Questions and Answers"
description: "Interview questions and answers on non-functional requirements — availability vs reliability, nines and error budgets, SLOs vs SLAs, fault tolerance, scalability, and failure models."
pubDate: 2026-11-22
author: "nitendratech"
updatedDate: 2026-12-08
category: "Data Engineering"
subcategory: System Design
draft: false
tags: ["system-design", "interview-questions", "data-engineering"]
image: "/images/featured/non-functional-requirements-interview-questions.jpg"
imageAlt: "Non-Functional Requirements Interview Questions and Answers"
---

These questions cover the non-functional requirements from the companion post, "Non-Functional Requirements: Availability, Reliability, Scalability, Fault Tolerance." Interviewers expect precise definitions, the numbers behind the nines, and design patterns that hold when components fail. Each answer states the verdict first, then the systems reasoning and the failure mode that separates a memorized definition from production experience.

## Interview Questions

**Q: What is the difference between availability and reliability?**

**Uptime is not correctness.** Availability measures the fraction of time a system responds; reliability measures the probability that it responds correctly. A pipeline can run on schedule every night and still drop records, making it available but unreliable. Design for both: health checks and redundancy protect availability, while reconciliation, checksums, and validation protect reliability. The interview trap is quoting an uptime figure as proof that the data is right.

**Q: What does 99.9% availability mean in practice?**

**Nines are a budget.** Three nines allow about 8.76 hours of downtime per year, roughly 43 minutes per month. Each additional nine cuts the allowance by about ten times, so four nines permit about 52.6 minutes per year. Teams spend that budget on deploys, maintenance, and failures. The trap is promising five nines without pricing the redundancy, staffing, and change freezes that the promise requires.

**Q: What is an SLO, and how is it different from an SLA?**

**Measure, target, then commit.** An SLI is the measured indicator, an SLO is the internal target set for it, and an SLA is that target written into an agreement with consequences. If the SLI is the fraction of refreshes finished by 7 AM, the SLO might be 99.9%, and the SLA is the business commitment built on it. Setting the SLA tighter than the SLO leaves no room to react before breaching.

**Q: How do you design a system to be fault-tolerant?**

**Assume components will fail.** [Fault tolerance](/blog/non-functional-requirements-for-system-design/) combines redundancy, so no single loss is fatal; isolation, so one failure cannot cascade; and graceful degradation, so the system still does something useful. Detection completes the design, because an unnoticed failure is silent corruption, not tolerance. In a batch platform this means task retries, quarantine for bad data, and serving prior data with a clear staleness signal instead of serving nothing.

**Q: What is the difference between scalability and performance?**

**Speed now, growth later.** Performance describes how fast one unit of work completes at current load: latency and throughput today. Scalability describes behavior as load grows: whether ten times the data needs ten times the cost, a redesign, or neither. A single machine can answer in milliseconds and still fail to scale. The trap is optimizing query speed while ignoring partitioning, which decides whether growth stays linear.

**Q: What failure model should I assume in a design interview?**

**Name your failure model.** Most data platforms assume crash failures, where machines stop silently, plus corruption detection through checksums and reconciliation. Byzantine failures, where components behave arbitrarily or maliciously, rarely fit a data platform interview. Stating the model aloud shows that fault tolerance depends on assumptions. The trap is designing elaborate defenses against impossible failures while leaving ordinary disk, network, and process failures unhandled.

**Q: How do latency and throughput trade off against each other?**

**Batching trades latency for throughput.** Processing records one at a time minimizes delay but wastes capacity on per-record overhead. Batching amortizes that overhead and raises throughput, while every record waits for its batch to fill or flush. Streaming systems expose this directly through batch size and trigger intervals. The production failure is tuning for throughput alone, then missing a freshness deadline that consumers actually depend on.

**Q: What does the CAP theorem actually force you to choose?**

**Partitions force the choice.** When a network partition splits replicas, a system must either reject writes to preserve consistency or accept writes and reconcile divergent copies later. Without a partition, consistency and availability can coexist; CAP governs only the failure case. For analytical data, eventual consistency with versioned partitions usually wins. The trap is reciting "pick two of three" without explaining that partition tolerance is not optional in distributed systems.

**Q: How is durability different from availability?**

**Durability means data survives.** Availability asks whether the system answers now; durability asks whether acknowledged data still exists after crashes, disk loss, or site failure. Replication across failure domains, write-ahead logs, and backups with tested restores protect durability. A highly available system can still lose data permanently if every replica shares one failure domain. The trap is treating a successful write response as proof the data is safe.

**Q: When do you scale vertically instead of horizontally?**

**Scale up until it hurts.** Vertical scaling adds CPU, memory, or storage to one machine; it is simple and preserves single-node consistency, but it has a hard ceiling and a single point of failure. Horizontal scaling adds machines and removes the ceiling, at the cost of partitioning, coordination, and partial-failure handling. The trap is sharding early for imagined scale while paying distributed-systems costs on a workload one machine handles.

**Q: Why do retries require idempotency?**

**Retries must be safe.** Networks and processes fail after work succeeds but before the caller hears about it, so any retry can execute the same operation twice. Idempotent design makes the second execution harmless: deterministic partition writes, upserts keyed by natural identifiers, and deduplication on event IDs. Without it, retries convert a transient failure into duplicated rows and double-counted revenue. Exactly-once claims that ignore this are the classic interview trap.

**Q: What are RPO and RTO, and why do both matter?**

**Data loss versus downtime.** Recovery point objective limits how much data loss is acceptable, measured backward from the failure; recovery time objective limits how long restoration may take. Frequent snapshots shrink RPO, while rehearsed restore automation shrinks RTO, and each costs money independently. A platform can restore in minutes to data that is a day old. The trap is quoting one number and leaving the other undefined.

**Q: How does backpressure protect a streaming system?**

**Slow consumers must push back.** When producers outrun consumers, unbounded queues convert a speed mismatch into memory exhaustion and cascading failure. Backpressure propagates the slowdown upstream through bounded buffers, credits, or load shedding, so the system degrades predictably instead of collapsing. Partitioning by key preserves ordering where it matters while shedding or delaying the rest. The trap is adding a bigger queue, which only postpones the same failure at higher cost.

## Related Reading

- [What are Database Indexes?](/blog/database-indexes/) — What a database index is in SQL, how indexes are stored, how to create indexes in MySQL with a worked example, and the types of indexes — unique,…
- [What is Polyglot Persistence?](/blog/polyglot-persistence/) — Polyglot persistence uses multiple database technologies matched to different application requirements instead of one RDBMS as the default for…
- [Scala Programming Language](/blog/scala-programming-language/) — An introduction to the Scala programming language — what it is, its functional programming concepts, and two ways to create a runnable Scala…
- [What is the Data Ingestion Process? Key Concepts Needed for Data Strategy](/blog/data-ingestion/) — What data ingestion is and how it works — common sources and destinations, batch vs.
- [Back-of-the-Envelope Calculations Interview Questions and Answers](/blog/back-of-the-envelope-calculations-interview-questions/) — Interview questions and answers on back-of-the-envelope calculations — sizing servers, storage, throughput vs latency, p99, bandwidth, and…

## Key Takeaways

- Availability is uptime; reliability is correctness while up, and a pipeline can score well on one while failing the other.
- Nines are a downtime budget, SLOs are internal targets, and SLAs are commitments with consequences.
- Fault tolerance needs redundancy, isolation, graceful degradation, and detection, designed against a stated failure model.
- Latency, throughput, consistency, durability, and recovery objectives trade against each other; naming the trade-off is the design skill being tested.
- Retries, queues, and scaling choices fail in production when idempotency, backpressure, and partitioning are treated as afterthoughts.

## Resources

- Google Site Reliability Engineering books — https://sre.google/books/
- Designing Data-Intensive Applications, Martin Kleppmann — https://dataintensive.net/
- The System Design Primer — https://github.com/donnemartin/system-design-primer
- AWS Well-Architected Framework — https://aws.amazon.com/architecture/well-architected/
- Educative, Grokking the System Design Interview — https://www.educative.io/courses/grokking-the-system-design-interview
- System Design Roadmap — https://roadmap.sh/system-design
- Awesome System Design (curated resources) — https://github.com/madd86/awesome-system-design
