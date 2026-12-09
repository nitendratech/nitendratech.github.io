---
title: "Design Twitter and Instagram: Social Feeds and Timelines"
description: "Design social feeds like Twitter and Instagram: fan-out on write versus read, timeline ranking, media storage, the celebrity problem, and like counters."
pubDate: 2027-07-12
author: "nitendratech"
category: "Data Engineering"
subcategory: "System Design"
draft: false
tags: ["system-design", "distributed-systems", "caching", "databases", "data-engineering"]
image: "/images/featured/design-twitter-instagram-social-feeds.jpg"
imageAlt: "Design Twitter and Instagram: Social Feeds and Timelines"
---

## What Is the Problem?

**Definition:** "Design Twitter" (or Instagram's feed) is the interview prompt for a social timeline: users post short content, follow other users, and open the app to see a feed of posts from the people they follow, ranked so the most relevant comes first. The hard problem is not storing posts — it is assembling a personalized feed for hundreds of millions of users, fast, every time they open the app.

The interviewer is testing one central tension: do you generate the feed when a post is written (fan-out on write) or when a feed is read (fan-out on read)? Everything else — caching, ranking, the celebrity problem — follows from that choice.

## Clarify First: Requirements

**Functional requirements:**
- Post content (text, photo, or short video) and delete it
- Follow and unfollow users
- Home feed: posts from followed users, ranked
- Like, comment, and share a post
- Notifications for likes, follows, and mentions
- Search users and hashtags (mention as a separate subsystem, not the core)

**Non-functional requirements:**
- Feed load latency: the home feed should appear in well under a second
- Scale: hundreds of millions of users, billions of posts
- High availability: reads must work even when parts of the system are down
- Freshness: a post from someone you follow should appear in your feed quickly
- The celebrity problem: a user with 100 million followers must not break the system when they post

**The trade-off to say out loud:** "The core decision is where the fan-out happens — at write time or at read time. I will design the hybrid that real systems use, and I will explain what each side costs."

## Back-of-the-Envelope: The Numbers That Drive the Design

State assumptions, then do the arithmetic. These are interview assumptions, not published figures.

- **Users:** assume 300 million daily active users.
- **Posts:** assume each user posts once a day on average — 300 million posts a day, or about 3,500 posts a second.
- **Follows:** assume the average user follows 200 accounts.
- **Feed reads:** assume each user opens the feed 10 times a day — 3 billion feed loads a day, about 35,000 reads a second.
- **Storage:** assume a post record (text plus metadata) is about 1 KB. 300 million posts a day is ~300 GB of post data a day, before media. Media dominates storage: assume 20% of posts carry a photo of ~500 KB, which is ~30 TB a day of new images.

Two conclusions fall out immediately. First, reads outnumber writes by roughly ten to one, which pushes toward doing work at write time. Second, the fan-out math is brutal: 3,500 posts a second times 200 followers each is 700,000 feed entries written per second if every post is pushed to every follower. That number is the reason the pure push model breaks.

## The Architecture, Part by Part

### 1. The Central Choice: Fan-Out on Write, Fan-Out on Read, or Hybrid

**Fan-out on write (push model):** When a user posts, the system writes a copy of the post ID into the timeline cache of every follower. Reading a feed is then a single fast lookup of a precomputed list. Writes are expensive — one post becomes hundreds of writes — but reads are cheap and fast. The problem is the celebrity: a user with 100 million followers turns one post into 100 million writes, which stalls the whole system.

**Fan-out on read (pull model):** When a user opens the feed, the system fetches the recent posts of everyone they follow and merges them on the fly. Writes are cheap — one post, one write — but reads are expensive: 200 lookups and a merge for every feed load, 3 billion times a day.

**Hybrid (the answer to give):** Use fan-out on write for ordinary users and fan-out on read for celebrities. The rule is a follower-count threshold: if the poster has fewer than, say, 10,000 followers, push their post into followers' timelines; if they have more, do not push — instead, when a reader opens their feed, fetch the celebrity's recent posts and merge them in. The threshold is tunable. This is the standard industry answer, and naming it explicitly is what the interviewer is listening for.

**The trade-off to say out loud:** "Push makes reads fast and writes expensive; pull makes writes cheap and reads expensive. The hybrid spends the write budget where it is small — ordinary users — and pays the read cost only where the write cost would be catastrophic."

### 2. Timeline Storage and Caching

A precomputed timeline is a list of post IDs, newest first, per user. It lives in a fast distributed cache (Redis-style) because feed reads are the hottest path in the system. The durable source of truth is a database: posts stored by post ID, and per-user post lists stored in a sharded store keyed by user ID.

Two practical details matter:

- **Pagination:** Feeds are loaded in pages, not all at once. The cache stores the timeline as a sorted list and the client asks for the next page with a cursor (the ID of the last post seen). Offset-based pagination breaks when new posts arrive mid-scroll; cursor-based pagination does not.
- **Cache misses and cold users:** A user who has not opened the app in a month has no warm timeline in the cache. On their first open, the timeline is rebuilt from the database (fan-out on read, effectively) and then cached. The rebuild is slower, but it happens once.

**Data engineering parallel:** A precomputed timeline is a materialized view. The write path maintains it incrementally; the read path trusts it. When the materialization lags or is missing, the system falls back to computing from the source of truth — the same pattern as a serving layer backed by a lakehouse.

### 3. Ranking: Chronological Is the Baseline, Not the Product

A pure chronological merge of followed users' posts is the simple design — and the starting point, not the answer. Real feeds rank. The ranking pipeline is a data platform problem:

- **Offline (batch):** Spark-style jobs over engagement history compute features — how often you interact with each account, what topics you engage with, how fresh a post is — and train a ranking model. Features land in a feature store.
- **Online (serving):** At feed-load time, the system fetches the candidate posts (from the precomputed timeline), scores them with the model, and returns the top page. Scoring must complete in tens of milliseconds, so the model is small and the features are precomputed.

**The trade-off to say out loud:** "Chronological is cheap, predictable, and honest. Ranking buys engagement at the cost of a batch training pipeline, a feature store, and the risk that the ranking is wrong. I would ship chronological first and add ranking behind it."

### 4. Media Storage

Photos and videos are not stored in the post database. The upload flow is: the client uploads media to a blob store (object storage), gets back a media ID, and the post record references that ID. The media is transcoded into a few sizes, thumbnails are generated, and the results are served through a CDN. A post with a photo is therefore one small database row plus a few blob objects — the same split between bytes and metadata as in the YouTube design.

### 5. The Social Graph: Follows and Likes

The follow relationship is a graph: "A follows B" is an edge. It is stored in a sharded key-value store, in both directions — followers of B (needed for fan-out) and followees of A (needed for pull). Both directions are needed because the write path looks up followers and the read path looks up followees.

Likes are counters with the same problem as view counts: exact, strongly consistent counts at this write rate are too expensive. The design is a sharded counter per post, incremented asynchronously, with the displayed count allowed to be briefly stale. A like also generates a notification, which goes through a message queue so the like write itself stays fast.

### 6. Notifications

Notifications are a fan-out problem of their own: a like, a follow, or a mention produces a notification for one user. A message queue decouples the action from the notification write, and a per-user notification feed is stored the same way as a timeline — a list of recent events, newest first, cached for fast reads. Delivery to the phone goes through push-notification infrastructure, which is outside the scope of the design but worth naming.

## Failure Modes Worth Mentioning

- **A celebrity posts:** the hybrid model kicks in — no 100-million-write fan-out. Their posts are merged at read time, and the merge is bounded because only a handful of followed accounts are celebrities for any given user.
- **The timeline cache goes down:** feed reads fall back to the database, slower but working. Availability of reads is preserved by the fallback, not by the cache.
- **A post is deleted:** the delete must remove the post from the database and from every cached timeline that contains it. Deletes are rare, so a fan-out of the delete (or lazy filtering at read time — skip post IDs that no longer exist) is acceptable.
- **A ranking model misbehaves:** the serving layer falls back to chronological order. The fallback is the reason chronological is kept as a mode, not replaced.


## Common Mistakes

- **Picking one fan-out strategy and defending it absolutely.** The interviewer is waiting for the hybrid. Pure push dies on celebrities; pure pull dies on read volume.
- **Forgetting the celebrity problem entirely.** Any feed design that does not name it is incomplete — it is the reason the question exists.
- **Designing ranking before the feed works.** A chronological feed is the baseline; ranking is a data platform built on top of it. Proposing a model before a timeline is upside down.
- **Offset pagination.** In a feed where new posts arrive constantly, offsets skip and duplicate. Use a cursor.

## Related Reading

- [What Is System Design and How Interviews Work?](/blog/what-is-system-design-and-how-interviews-work/) — the interview framework for this walkthrough.
- [Caching and CDNs for System Design](/blog/caching-and-cdns-for-system-design/) — timeline and media caching.
- [Databases for System Design](/blog/databases-for-system-design/) — graph, post, and counter storage.
- [Messaging Queues and Task Scheduling](/blog/messaging-queues-and-task-scheduling/) — asynchronous fan-out work.
- [CAP Theorem](/blog/cap-theorem/) — consistency limits for feeds and counts.
- [Load Balancer](/blog/load-balancer/) — spreading read traffic across services.

## Key Takeaways

- The feed question is a fan-out question: push makes reads fast and writes expensive, pull is the reverse, and the hybrid is the answer.
- The celebrity problem is the constraint that forces the hybrid — one post must never become a hundred million writes.
- A timeline is a materialized view: maintained incrementally on the write path, cached for reads, rebuilt from the source of truth on a miss.
- Ranking is a data platform on top of the feed: batch features, a feature store, online scoring, and chronological order as the fallback.
- Media, the graph, and likes are separate stores with separate access patterns — blobs for bytes, a sharded store for edges, sharded counters for counts.

## Resources

- Designing Data-Intensive Applications, Martin Kleppmann — https://dataintensive.net/
- Redis documentation — https://redis.io/docs/latest/
- Amazon S3 documentation — https://aws.amazon.com/s3/
- Amazon CloudFront documentation — https://docs.aws.amazon.com/cloudfront/
- Apache Kafka documentation — https://kafka.apache.org/documentation/
- Apache Spark documentation — https://spark.apache.org/docs/latest/
- PostgreSQL Documentation — https://www.postgresql.org/docs/
