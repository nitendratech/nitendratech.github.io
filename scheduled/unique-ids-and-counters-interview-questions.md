---
title: "Unique IDs and Counters Interview Questions and Answers"
description: "Interview questions and answers on unique IDs and counters — Snowflake-style IDs, auto-increment limits, clock regression, sharded counters, and exactly-once counting."
pubDate: 2027-02-01
author: "nitendratech"
category: "Data Engineering"
subcategory: "System Design"
draft: false
tags: ["interview-questions", "system-design", "distributed-systems", "data-engineering", "streaming"]
image: "/images/featured/unique-ids-and-counters-interview-questions.jpg"
imageAlt: "Unique IDs and Counters Interview Questions and Answers"
---

These questions cover generating unique IDs across data centers and counting under load without a central bottleneck. Each answer names the trade-off first, because uniqueness, ordering, size, and coordination cannot all be maximized at once. Practice the sizing side with [back-of-the-envelope calculations interview questions](/blog/back-of-the-envelope-calculations-interview-questions/) so the numbers in your answers stay honest.

## Interview Questions

**1. Design a unique ID generator for 10,000 IDs per second across multiple data centers.**

**Snowflake IDs, generated locally.** Coordination on every ID creates a bottleneck, so each worker builds a 64-bit ID from a timestamp, its worker ID, and a per-millisecond sequence. Assign worker IDs centrally at startup, for example through a configuration service, and generate without further communication. One worker produces thousands of IDs per millisecond, so 10,000 per second is comfortable. The trap is ignoring clock regression, which can repeat IDs unless the generator waits or fails loudly.

**2. Why can't you just use a database auto-increment?**

**One counter, one bottleneck.** A single sequence serializes every writer through one database, so it becomes a point of contention and failure. Sharding breaks it outright, because two shards can both issue the same next value. Sequential IDs also leak how many records exist. Auto-increment remains the right answer inside one database. The trap is proposing it for a distributed system and discovering that availability and sharding were the actual requirements.

**3. What breaks when the clock moves backwards in a Snowflake-style generator?**

**Repeated timestamps repeat IDs.** The timestamp and sequence can revisit values the worker already issued, so IDs collide or sort out of order. Refuse to generate until the clock catches up, continue from the last issued value with a logical sequence, or fail loudly and alert. Choose based on whether stalling or failing hurts the caller more. The failure mode is silently issuing duplicates and corrupting every downstream deduplication check.

**4. Design a like counter for a viral post — why sharded counters?**

**Shard the writes, sum reads.** A million increments on one row serialize on a lock, so that row caps throughput regardless of hardware. Split the counter into many shard rows, increment a random shard for each like, and sum the shards on read. Cache the slightly stale total for display. The trap is forgetting idempotency keys, because a retried tap then counts twice and the total drifts upward.

**5. How do you count exactly once in a streaming pipeline?**

**Deduplicate by event ID.** Retries are normal in streaming, so a plain increment double-counts whenever a batch replays. Record which event IDs have been counted and increment only for new ones, or commit counts transactionally with the offsets that produced them. Exactly-once counting is therefore an idempotency problem, not an arithmetic one. The failure mode is trusting delivery guarantees that the pipeline never actually promised.

**6. UUID v4 or UUID v7: which do you pick?**

**Time-ordered unless opacity matters.** Random UUID v4 values need no coordination, but they scatter inserts across index pages and carry no ordering. UUID v7 puts a millisecond timestamp first, so IDs sort by creation time and index efficiently while staying coordination-free. Choose v7 for primary keys and event IDs, and v4 when revealing creation time is unacceptable. The trap is using random IDs as clustered keys and fragmenting the index.

**7. How do you argue that random IDs will not collide?**

**Show the birthday math.** Collision risk grows with the square of the number of IDs, so quote the bound instead of asserting impossibility. A 64-bit random space reaches likely collisions after billions of IDs, while a 128-bit space stays effectively collision-free for real workloads. State the expected ID volume and compare it with the bound. The trap is claiming collisions are impossible, which invites the interviewer to check your arithmetic.

**8. What do Lamport timestamps guarantee, and what do they not?**

