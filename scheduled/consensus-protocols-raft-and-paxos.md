---
title: "Consensus Protocols: Raft and Paxos"
description: "Raft and Paxos explained for data engineers: leader election, log replication, consistency models, and the CAP and PACELC trade-offs behind them."
pubDate: 2027-09-15
author: "nitendratech"
category: "Data Engineering"
subcategory: "System Design"
draft: false
tags: ["distributed-systems", "system-design", "databases", "data-engineering"]
image: "/images/featured/consensus-protocols-raft-and-paxos.jpg"
imageAlt: "Consensus Protocols: Raft and Paxos"
---

A distributed system is a group of machines that must behave as one. Consensus is the problem of getting unreliable machines to agree on a single value, one order of events, or one leader. Every distributed database, message broker, and coordination service depends on one to answer that question safely.

## What Is Distributed Consensus?

Consensus means all correct nodes agree on the same value, even when some fail or messages are delayed. A protocol must guarantee two properties: safety, the system never agrees on two different values, and liveness, the system eventually reaches agreement. A protocol that sacrifices safety is broken. One that sacrifices liveness stalls, which is bad but recoverable.

Consensus is required whenever a decision cannot be undone. Electing a leader, committing a transaction, or appending to a replicated log are all consensus decisions. Without it, each node acts on its own view of the world, and the system splits into conflicting versions of truth.

## Why Consensus Is Hard

The difficulty comes from partial failure. A node can crash, a message can be lost, or a partition can cut the cluster in half. Worse, a slow node looks identical to a dead node, so a protocol must progress without waiting for a reply that may never come.

The FLP impossibility result proved that no deterministic protocol can guarantee consensus in an asynchronous network with one faulty node. Practical protocols work around this with timeouts and randomization. They guarantee safety at all times, and liveness only when messages arrive within a bounded time.

## Leader Election and Distributed Locking

Most systems simplify consensus by electing a leader. The leader accepts writes, orders them, and replicates them to followers. If the leader fails, the rest elect a new one. Leader election is itself a consensus problem: the cluster must agree on exactly one leader, or two leaders will accept conflicting writes.

Distributed locking follows the same pattern. A lock is a lease on a resource, granted by a consensus group for a bounded time and revoked when the holder stops responding. ZooKeeper, etcd, and Consul provide locking as a service, and data engineers use these locks to guard schema migrations, singleton jobs, and leader-only tasks such as compaction.

## Paxos: The Classic Protocol

Paxos is the oldest practical consensus protocol, published by Leslie Lamport in 1989. It works in two phases. In the prepare phase, a proposer asks a majority to promise not to accept older proposals. In the accept phase, the proposer sends its value, and the nodes accept it if they made no conflicting promise. A value is chosen once a majority accepts it.

Paxos is proven correct and widely used, but it is notoriously hard to implement. The original paper describes single-decree Paxos, which agrees on one value. Real systems need Multi-Paxos, which chains many decrees into a replicated log, adding significant complexity around leader election, log catch-up, and membership changes.

## Raft: Consensus Made Understandable

Raft was designed in 2014 as an understandable alternative to Paxos. It keeps the same safety guarantees, structured around a strong leader. Raft divides time into terms, and in each term a node is a leader, follower, or candidate. A candidate wins by receiving votes from a majority of nodes. The leader then replicates log entries to followers and commits an entry once a majority stores it.

Raft makes three choices that simplify implementation. Leader election uses randomized timeouts, so split votes resolve quickly. Log replication is driven entirely by the leader, so followers never resolve conflicts between writers. Safety rests on one rule: a candidate cannot win unless its log is at least as up to date as the majority voting for it.

## Raft vs Paxos

| Aspect | Paxos | Raft |
|---|---|---|
| Leader model | Weak leader | Strong leader |
| Log replication | Multi-Paxos extension | Built in |
| Understandability | Hard to implement correctly | Designed for clarity |
| Typical use | Spanner, research systems | etcd, Consul, CockroachDB, TiKV |

In practice, Raft is the default choice for new systems. Paxos still appears inside established systems such as Google Spanner, where its flexibility around multi-datacenter replication justifies the complexity. The choice matters less than the guarantee: both require a majority to agree before a value is committed.

## Consistency Models

Consistency models describe what clients can observe. Strong consistency means every read returns the most recent write, whichever node answers. Eventual consistency means reads converge to the latest value, but only after a delay. Causal consistency preserves the order of causally related operations, so a reply is never visible before the message it answers. Read-your-writes consistency guarantees a client always sees its own previous writes, even from a different node.

Each model trades correctness against availability. Strong consistency requires coordination on every write, which costs latency. Eventual consistency lets any node answer immediately, which costs correctness until reads converge. Platforms choose the weakest model the workload tolerates, enforcing the stronger model only where the business requires it.

## CAP and PACELC

