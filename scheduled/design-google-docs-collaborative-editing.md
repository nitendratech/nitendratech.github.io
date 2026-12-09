---
title: "Design Google Docs: Real-Time Collaborative Editing"
description: "Design collaborative editing like Google Docs: operational transformation versus CRDTs, presence, version history, offline sync, and per-document scaling."
pubDate: 2027-07-21
author: "nitendratech"
category: "Data Engineering"
subcategory: "System Design"
draft: false
tags: ["system-design", "distributed-systems", "databases", "software-engineering", "data-engineering"]
image: "/images/featured/design-google-docs-collaborative-editing.jpg"
imageAlt: "Design Google Docs: Real-Time Collaborative Editing"
---

## What Is Collaborative Editing?

Google Docs lets many people edit the same document at the same time and see each other's changes almost instantly — cursors moving, text appearing character by character, no locking, no "this file is in use" message. The design problem is a concurrency problem: two people typing in the same paragraph at the same moment must both see a single, consistent document, and neither person's edit may be lost.

The hard part is not storing the document. It is ordering concurrent edits correctly when they arrive at different times, over unreliable networks, with users who go offline and come back. Every mechanism in this design answers one question: when two edits conflict, what is the document?

**The interview framing:** an interviewer asking for Google Docs is testing whether you understand that collaborative editing is a consistency problem, not a storage problem. The two names that matter are operational transformation and CRDTs, and the answer they want is a comparison of the two — not a recitation of either.

## Step 1: Clarify the Requirements

**Functional requirements:**

- Multiple users edit the same document simultaneously and see each other's changes in near real time (under a few hundred milliseconds).
- Every user eventually sees the same document — edits are never lost, and the document never splits into two versions.
- Users see each other's cursors and selections (presence).
- The document keeps a full version history: every edit is recoverable, and any earlier version restorable.
- Editing works offline; changes sync when the connection returns.

**Non-functional requirements:**

- Latency: remote edits should appear in under 200 to 300 ms — slower than that and collaboration feels like email, not a shared document.
- Scale: millions of documents, each with a handful of simultaneous editors. The system scales by document count, not by editors per document.
- Durability: a document is never lost — every accepted edit is persisted.
- Consistency: all editors converge on the same document, with no silent overwrites.

**What is out of scope:** the word-processing features themselves — formatting, spellcheck, comments. The design is the editing and synchronization engine underneath them.

## Step 2: The Core Problem — Concurrent Edits

A document is a sequence of characters. An edit is an operation on that sequence: insert characters at a position, or delete them. The problem appears the moment two users edit concurrently.

User A inserts "hello" at position 0; user B, at the same moment, inserts "world" at position 0. Applied naively, the document depends on arrival order — "helloworld" or "worldhello" — and different users can end up with different documents. 

There are two established ways to solve this, and the whole design turns on which one you choose.

## Step 3: Operational Transformation vs CRDTs

**Operational transformation (OT)** is the approach Google Docs actually uses. The idea: operations are transformed against each other so they can be applied in any order and still converge. When A's insert and B's insert arrive at the server, the server transforms one of them — adjusts its position to account for the other — before applying it. A central server orders all operations, transforms each new operation against the ones that came before it, and broadcasts the transformed operations to every client. Every client applies the same ordered sequence and ends up with the same document.

OT's strength is that the document stays a simple sequence of characters and the server holds a single authoritative order. Its weakness is the transform functions: every pair of operation types needs a correct transform, the proofs are notoriously subtle, and the central server is a per-document coordination bottleneck.

**CRDTs (conflict-free replicated data types)** take the opposite approach: make the operations commute by construction, so order does not matter at all. In a text CRDT, each character gets a unique, immutable identifier — typically a Lamport timestamp plus a client ID — and characters are ordered by identifier rather than by position. Inserting a character means inserting an identifier into a sorted set; deleting means marking an identifier as a tombstone rather than removing it. Two clients can apply the same set of operations in any order and arrive at the same document, with no central server and no transforms.

CRDTs' strength is that they work peer-to-peer and survive network partitions gracefully — exactly what offline editing needs. Their weakness is metadata overhead: every character carries an identifier and deleted characters linger as tombstones, so the document's internal representation grows, and it needs periodic compaction (garbage collection of tombstones) to stay manageable.

**The trade-off to say out loud:** "OT needs a central server to order operations and correct transform functions; CRDTs need no server but carry identifier metadata and tombstones. I would pick OT for a server-mediated product like Google Docs, and CRDTs for a peer-to-peer or heavily offline product. Either way, the requirement is convergence, and the choice is about where the complexity lives."

## Step 4: The Architecture — Clients, Collaboration Server, Storage

A practical OT-based design has three layers:

**Clients:** each editor keeps a local copy of the document and applies its own keystrokes immediately — this is what makes typing feel instant. The client's edit becomes an operation, which it sends to the server and also keeps in a pending queue. Acknowledged operations leave the queue; remote operations are transformed against pending ones and applied. The local document stays responsive while convergence happens in the background.

**Collaboration server:** one server (or one logical session) per document owns the ordering. It receives operations, assigns each a sequence number, transforms it against operations that arrived since the client last synced, applies it, persists it, and broadcasts it. As the single ordering point, it guarantees all clients receive the same sequence and converge. If the server fails, another takes over from the persisted operation log — the log is the source of truth, so recovery is a replay.

