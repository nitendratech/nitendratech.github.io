---
title: "Design WhatsApp: Chat and Messaging at Scale"
description: "Design a chat system like WhatsApp: connections, per-conversation ordering, at-least-once delivery, group fan-out, offline queues, and media storage."
pubDate: 2027-06-30
author: "nitendratech"
category: "Data Engineering"
subcategory: "System Design"
draft: false
tags: ["system-design", "distributed-systems", "databases", "caching", "data-engineering"]
image: "/images/featured/design-whatsapp-chat-messaging.jpg"
imageAlt: "Design WhatsApp: Chat and Messaging at Scale"
---

## What Is the Problem?

**Definition:** "Design WhatsApp" is the interview prompt for a messaging system: two people exchange messages in real time, messages arrive in order, the sender sees delivery and read receipts, and everything still works when the recipient is offline. The hard problem is not sending a message — it is delivery semantics: exactly-once ordering, receipts, and presence, at a scale of billions of messages a day, with users constantly connecting and disconnecting.

The interviewer is testing whether you can reason about state that lives on the server versus state that lives on the device, and whether you know which guarantees are worth paying for and which are not.

## Clarify First: Requirements

**Functional requirements:**
- One-to-one chat: send and receive text messages
- Group chat: many participants in one conversation
- Media messages: photos, videos, voice notes, documents
- Delivery receipts (sent, delivered, read)
- Presence: online status, last seen, typing indicators
- Offline messages: a message sent to an offline user must arrive when they reconnect
- End-to-end encryption: only the participants can read message content (high level only — see the security note below)

**Non-functional requirements:**
- Low latency: a message should arrive in well under a second
- Scale: billions of messages a day, hundreds of millions of concurrent connections
- Ordering: messages in a conversation arrive in the order they were sent
- Availability: the service must survive server failures without losing messages
- Durability: a message accepted by the server must not be lost

**A note on encryption:** Message privacy is handled by end-to-end encryption, where keys live on the users' devices and the server relays ciphertext it cannot read. The cryptographic details belong to specialists; what a system designer needs is the architectural consequence: the server can route, store, and order messages, but it cannot inspect their content, which means spam filtering and content moderation happen on the device, not on the server.

**The trade-off to say out loud:** "Chat is a delivery problem, not a storage problem. The design is a connection layer, a routing layer, and a durable queue — in that order."

## Back-of-the-Envelope: The Numbers That Drive the Design

State assumptions, then do the arithmetic. These are interview assumptions, not published figures.

- **Users:** assume 2 billion registered users, 500 million online at any moment.
- **Messages:** assume the average user sends 50 messages a day — 100 billion messages a day, or about 1.2 million messages a second.
- **Message size:** assume the average text message is about 200 bytes including metadata. 100 billion messages a day is ~20 TB of message data a day — small compared with media.
- **Media:** assume 10% of messages carry media averaging 500 KB. That is 10 billion media messages a day, or ~5 PB of new media a day — which is why media is stored once in a blob store and referenced by ID, never duplicated per recipient.
- **Connections:** 500 million concurrent connections cannot be held by a few servers. Assume one connection server holds ~100,000 concurrent connections, which means ~5,000 connection servers — and the design must let any server handle any user.

Two conclusions: the message path must be stateless enough to scale horizontally, and media storage — not message text — dominates the storage bill.

## The Architecture, Part by Part

### 1. Connections: Long-Lived and Stateful

Chat is not request-response. Each device holds a long-lived connection to a connection server (WebSocket or a persistent TCP connection). The connection server's job is narrow: hold the socket, authenticate the device, and forward messages in both directions.

The connection layer is stateful — a server knows which devices are connected to it — so it needs a registry: a fast distributed store mapping user ID to the connection server (and socket) currently serving them. When a device reconnects to a different server, the registry is updated. If a connection server dies, its devices reconnect elsewhere and the registry is repaired by the reconnect itself — no central recovery is needed.

**The trade-off to say out loud:** "The connection server holds no message data, only sockets. That keeps it cheap to replace and lets the fleet scale by adding machines."

### 2. Message Flow: Send, Route, Deliver

The happy path for a one-to-one message:

1. The sender's device sends the message to its connection server.
2. The connection server hands it to a message service, which assigns a message ID and a per-conversation sequence number, then persists the message to a durable store before acknowledging the sender. Persisting before acknowledging is the durability guarantee: once the sender sees "sent," the message cannot be lost.
3. The message service looks up the recipient in the registry. If the recipient is online, the message is pushed to the connection server holding their socket, which delivers it to the device. If the recipient is offline, the message stays in the store, marked undelivered.
4. The recipient's device acknowledges receipt. That acknowledgement flows back and becomes the "delivered" receipt the sender sees. A second acknowledgement, when the recipient opens the chat, becomes the "read" receipt.

### 3. Ordering: One Sequence per Conversation

Ordering is guaranteed per conversation, not globally. Each conversation has a sequence counter; the message service assigns the next number when a message is accepted. The recipient's device buffers out-of-order arrivals and displays messages in sequence order. This is a small, cheap mechanism — one counter per conversation — and it is the entire ordering story. Global ordering across conversations is unnecessary and would be a bottleneck.

**Data engineering parallel:** This is Kafka partitioning by key. All messages for one conversation go to the same ordered log, just as all events for one entity go to the same Kafka partition. Ordering within a partition is free; ordering across partitions is expensive and, here, pointless.

### 4. Delivery Semantics: At-Least-Once Plus Deduplication

