---
title: "What is the CAP Theorem?"
description: "The CAP theorem (Brewer's theorem) explained — why a distributed system can strongly support only two of consistency, availability, and partition tolerance at the same time."
pubDate: 2020-01-26
author: "nitendratech"
updatedDate: 2026-12-08
category: "Data Engineering"
subcategory: "Databases"
tags: ["databases", "system-design", "distributed-systems", "data-storage"]
image: "/images/featured/cap-theorem.jpg"
imageAlt: "What is the CAP Theorem?"
---

The CAP theorem is also known as Brewer's theorem. It states that it is impossible for a distributed computer system to simultaneously provide all three (Consistency, Availability, and Partition tolerance) guarantees. A distributed computer system can only guarantee, or strongly support, two of these properties.

The theorem applies when a network partition actually happens. In normal operation, with no partition, a system can be both consistent and available. The trade-off bites only when nodes cannot communicate, and the system must choose between refusing requests or serving possibly stale data. That is the decision every [distributed database](/blog/what-is-a-distributed-database/) makes, and it shapes the entire architecture.

![Cap Theorem](/images/cap_theorem.png)

**Fig: Cap Theorem**

## C – Consistency

Consistency is a guarantee that every node in a distributed cluster returns the same, most recent, successful write. It means that everyone on the system has the same view of the data. It refers to every client having the same view of the data. If there are multiple nodes with multiple replicas, clients must see an updated replica. They cannot read stale or old replicas of the data that are not consistent anymore.

There are various types of consistency models. Consistency refers to sequential consistency, a very strong form of consistency. Sequential consistency means that all operations appear to execute in a single global order, and every client observes that same order. Weaker models exist below it: eventual consistency allows replicas to disagree temporarily and converge later, while causal consistency guarantees that causally related operations appear in order. The stronger the model, the more coordination the system needs, and the slower it runs under a partition.

## A – Availability

It means that every node on either side of a network partition must be able to respond in a reasonable amount of time. It means that everyone on the system receives some sort of response to their requests. Every non-failing node returns a response for all read and write requests in a reasonable amount of time.

Availability does not mean the response is correct or current. It means the system answers. A node that returns a stale value is available but inconsistent, and a node that refuses to answer is consistent but unavailable. The CAP theorem forces a choice between those two behaviors when a partition separates the nodes.

## P – Partition Tolerance

Partition tolerance means that the system continues to function and upholds its consistency guarantees despite network partitions. It means that either Availability or Consistency can be kept when parts of the system cannot communicate.

Partitions are not a rare edge case. Networks fail, switches drop packets, and data centers lose connectivity. A distributed system that cannot tolerate partitions is a system that stops working the first time the network does, so partition tolerance is effectively mandatory. The real choice is therefore between consistency and availability, and every system picks one side for each operation.

We can trade off Availability and Consistency in certain parts of a system. A withdrawal from your bank account should be a consistent transaction; you wouldn't want to see an incorrect number in your bank account after making a withdrawal. A social media "like" count, by contrast, can be eventually consistent, because a briefly stale number harms no one.

## CP vs AP Systems

Systems that choose consistency over availability are called CP systems. Under a partition, they refuse writes on the minority side so that no stale data is ever served. HBase and ZooKeeper follow this model. Systems that choose availability over consistency are called AP systems. They keep accepting reads and writes on both sides of a partition and reconcile the differences later. Cassandra and DynamoDB follow this model.

Neither choice is universally better. A payment ledger needs CP behavior, because a double spend is a real loss. A shopping cart or a session store can be AP, because a temporary inconsistency is a minor annoyance. Most real systems mix the two: they use strong consistency for the operations where correctness is non-negotiable, and eventual consistency for the operations where availability matters more.

## Beyond CAP: PACELC

CAP only describes behavior during a partition. PACELC extends the idea to normal operation: even when there is no partition, a system trades latency for consistency. A write that waits for every replica to acknowledge is consistent but slow. A write that returns after one replica acknowledges is fast but may be stale. This is the trade-off a data engineer actually tunes in production, through settings such as write concern, quorum size, and read repair.

## What This Means for Data Pipelines

A data pipeline inherits the CAP choice of every store it touches. A pipeline that writes to a CP store stalls when the store refuses writes during a partition, so the pipeline needs a dead-letter queue or a retry buffer. A pipeline that writes to an AP store keeps flowing, but downstream readers may see duplicate or out-of-order records, so the pipeline needs deduplication and idempotent writes. The failure mode is a pipeline that assumes strong consistency from a store that only promises eventual consistency, and then produces wrong aggregates from records that arrive late.

## References

[Cap Theorem Revisited](http://robertgreiner.com/2014/08/cap-theorem-revisited/)

[Understanding Cap Theorem](https://dzone.com/articles/understanding-the-cap-theorem)

## Related Reading

- [Non-Functional Requirements: Availability, Reliability, Scalability, Fault Tolerance](/blog/non-functional-requirements-for-system-design/) — What availability, reliability, scalability, and fault tolerance actually mean, how to measure them with SLIs and SLOs, and how each one shows up…
- [Most asked System Design Interview Questions](/blog/system-design-interview-questions/) — System design interview questions and answers on distributed systems, covering CDN, TTL, load balancing, caching, replication, the CAP theorem,…
- [Production Support Models in Software Companies](/blog/production-support-models/) — How production support models work in software companies — the tiered L1/L2/L3 multi-level model, the swarm model, and the ways customers can…
- [Top 60 + Apache Hive Interview Questions](/blog/apache-hive-interview-questions/) — Answers to 60+ Apache Hive interview questions covering the Hive data model, metastore, managed and external tables, partitions and buckets,…
- [Important difference between SQL and NoSQL Database](/blog/sql-nosql-database-difference/) — The key differences between SQL (relational) and NoSQL (non-relational) databases — data model, schema, transaction support, joins, scalability,…

## Key Takeaways

- A distributed system can strongly guarantee only two of consistency, availability, and partition tolerance.
- Partition tolerance is effectively mandatory, so the real choice is between consistency and availability.
- CP systems refuse writes under a partition; AP systems keep serving and reconcile later.
- PACELC extends the trade-off to normal operation: latency versus consistency even without a partition.
- Pipelines must match their retry, deduplication, and idempotency design to the CAP choice of each store.

## Resources

- Brewer's CAP Theorem Paper — https://www.cs.berkeley.edu/~brewer/cs262b-2004/PODC-keynote.pdf
- Gilbert and Lynch: Brewer's Conjecture and the Feasibility of Consistent, Available, Partition-Tolerant Web Services — https://users.ece.cmu.edu/~adrian/731-sp04/readings/GL-cap.pdf
- Martin Kleppmann: Please Stop Calling Databases CP or AP — https://martin.kleppmann.com/2015/05/11/please-stop-calling-databases-cp-or-ap.html
- Apache Cassandra Documentation — https://cassandra.apache.org/doc/latest/

---

*Originally published on nitendratech.com on 2020-01-26, updated 2024-01-07.*