**Causality, not real time.** Each process increments a counter on local events, sends it with messages, and advances past any received value. If one event caused another, its timestamp is smaller, so causal order survives across machines. Unrelated events receive an arbitrary order, and the values say nothing about wall-clock time. The trap is presenting Lamport timestamps as a clock, then sorting a ledger by them as if they were real times.

**9. When do you need vector clocks instead of Lamport timestamps?**

**Detecting concurrency needs vectors.** A single counter cannot distinguish a causal chain from two independent events. Vector clocks keep one counter per process, so incomparable vectors reveal concurrent writes that neither side saw. That detection lets a key-value store return both versions for merging instead of silently discarding one. The cost is metadata that grows with the number of participants. The trap is paying that cost where last-write-wins would have sufficed.

**10. How do you assign worker IDs without collisions?**

**Assign once, verify at startup.** Two workers sharing an ID can issue identical Snowflake IDs in the same millisecond, so assignment must be unique and durable. Lease worker IDs from a coordination service or configuration store, heartbeat the lease, and stop generating if the lease is lost. Recycle an ID only after the previous owner is confirmed dead. The failure mode is a restarted worker reclaiming an ID that its replacement is already using.

**11. Uniqueness and ordering: why are they different promises?**

**Unique does not mean ordered.** A random UUID never repeats, yet it reveals nothing about which record came first. Time-ordered schemes add approximate ordering, and causal schemes add ordering that respects cause and effect. Name which promise the design needs before choosing a scheme, because each stronger promise costs coordination or clock discipline. The trap is sorting random IDs and treating the result as creation order in reports or reconciliation jobs.

**12. How many shards should a sharded counter have?**

**Enough shards, no more.** More shards spread write contention further, but every read must sum more rows and the total grows staler between reads. Size the shard count from peak increments per second and the write rate one row sustains, then cache the summed total for frequent readers. Grow the count as traffic grows rather than starting enormous. The trap is sharding so aggressively that reads become the new bottleneck.

**13. When is an approximate counter the right answer?**

**Approximate when error is cheap.** Exact counting forces coordination or deduplication state, which costs throughput and storage. Probabilistic structures such as HyperLogLog estimate distinct counts in tiny memory, and periodic aggregation rolls raw increments up in batch. Use them for view counts and analytics where a small error changes no decision. The failure mode is approximating a balance or a billing total, where every unit must reconcile exactly.

## Related Reading

- [Databases for system design interview questions](/blog/databases-for-system-design-interview-questions/) — sequences, primary keys, and counters inside wider database design answers.
- [System design interview questions](/blog/system-design-interview-questions/) — placing ID generation and counting inside a complete system design.
- [Data engineering interview questions](/blog/data-engineering-interview-questions/) — deduplication and exactly-once thinking in pipeline interviews.
- [Caching and CDNs interview questions](/blog/caching-and-cdns-for-system-design-interview-questions/) — caching summed counter totals without serving dangerously stale values.
- [Messaging queues and task scheduling interview questions](/blog/messaging-queues-and-task-scheduling-interview-questions/) — retries and idempotency, which decide whether counting stays exact.

## Key Takeaways

- Snowflake-style IDs combine timestamp, worker ID, and sequence — sortable, distributed, and fast.
- A database auto-increment is a single point of failure that does not survive sharding.
- One row cannot absorb a viral counter — shard it, sum on read, and accept a slightly stale total.
- Uniqueness, time-ordering, and causal ordering are separate promises, and each stronger promise costs more.
- Exactly-once counting is an idempotency problem: deduplicate by event ID or commit counts with offsets.

## Resources

- UUID specification (RFC 9562) — https://www.rfc-editor.org/rfc/rfc9562
- ULID specification — https://github.com/ulid/spec
- Designing Data-Intensive Applications, Martin Kleppmann — https://dataintensive.net/
- The System Design Primer — https://github.com/donnemartin/system-design-primer
- Apache Kafka documentation — https://kafka.apache.org/documentation/
- Delta Lake documentation — https://docs.delta.io/latest/delta-intro.html
- System Design Roadmap — https://roadmap.sh/system-design
- Awesome System Design (curated resources) — https://github.com/madd86/awesome-system-design
