---
title: "Lessons from Real System Failures: Facebook, AWS, and Beyond"
description: "Lessons from major public outages: configuration changes, cascading failures, blast radius, error budgets, and how to discuss failure in interviews."
pubDate: 2027-08-04
author: "nitendratech"
category: "Data Engineering"
subcategory: "System Design"
draft: false
tags: ["system-design", "distributed-systems", "software-engineering", "devops", "cloud-computing"]
image: "/images/featured/lessons-from-real-system-failures.jpg"
imageAlt: "Lessons from Real System Failures: Facebook, AWS, and Beyond"
---

## Why Interviewers Ask About Failures

A system design interview is not really about the happy path. Anyone can draw boxes that work when everything is healthy. The interviewer wants to know what happens when something breaks — because in production, something always breaks. The engineers who get hired for senior roles are the ones who design for the bad day: the config change that goes wrong, the dependency that stops answering, the spike that arrives at 2 AM.

The best way to learn this is from real outages. The big ones are public — companies publish postmortems — and the patterns repeat so reliably that you can predict most of an outage's shape from its first sentence. This post covers the two most instructive ones, Facebook in 2021 and AWS us-east-1, then the patterns that cause outages, the patterns that prevent them, and how to talk about failure in an interview.

## 1. Facebook, October 2021: One Config Change Took Down Everything

On October 4, 2021, Facebook, Instagram, and WhatsApp went down together for roughly six hours. Public reports described the cause as a faulty configuration change made during routine maintenance on the backbone routers — the network connecting Facebook's data centers. The change withdrew the BGP routes that told the internet how to reach Facebook, so its DNS servers became unreachable and the services effectively disappeared from the internet.

What makes this outage the classic teaching example is the blast radius, not the trigger. Three things went wrong at once. First, the configuration change propagated quickly and widely — it was not limited to a small part of the network. Second, the internal tools engineers would use to diagnose and fix the problem depended on the same network that was down, so the people who could fix it could not reach the systems they needed. Third, three services went down at once because they shared the same underlying infrastructure — one failure became a total failure.

**Configuration changes are the most common cause of major outages** — more common than hardware failure or traffic spikes. A change that looks small can have a huge blast radius if it touches shared infrastructure. And **the recovery path must not depend on the system that is broken**: if the only way to fix the network is through the network, you have built a trap. Facebook's public engineering write-up after the incident described exactly this — the need to separate the control plane from the data plane so that a broken network can still be repaired.

**Data engineering parallel:** A bad config change to a shared Airflow deployment, a shared Kafka cluster, or a shared metastore has the same shape: one change, every pipeline down. The mitigation is the same too: roll out config changes gradually, keep a separate way to reach the system when the normal path is broken, and never let one shared component be a single point of failure for everything downstream.

## 2. AWS us-east-1: When Dependencies Fail Together

AWS's us-east-1 region has had several widely reported impairments, including a major one in December 2021 that lasted several hours and affected many services. Public reports described the trigger as an impairment in the internal network — congestion between data centers inside the region — that degraded the services depending on that network. The shape is what matters: a network problem became a service problem, which became a customer-facing outage, because services depended on each other in a chain.

The December 2021 incident is instructive for a specific reason: it was a **control-plane versus data-plane** story. The data plane — the part that serves requests — was largely still working, but the control plane — the part that provisions, configures, and routes — was impaired. Customers could not launch new resources or change configurations even where their running workloads were fine. That distinction matters: a system whose control plane and data plane share fate fails as one, while a system that separates them can keep serving while the control plane recovers.

The earlier AWS S3 outage of February 2017 is the other classic example. Public reports described it as a typo in a command entered during debugging, which removed more servers than intended and took down S3's index subsystem. S3 was down for hours, and because so many services depend on S3, the outage cascaded across the internet. The lesson is blunt: **a human error in a routine operation, applied to shared infrastructure without a guardrail, is an outage**. The fix is not "be more careful" — it is automation with safeguards, dry runs, and limits on what one command can affect.

**Data engineering parallel:** A data platform's control plane is its orchestrator, its metastore, and its catalog. If Airflow is down, pipelines do not run even though Spark and the lakehouse are healthy. If the metastore is down, nothing can resolve a table. Designing the platform so a control-plane failure degrades gracefully — queued runs, cached metadata, a read-only mode — is the same separation Facebook and AWS learned the hard way.

## 3. The Patterns That Cause Outages

The same causes appear in almost every major outage. Learn them as a list — an interviewer will accept "this is one of the classic failure modes" as a complete answer.

- **Configuration changes.** The single most common cause. A config file, a routing rule, a feature flag — changed by a human or a deployment, applied too broadly, and never validated. The mitigation is staged rollouts, config validation, and automatic rollback on failed health checks.
- **Cascading failures.** One service fails, its callers retry, the retries overload the next service, and the failure spreads. Retry storms are the usual mechanism: a client that retries immediately and aggressively turns a small outage into a large one. The mitigation is backoff and jitter on retries, plus a cap on total retry volume.
- **Dependency failures.** A service you depend on goes down, and you go down with it — because you never designed for the dependency being unavailable. The mitigation is graceful degradation: serve stale data, a reduced feature set, or fail cleanly instead of hanging.
- **Single points of failure.** One database, one region, one load balancer, one person who knows how the system works. The mitigation is redundancy that is actually tested — untested failover is a single point of failure with extra steps.
- **Bad deploys.** A new version ships with a bug, and it ships everywhere at once. The mitigation is canary deploys: roll out to a small fraction of traffic first, watch the metrics, and roll back automatically on rising error rates.
- **Thundering herd.** A service comes back after an outage and every client reconnects at once, or a cache expires everywhere at once and every request hits the database. The mitigation is staggered restarts, jittered TTLs, and request coalescing.

