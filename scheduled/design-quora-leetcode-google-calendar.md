---
title: "Design Quora, LeetCode, and Google Calendar"
description: "Three system design cases: Quora feeds and topic graphs, LeetCode code execution sandboxes, and Google Calendar recurring events, timezones, and conflicts."
pubDate: 2027-08-02
author: "nitendratech"
category: "Data Engineering"
subcategory: "System Design"
draft: false
tags: ["system-design", "distributed-systems", "databases", "caching", "software-engineering"]
image: "/images/featured/design-quora-leetcode-google-calendar.jpg"
imageAlt: "Design Quora, LeetCode, and Google Calendar"
---

## Why These Three Systems

Most system design interviews ask you to design one big system. Quora, LeetCode, and Google Calendar are three of the most common case studies because each tests a different skill: Quora tests feed ranking and graph data, LeetCode tests running untrusted code safely at scale, and Google Calendar tests correctness — time, recurrence, and conflicts — where a wrong answer is worse than a slow one.

This post sketches all three the way an interviewer wants to hear them: clarify the requirements, pick the components, follow the data, and say the trade-off out loud.

## 1. Design Quora

**Definition:** Quora is a question-and-answer platform. Users ask questions, follow topics and people, write answers, and vote on answers. The home feed shows a ranked mix of questions and answers matched to each user's interests.

### Requirements first

The functional requirements are simple: ask a question, write an answer, upvote and downvote, follow topics and users, and see a personalized feed. The non-functional requirements are where the design lives: the feed must load fast (under a few hundred milliseconds), answers must be searchable, and the workload is read-heavy — far more people read than write.

### Core components