The CAP theorem states that a distributed system cannot provide consistency, availability, and partition tolerance at once. When the network partitions, the system must choose between consistency and availability. A CP system refuses minority-side writes and stays consistent. An AP system keeps accepting writes and reconciles later.

PACELC extends CAP to the trade-off that applies without a partition. A low-latency write that returns before replication completes sacrifices consistency. A write that waits for replication sacrifices latency. The everyday trade-off is explicit: CAP governs behavior during failure, and latency versus consistency governs normal operation.

## Replication Topologies

Replication determines how consensus is applied across nodes. Single-leader replication sends all writes to one node, which streams them to followers. It is simple and common, and it is the model behind most relational databases. Multi-leader replication accepts writes at several nodes and reconciles conflicts, improving write availability across regions at the cost of ordering. Leaderless replication, the Dynamo model, lets any node accept a write and reconciles with quorum reads and writes. It maximizes availability and pushes conflict resolution to the read path.

The topology choice interacts directly with the consistency model. Single-leader with synchronous replication gives strong consistency. Leaderless with sloppy quorums gives eventual consistency. The choice weighs write latency, read latency, partition availability, and the cost of resolving conflicts.

## CRDTs and Vector Clocks

Some systems avoid consensus altogether for specific data types. Conflict-free replicated data types, or CRDTs, are structures designed so concurrent updates can always merge into a consistent result. A grow-only counter, an observed-remove set, or a last-writer-wins register converges without coordination. CRDTs suit collaborative editing, distributed counters, and shopping carts, where the merge rule is defined.

Vector clocks track causality across nodes. Each node keeps a counter for every node it has heard from, and comparing two vector clocks reveals whether one event happened before another or the two are concurrent. They do not order concurrent events. They only detect concurrency, so the system still needs a rule, such as last-writer-wins or a CRDT merge, to resolve it.

## Where These Protocols Live in Practice

Consensus protocols are infrastructure. etcd uses Raft to store cluster state for Kubernetes, Consul uses it for service discovery and configuration, and CockroachDB and TiKV use it to replicate data ranges. Kafka uses a Raft-based quorum for its metadata. ZooKeeper uses Zab, close to Paxos, and Spanner uses Paxos to coordinate transactions across continents.

Data engineers rarely implement these protocols. They choose systems that embed them and must understand the guarantees provided. A metadata store that commits only after a majority agrees explains why a three-node cluster tolerates one failure and a five-node cluster two. A leaderless store that resolves conflicts on read explains why its reads are slower and its writes never block.

## Related Reading

- [What is the CAP Theorem?](/blog/cap-theorem/) — The consistency and availability trade-off consensus operates under.
- [What is a Distributed Database?](/blog/what-is-a-distributed-database/) — How distributed databases use consensus internally.
- [Databases for System Design: SQL vs NoSQL, Replication, Partitioning](/blog/databases-for-system-design/) — Choosing databases for distributed system designs.
- [Understanding difference between Stateless and Stateful Systems](/blog/stateless-stateful-systems/) — State management in distributed services.
- [Introduction to Apache Kafka](/blog/apache-kafka/) — A system whose replication depends on leader election.
- [What is a Load Balancer? How does load balancing work?](/blog/load-balancer/) — Traffic distribution across replicated services.

## Key Takeaways

- Consensus lets unreliable machines agree on a single value, leader, or log order. It is the foundation of every distributed database and coordination service.
- Leader election and distributed locking are consensus problems, usually solved by a consensus group, not ad hoc timeouts.
- Paxos is the classic protocol, proven and powerful, but difficult to implement in full multi-decree form.
- Raft provides the same safety guarantees with a strong-leader design that is easier to understand, test, and operate, making it the default for new systems.
- Consistency models describe what clients observe. CAP and PACELC describe the trade-offs between consistency, availability, and latency during partitions and normal operation.
- Replication topology determines how consensus is applied. The choice between single-leader, multi-leader, and leaderless shapes latency, availability, and conflict handling.
- CRDTs and vector clocks handle specific cases without consensus, by defining merge rules and detecting concurrent updates instead of ordering them.

## Resources

- Raft Consensus Algorithm — https://raft.github.io/
- In Search of an Understandable Consensus Algorithm (Ongaro and Ousterhout) — https://raft.github.io/raft.pdf
- The Part-Time Parliament (Lamport) — https://lamport.azurewebsites.net/pubs/lamport-paxos.pdf
- Consistency Tradeoffs in Modern Distributed Database System Design (Abadi) — https://www.cs.umd.edu/~abadi/papers/abadi-pacelc.pdf
- Dynamo: Amazon's Highly Available Key-Value Store — https://www.allthingsdistributed.com/files/amazon-dynamo-sosp2007.pdf
- Conflict-Free Replicated Data Types — https://crdt.tech/