## 4. The Patterns That Prevent Repeats

These are the design patterns that turn the failure modes above into survivable events. An interviewer who asks "how would you make this resilient" is asking for this list, applied to the system at hand.

- **Blast-radius limits.** Divide the system into cells or shards so a failure in one cannot reach the others. A bad deploy hits one cell, a bad config hits one region, a hot partition affects one shard.
- **Circuit breakers.** When a downstream service starts failing, stop calling it for a while instead of piling timeouts onto it. The breaker opens after a threshold of failures, lets the downstream recover, and closes again when health returns.
- **Bulkheads.** Isolate resources so one tenant, one workload, or one failure mode cannot consume everything: separate thread pools per dependency, separate queues per priority, separate clusters per critical workload. The name comes from ships — one flooded compartment should not sink the vessel.
- **Backpressure.** When a consumer cannot keep up, slow the producer instead of buffering until something dies. Kafka consumers, bounded queues, and load shedding are all backpressure mechanisms. A system without backpressure fails by running out of memory.
- **Canary deploys and feature flags.** Ship to 1% of traffic, watch, then expand. Feature flags let you turn a feature off without redeploying. Together they make a bad change a small incident, not an outage.
- **Graceful degradation.** Decide in advance what the system does when a dependency is down: serve cached data, hide a feature, queue the work for later. A recommendations feed that falls back to popular items is degraded; a feed that returns an error page is down.

## 5. How to Talk About Failure in an Interview

Failure is also a behavioral topic. Three habits mark a senior engineer.

First, **postmortem culture**. After an incident, the team writes a blameless postmortem: what happened, why, what the timeline was, and what will change. Blameless is the key word — the question is never "who caused this" but "what in the system allowed this to happen." Describe the postmortem and the fix, not the person.

Second, **SLOs and error budgets**. An SLO is a target (99.9% of requests succeed); the error budget is the allowed failure (0.1% of requests may fail). When the budget is spent, the team stops shipping features and works on reliability. Mentioning error budgets signals that you think about reliability as a trade-off with a number attached, not as a vague aspiration.

Third, **design for failure, out loud**. When you present a design, name the failure modes yourself before the interviewer asks: "If the cache goes down, reads fall through to the database and get slower but keep working. If the queue fills up, producers are throttled rather than crashing." An engineer who volunteers the failure modes is one the interviewer trusts with a production system.


## Common Mistakes

- **Saying "we will just add redundancy" without saying what fails over and how it is tested.** Untested failover is a single point of failure with extra steps.
- **Designing retries without backoff, jitter, or a cap.** Aggressive immediate retries turn a small outage into a retry storm that takes down the next service.
- **Treating the cache as load-bearing.** If the system cannot survive its cache going down, the cache is not a cache — it is a dependency with no fallback. Design the fall-through path first.
- **Blaming people in a postmortem.** "Someone pushed a bad config" is not a root cause; the root cause is that the system let a bad config reach production.

## Related Reading

- [Non-Functional Requirements for System Design](/blog/non-functional-requirements-for-system-design/) — availability targets and error budgets.
- [CAP Theorem](/blog/cap-theorem/) — partition behavior during failures.
- [Load Balancer](/blog/load-balancer/) — traffic shifting during incidents.
- [Data Observability in the Modern Data Tech Stack](/blog/data-observability-modern-data-tech-stack/) — detecting failure before users do.
- [Cloud Computing](/blog/cloud-computing/) — shared dependency risks in cloud platforms.
- [What Is System Design and How Interviews Work?](/blog/what-is-system-design-and-how-interviews-work/) — presenting failure modes in interviews.

## Key Takeaways

- Configuration changes are the most common cause of major outages — stage them, validate them, and keep the recovery path independent of the system being changed.
- Cascading failures spread through retries and shared dependencies; circuit breakers, bulkheads, and backpressure stop them.
- Separate the control plane from the data plane so a provisioning failure does not become a serving failure.
- Blast-radius limits, canary deploys, and graceful degradation turn outages into incidents.
- Reliability is a number, not a feeling: SLOs and error budgets make the trade-off explicit.
- In an interview, volunteer the failure modes of your own design before the interviewer asks.

## Resources

- Google Site Reliability Engineering books — https://sre.google/books/
- Designing Data-Intensive Applications, Martin Kleppmann — https://dataintensive.net/
- AWS Well-Architected Framework — https://aws.amazon.com/architecture/well-architected/
- Meta Engineering blog — https://engineering.fb.com/
- Apache Kafka documentation — https://kafka.apache.org/documentation/
- Meta Engineering: October 2021 Outage — https://engineering.fb.com/2021/10/05/networking-traffic/outage-details/