The honest guarantee is at-least-once delivery plus idempotent handling. If a sender's acknowledgement is lost, the sender retries, and the message service deduplicates on the client-generated message ID. The recipient's device also deduplicates on message ID, so a retry that produces a second delivery attempt does not show the message twice.

**The trade-off to say out loud:** "Exactly-once delivery is the claim everyone wants and nobody gets for free. At-least-once plus deduplication on a client-generated ID is the mechanism that actually works."

### 5. Group Chat: Fan-Out, Not a New System

Group chat reuses the one-to-one path. A group is a conversation with many participants, stored as a membership list. When a message arrives for a group, the message service fans it out: one stored copy, and one delivery attempt per participant, each routed through the registry to whatever connection server holds them. The per-conversation sequence number still orders messages for everyone in the group.

The cost to name is the fan-out multiplier: a message to a 1,000-person group is 1,000 delivery attempts. Groups are bounded in size for exactly this reason, and a group message is delivered to each participant independently — one offline member does not block the rest.

### 6. Offline Messages: Store and Forward

When the recipient is offline, nothing is lost and nothing is retried forever. The message waits in the durable store. When the device reconnects, the connection server asks the message service for undelivered messages for that user, and they are delivered in sequence order. This is store-and-forward, the oldest pattern in messaging, and it is the whole offline story. Messages are kept for a bounded retention period and then deleted — retention is a cost decision, not a correctness one.

### 7. Presence and Typing Indicators: Best-Effort by Design

Presence (online, last seen) and typing indicators are the most over-engineered part of most first drafts. They are ephemeral: a typing indicator that arrives three seconds late is worthless, and a presence update that is briefly stale is invisible. The design is a lightweight, best-effort path: the connection server publishes presence changes to a fast store or a pub/sub channel, and interested devices subscribe. No durability, no ordering guarantees, no retries. If a presence update is lost, the next one corrects it within seconds.

**The trade-off to say out loud:** "Presence is the one part of the system where I deliberately choose no guarantees. The data is worthless a second later, so I spend nothing on durability or ordering for it."

### 8. Media: Upload Once, Reference Everywhere

Media follows the same split as every other system in this series. The sender uploads the file once to a blob store and gets a media ID; the message carries the ID, not the bytes. Each recipient downloads from the blob store through a CDN. A photo sent to a 500-person group is stored once and fetched 500 times — the fan-out is in references, not in bytes. Thumbnails are generated at upload time so the chat list can render previews without downloading full files.

## Failure Modes Worth Mentioning

- **A connection server dies:** its devices reconnect to other servers; the registry updates on reconnect. Messages sent during the gap are in the durable store and delivered on reconnect — no loss, just a delay.
- **The message store is briefly unavailable:** the sender's message is not acknowledged, so the sender retries. The retry is safe because of deduplication on the client-generated message ID.
- **A recipient's device is offline for days:** undelivered messages accumulate in the store and are delivered on reconnect, in order, up to the retention limit.
- **A hot group explodes with messages:** fan-out is per-participant and independent, so one slow recipient does not block the group. Backpressure on the slowest delivery path protects the message service.


## Common Mistakes

- **Designing chat as request-response.** Chat needs long-lived connections. Polling the server every few seconds is the answer that shows you have not thought about latency or connection cost.
- **Promising exactly-once delivery without a mechanism.** Saying "exactly once" with no deduplication story is a red flag. At-least-once plus client-generated IDs is the honest answer.
- **Ordering messages globally.** A global sequence is a bottleneck and buys nothing — only per-conversation order matters.
- **Over-engineering presence.** Treating typing indicators like financial transactions — durable, ordered, retried — spends the design budget on the least important data in the system.

## Related Reading

- [What Is System Design and How Interviews Work?](/blog/what-is-system-design-and-how-interviews-work/) — the interview framework for this walkthrough.
- [Messaging Queues and Task Scheduling](/blog/messaging-queues-and-task-scheduling/) — queues behind store-and-forward delivery.
- [Databases for System Design](/blog/databases-for-system-design/) — storage choices for messages and state.
- [Caching and CDNs for System Design](/blog/caching-and-cdns-for-system-design/) — caching presence and hot conversations.
- [CAP Theorem](/blog/cap-theorem/) — consistency trade-offs in distributed chat.
- [Back-of-the-Envelope Calculations for Data Engineers](/blog/back-of-the-envelope-calculations-for-data-engineers/) — sizing connections and message volume.

## Key Takeaways

- Chat is a connection layer, a routing layer, and a durable queue — sockets hold no data, the message service holds all of it.
- Persist before acknowledging: once the sender sees "sent," the message must survive any failure.
- Ordering is per conversation, via a single sequence counter — the Kafka-partition idea applied to chat.
- Delivery is at-least-once plus deduplication on a client-generated ID; that is what produces exactly-once behavior for the user.
- Presence and typing are best-effort by design. Their data is worthless a second later, so they get no durability and no ordering.
- Media is stored once in a blob store and referenced by ID; group fan-out multiplies references, never bytes.

## Resources

- Designing Data-Intensive Applications, Martin Kleppmann — https://dataintensive.net/
- Apache Kafka documentation — https://kafka.apache.org/documentation/
- Amazon S3 documentation — https://aws.amazon.com/s3/
- WebSocket protocol (RFC 6455) — https://www.rfc-editor.org/rfc/rfc6455
- Redis Documentation — https://redis.io/docs/latest/
- PostgreSQL Documentation — https://www.postgresql.org/docs/