Four services: the **question and answer service** (create, edit, and read questions and answers), the **feed service** (builds each user's home feed), the **topic graph service** (who follows which topics, which questions belong to which topics), and the **search service** (full-text index of questions and answers).

### Feed ranking

The feed is the hard part. A naive feed would query "all answers to questions in topics I follow, newest first" — but that query is expensive and the result is unranked. The standard design is **fan-out on write with ranking**: when an answer is posted, it is pushed into the feeds of the author's followers and the followers of the question's topics, so reading a feed is a fast lookup.

Ranking decides the order. A practical score combines freshness, quality signals (upvotes, the answerer's history, answer completeness), and relevance to the user's interests. It is computed at fan-out time and recomputed as signals change — an answer that gains votes can move up a feed that already contains it.

For very popular users, fan-out on write breaks down: one answer means millions of feed writes. The standard answer is a **hybrid**: fan out on write for ordinary users, and fan out on read for the few accounts with huge followings.

### Storage choices

Questions and answers are structured records with relationships — a relational database (PostgreSQL or MySQL) is the natural primary store. The topic graph (user follows topic, question belongs to topic, user follows user) is usually stored in the same relational database with join tables until the graph queries get complex enough to justify a graph store. The feed itself lives in a fast key-value store (Redis), one list per user. Search is an inverted index (Elasticsearch): questions and answers are indexed on write.

### Scaling and trade-offs

Read traffic dominates, so caching is the main scaling lever: hot answers and hot feeds are cached, and the feed is precomputed. The trade-off to say out loud: "Fan-out on write makes reads fast and cheap, but it costs write amplification — one answer becomes thousands of feed writes. I pay that cost because reads outnumber writes by orders of magnitude, and I switch the biggest accounts to fan-out on read."

**Data engineering parallel:** A Quora feed is a materialized view — the same idea as a lakehouse gold layer: precompute the expensive join once, serve many cheap reads from the result.

## 2. Design LeetCode

**Definition:** LeetCode is a coding practice platform. Users browse problems, write code in a browser editor, submit it, and get a verdict — accepted, wrong answer, or time limit exceeded — based on running their code against hidden test cases.

### Requirements first

The functional requirements: browse problems by topic and difficulty, submit code in a chosen language, run it against test cases, and see the verdict with runtime and memory. The non-functional requirements are the design: submissions must be judged quickly (a few seconds), the system must run **untrusted code safely** — a user's program must not read other users' code, access the network, or consume unlimited CPU — and it must handle submission spikes when a contest starts.

### The submission flow

A submission travels through a pipeline. The API service accepts the code and language, stores the submission, and puts a job on a queue. A pool of **judge workers** picks up jobs: each runs the code inside an isolated sandbox against the problem's test cases, compares output with expected output, and records the verdict. The result is pushed back over a WebSocket or returned on the next poll.

### Sandboxes: judging at scale

The sandbox is the core design decision. Each submission runs in its own **container** with hard limits: a CPU time limit, a memory limit, no network access, and a read-only filesystem except for a small scratch area. Containers are pooled and reused — starting a fresh container per submission would be too slow, so workers keep a warm pool of sandboxes per language and reset them between runs.

Judging is CPU-bound, so scaling means adding judge workers. The queue absorbs spikes: when a contest starts and thousands of submissions arrive at once, the queue grows and verdicts get slower, but nothing is lost and nothing crashes. Judge workers are stateless — they pull a job, run it, record the result — so adding capacity is just adding workers.

### Storage choices

Problems and test cases change rarely — they belong in a relational database, with test-case files in object storage (S3). Submissions are an append-only event stream: who submitted what, when, and the verdict. That history is also streamed into a data pipeline (Kafka to a lakehouse) for analysis — which problems are attempted, where users get stuck. And if a user resubmits identical code, the cached verdict is returned instead of running it again.

### Scaling and trade-offs

The trade-off to say out loud: "Isolation is the whole design. A sandbox that is fast but leaky is a security incident, so I pay the cost of container isolation and hard resource limits, and I scale by adding stateless judge workers behind a queue. The queue turns a contest spike from an outage into a longer wait."

**Data engineering parallel:** A judge worker is a Spark executor with a resource limit. The same thinking applies to any multi-tenant compute platform: isolate tenants, cap their resources, queue the work, and make the workers stateless.

## 3. Design Google Calendar

**Definition:** Google Calendar is a scheduling system. Users create events, invite others, set recurring events, and get reminders. The design challenge is not scale — it is correctness: timezones, recurrence, and conflicts must all be exactly right.

### Requirements first

The functional requirements: create, edit, and delete events; invite attendees; create recurring events; check availability; send reminders. The non-functional requirements are about correctness: an event must show at the right local time for every attendee, a recurring event must expand correctly across daylight saving changes, and overlapping events must be detected reliably.

### Recurring events

A recurring event is stored once, not once per occurrence. The standard is the **iCalendar recurrence rule (RRULE)**: "every weekday at 9 AM" or "the first Monday of every month." The calendar stores the rule plus the start time and expands it into individual occurrences when rendering a view. Exceptions — one occurrence moved or deleted — are stored as overrides attached to the rule, not as edits to the series.

Expansion is done lazily: expand only the window the user is looking at (this week, this month), not the next ten years. A weekly event for a decade is over 500 occurrences; expanding all of them on every read is wasteful, and expanding on write is worse because an edit to the rule would rewrite them all.

### Timezones: the rule that matters most

The one rule every interviewer wants to hear: **store every event time in UTC, plus the timezone the user created it in.** The UTC timestamp is the absolute truth; the timezone ID (for example, America/Chicago) is what lets you render it correctly, including daylight saving transitions. An event created for 9 AM Chicago time must still be 9 AM Chicago time after the clocks change — and that only works if you kept the timezone.

Never store a local time without its timezone, and never store an offset (like UTC-5) as a substitute — the offset is a fact about one moment, and it changes twice a year in most of the world.

### Conflict detection and notifications

Conflict detection is an interval-overlap query: find events where the new event's start is before an existing event's end and its end is after the existing event's start. An index on (user, start time) makes this fast, and free/busy lookups — the core of scheduling a meeting — are the same query over a range.

Notifications are a scheduling problem of their own: each event generates reminder jobs (10 minutes before, 1 day before) on a delayed queue. A missed reminder is a correctness failure, so reminders are stored durably and retried, not fired from memory.

### Scaling and trade-offs

Reads dominate — users check their calendar far more than they edit it — so the read path is cached and the write path is authoritative. The trade-off to say out loud: "Calendar is a correctness system, not a throughput system. I store UTC plus the timezone ID, expand recurrences lazily, and accept that conflict detection is a query I must get right every time — there is no 'eventually consistent' version of a double-booked meeting."

**Data engineering parallel:** Calendar's UTC-plus-timezone rule is the same rule as event-time handling in streaming: store the absolute timestamp, keep the context that interprets it, and never let a display conversion corrupt the source of truth.


## Common Mistakes

- **Designing the feed as a query instead of a precomputed list.** A feed computed on read is slow at scale and impossible to rank cheaply. Precompute on write.
- **Forgetting that code execution is untrusted.** A judge that runs user code without a sandbox, resource limits, and no network access is a security incident waiting to happen — isolation is the design.
- **Storing calendar times as local time, or as an offset instead of a timezone.** Both break on daylight saving transitions. UTC plus the IANA timezone ID is the only correct storage.
- **Expanding recurring events eagerly.** Expanding a weekly event for ten years on write means hundreds of rows per event and a rewrite on every rule change. Expand lazily, only for the window being viewed.

## Related Reading

- [What Is System Design and How Interviews Work?](/blog/what-is-system-design-and-how-interviews-work/) — the interview framework for these cases.
- [Databases for System Design](/blog/databases-for-system-design/) — storage choices across all three systems.
- [Caching and CDNs for System Design](/blog/caching-and-cdns-for-system-design/) — feed and calendar read caching.
- [Messaging Queues and Task Scheduling](/blog/messaging-queues-and-task-scheduling/) — judging queues and notifications.
- [System Design Interview Questions](/blog/system-design-interview-questions/) — companion questions for practice.
- [Load Balancer](/blog/load-balancer/) — distributing requests across services.

## Key Takeaways

- Quora's feed is a materialized view: fan-out on write makes reads fast, and the celebrity problem is solved with a hybrid fan-out.
- LeetCode's judge is an isolation problem first and a scaling problem second: sandboxes with hard limits, stateless workers, and a queue absorbing spikes.
- Google Calendar is a correctness system: UTC plus timezone ID, lazy recurrence expansion, and interval queries for conflicts.
- The same three ideas show up in data engineering: precomputed gold layers, isolated multi-tenant compute, and absolute timestamps with their interpreting context preserved.
- In every case study, the interviewer grades the trade-off you state out loud, not the diagram you draw.

## Resources

- Designing Data-Intensive Applications, Martin Kleppmann — https://dataintensive.net/
- Apache Kafka documentation — https://kafka.apache.org/documentation/
- Elasticsearch documentation — https://www.elastic.co/elasticsearch/
- PostgreSQL documentation — https://www.postgresql.org/docs/
- Redis documentation — https://redis.io/docs/latest/
- iCalendar specification, RFC 5545 — https://www.rfc-editor.org/rfc/rfc5545
- IANA Time Zone Database — https://www.iana.org/time-zones
- Google Site Reliability Engineering books — https://sre.google/books/