**Storage:** two things are stored. The **operation log** is the append-only history of every operation, in order — this is what makes version history possible and what a recovering server replays. The **document snapshot** is the current full text, checkpointed periodically so a new client does not replay thousands of operations. A new client loads the latest snapshot, then applies the operations since it.

**Data engineering example:** the operation log is an event stream, and the snapshot is a checkpoint — the same shape as a Kafka topic plus a compacted state store, or a Delta Lake table with time travel. Version history is literally "the document at sequence number N," which is the same idea as reading a lakehouse table as of a version. If you have built a streaming pipeline with a changelog and periodic snapshots, you have built this storage layer before.

## Step 5: Presence — Cursors and Selections

Presence is the feature that shows where everyone is: coloured cursors, highlighted selections, a name tag in the margin. It is separate from the document itself and has weaker guarantees.

Each client sends its cursor position over a persistent WebSocket connection whenever it changes, and the server forwards it to the other clients on the document. Presence is ephemeral — it lives in memory, is never persisted, and a disconnected cursor simply disappears after a short timeout.

Presence updates are also position-sensitive: if I am looking at character 500 and you insert ten characters before it, my cursor should still point at the same text. The same transform logic that adjusts operations adjusts cursor positions, so presence stays anchored to content rather than to raw offsets.

**The trade-off to say out loud:** "Presence is best-effort and in-memory. It can be lost, delayed, or dropped without harming the document, because it is not part of the document's consistency guarantees. Keeping it out of the durable path is what keeps the system fast."

## Step 6: Version History

Version history falls out of the operation log almost for free. Every operation is stored in order with its sequence number, so the document at any point is the snapshot plus the operations up to that number. Named versions are just bookmarks — a sequence number with a label.

Restoring an old version appends a new operation rather than deleting history, and old operations before the latest snapshot can be archived once the snapshot becomes the new starting point.

**The trade-off to say out loud:** "An append-only operation log gives me version history, recovery, and auditing for free. The price is storage growth, which I pay for with snapshots and compaction."

## Step 7: Offline Editing and Sync

When a client goes offline, it keeps working: keystrokes become operations, applied locally and queued. When the connection returns, the client sends its queued operations to the server, which transforms them against everything that happened meanwhile and broadcasts the results. The client then receives the operations it missed and converges.

In OT, the server does the transforming, so an offline client depends on the server to reconcile. In a CRDT design, the client can merge on its own, which is why CRDTs are popular in offline-first tools. Either way, edits made offline are never lost, and the document converges on reconnect.

In practice, the client persists its pending queue locally so a closed laptop loses nothing, and a very stale client resyncs from the current snapshot instead of replaying thousands of operations.

## Step 8: Putting It Together — The Architecture

1. The user types; the client applies the keystroke locally and queues the operation.
2. The operation travels over a WebSocket to the collaboration server for that document.
3. The server assigns a sequence number, transforms the operation against concurrent ones, applies it, and appends it to the operation log.
4. The transformed operation is broadcast to the other clients, which apply it and adjust their pending operations.
5. Snapshots are checkpointed periodically; a new client loads the snapshot and replays only the operations since then.
6. Presence flows over the same WebSocket, in memory, outside the durable path.
7. Offline clients queue operations locally and sync on reconnect; the server transforms and merges.

The system scales by document: each document's session is independent, so sessions spread across servers, and no single document's traffic can take down the rest.


## Common Mistakes

- **Calling it a storage problem.** Storing a document is trivial. The design problem is ordering concurrent edits so every client converges — a consistency problem, and the answer has to name OT or CRDTs.
- **Forgetting the offline case.** A design that only works while connected is incomplete. Pending queues, local persistence, and resync are part of the design, not edge cases.
- **Putting presence in the durable path.** Cursors are ephemeral. Persisting them, or blocking document edits on presence updates, couples a best-effort feature to the consistency-critical path.
- **No answer for version history.** If the design has an operation log, version history is nearly free — and the interviewer expects you to say so. A design that cannot produce an earlier version has missed a core requirement.

## Related Reading

- [What Is System Design and How Interviews Work?](/blog/what-is-system-design-and-how-interviews-work/) — the interview framework for this walkthrough.
- [Stateless and Stateful Systems](/blog/stateless-stateful-systems/) — why document sessions are stateful.
- [Databases for System Design](/blog/databases-for-system-design/) — operation log and snapshot storage.
- [Messaging Queues and Task Scheduling](/blog/messaging-queues-and-task-scheduling/) — broadcasting edits to collaborators.
- [CAP Theorem](/blog/cap-theorem/) — availability during network partitions.
- [Load Balancer](/blog/load-balancer/) — routing sessions to document servers.

## Key Takeaways

- Collaborative editing is a concurrency problem: concurrent edits must converge to one document.
- OT transforms operations against each other at a central server; CRDTs make operations commute by construction.
- The operation log is the source of truth — it gives recovery, version history, and auditing.
- Snapshots are checkpoints: they make joining fast and bound the log's growth.
- Presence is best-effort and in-memory; it never touches the durable path.
- Offline editing is queueing plus resync — edits are never lost, and the document converges on reconnect.
- The system scales by document, because each document's session is independent.

## Resources

- Designing Data-Intensive Applications, Martin Kleppmann — https://dataintensive.net/
- Apache Kafka documentation — https://kafka.apache.org/documentation/
- Delta Lake documentation — https://docs.delta.io/latest/delta-intro.html
- Google Site Reliability Engineering books — https://sre.google/books/
- WebSocket Protocol (RFC 6455) — https://www.rfc-editor.org/rfc/rfc6455
