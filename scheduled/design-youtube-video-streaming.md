---
title: "Design YouTube: Video Streaming at Scale"
description: "Design a video platform like YouTube: uploads, transcoding pipelines, chunked blob storage, CDN delivery, search, recommendations, and view counts."
pubDate: 2027-07-05
author: "nitendratech"
category: "Data Engineering"
subcategory: "System Design"
draft: false
tags: ["system-design", "distributed-systems", "caching", "data-storage", "streaming"]
image: "/images/featured/design-youtube-video-streaming.jpg"
imageAlt: "Design YouTube: Video Streaming at Scale"
---

## What Is the Problem?

**Definition:** "Design YouTube" is the interview prompt for a video platform: users upload videos, other users watch them on demand, and the system recommends what to watch next. Underneath that simple description are three hard problems: storing an enormous amount of video cheaply, delivering it to viewers with low latency anywhere in the world, and deciding what each viewer should see next.

The interviewer is not testing whether you know YouTube's internal architecture. They are testing whether you can decompose a huge system into parts, pick the right storage and delivery strategy for each part, and reason about the trade-offs out loud.

## Clarify First: Requirements

Before drawing boxes, pin down the scope. In an interview, ask — or state your assumptions out loud:

**Functional requirements:**
- Upload a video, with a title, description, and tags
- Watch a video on demand, with playback controls and adaptive quality
- Search for videos
- Recommendations: a home feed and "up next" suggestions
- Social actions: likes, comments, subscriptions, view counts
- Live streaming is a separate problem — say whether it is in scope (here: mention it briefly, design for on-demand first)

**Non-functional requirements:**
- Scale: hundreds of millions of daily viewers, billions of videos stored
- Low playback latency: a video should start in a couple of seconds
- High availability: watching should work even when parts of the system fail
- Durability: an uploaded video must not be lost
- Cost matters: storing every video in many quality levels is expensive, so storage efficiency is a real design constraint

**The trade-off to say out loud:** "On-demand playback and recommendations are the core. Live streaming changes the ingestion path completely, so I will design on-demand first and note where live would differ."

## Back-of-the-Envelope: The Numbers That Drive the Design

State assumptions, then do the arithmetic. The numbers below are interview assumptions, not published figures — what matters is showing the method.

- **Uploads:** assume 500 hours of video uploaded per minute. That is 30,000 hours per hour, or 720,000 hours per day.
- **Storage:** assume one hour of video at a mid-range quality is roughly 1 GB after compression (the exact number depends on resolution and codec; the order of magnitude is what matters). 720,000 hours a day is about 720 TB of new raw video a day — before transcoding into multiple quality levels multiplies it several times over.
- **Views:** assume 1 billion video views a day, average watch length 10 minutes. That is about 10 billion minutes watched a day, or roughly 7 million concurrent viewers at any moment on average, with peaks several times higher.
- **Bandwidth:** a 1080p stream at ~5 Mbps for 7 million concurrent viewers is ~35 Tbps of egress. No single data center serves that. This is why the delivery layer is a CDN, not an origin server.

**The trade-off to say out loud:** "The storage and bandwidth numbers rule out a centralized design immediately. Storage must be a distributed blob store, and delivery must happen from the edge, close to the viewer."

## The Architecture, Part by Part

### 1. Upload Pipeline

Upload is an asynchronous pipeline, not a single request.

1. The client uploads the raw video to an upload server, which stores it in a blob store (object storage — S3-style) and returns a video ID.
2. An event is published to a message queue: "video X is ready for processing."
3. A fleet of transcoding workers picks up the job. Transcoding converts the raw file into several quality levels (144p to 4K) and splits each one into small chunks, typically 2–10 seconds long. This chunking is what makes adaptive streaming possible.
4. Thumbnails are generated, metadata is extracted (duration, resolution), and the video's status moves from "processing" to "ready."
5. A notification goes to subscribers.

Transcoding is the expensive step — it is CPU-heavy and slow — so it runs in a queue with retries, priority for popular creators, and the ability to scale the worker fleet up and down. A failed transcode retries without re-uploading, because the raw file is already safely in the blob store.

**Data engineering parallel:** This is an ETL pipeline. Raw video lands in a bronze zone, transcoding is the transformation step, and the chunked renditions are the curated output. The same patterns apply: idempotent tasks (re-running a transcode must not duplicate output), a durable queue between stages, and a dead-letter queue for files that fail repeatedly.

### 2. Storage: Blobs and Metadata Are Different Problems

Video bytes and video metadata need different stores.

- **Video bytes** live in a distributed blob store (object storage). Objects are large, immutable, and written once and read many times — exactly what object storage is built for. Each quality level is stored as a set of chunks, so a player can fetch chunk 47 of the 1080p rendition without downloading the whole file.
- **Metadata** (title, description, uploader, upload time, tags, view count, like count) lives in a database. A relational database works for the core metadata because the access pattern is a lookup by video ID. At YouTube's scale, metadata is sharded — by video ID hash, for example — and replicated for availability.

Keep the two stores separate in your design. An interviewer who hears "store the video in the database" will mark it down; a blob store and a metadata store are different tools for different access patterns.

### 3. Delivery: CDN and Adaptive Bitrate

Delivery is where the user experience is won or lost, and it has two ideas:

**CDN (content delivery network):** Popular video chunks are cached on edge servers close to viewers. When someone in Texas presses play, the chunks come from a nearby edge node, not from a central data center. The origin only serves a chunk when no edge node has it yet. This is the same caching idea from the foundations post, applied to video: hot content lives at the edge, cold content is fetched on demand, and TTLs plus versioning handle invalidation (video chunks are immutable, so invalidation is rarely a problem).

**Adaptive bitrate streaming (HLS/DASH):** The player downloads chunks one at a time and picks the quality level for each chunk based on current network conditions. Bandwidth drops mid-video? The next chunk comes at 480p instead of 1080p, and playback continues instead of buffering. The player keeps a small buffer of upcoming chunks so brief network dips are invisible.

**The trade-off to say out loud:** "The CDN trades storage at the edge for latency. Storing every chunk everywhere would be wasteful, so only popular content is pushed to the edge and the long tail is fetched on demand."

### 4. Search and Discovery

Search is a separate system, not a database query. An inverted index (the same structure a search engine uses) maps terms to video IDs, and ranking combines text relevance with engagement signals — views, watch time, freshness, and the searcher's history. The index is built by a batch pipeline that crawls metadata and by a streaming path that makes new videos searchable within minutes of upload.

**Data engineering parallel:** A search index is a derived dataset. The source of truth is the metadata store; the index is rebuilt and updated by pipelines. When the index lags, search results are stale — the same eventual-consistency story as any lakehouse serving layer.

### 5. Recommendations: The Data Platform Inside the Product

Recommendations are where the data engineering is most visible. The classic design has two stages:

- **Offline (batch):** Spark-style jobs process watch history, likes, and session data from the data lake to build candidate sets and train ranking models. Features are computed in batch and stored in a feature store.
- **Online (serving):** When a viewer opens the home page, a serving layer fetches candidates, scores them with the model, and returns a ranked list in tens of milliseconds. The features used at serving time must match the features used in training — training-serving skew is the bug to name here.

This is the part of the design where a data engineer has the most to say in an interview: bronze/silver/gold layers for watch events, streaming aggregation for trending videos, and a feature store bridging batch training and online serving.

### 6. View Counting: Exact Is Too Expensive

A view count that is always exactly right is not worth its cost. The standard design is:

- Playback events stream into a message queue (Kafka-style).
- A streaming job aggregates them in windows and writes approximate counts to a fast store.
- The displayed count is updated periodically, not on every view, and duplicates are filtered by deduplicating on (user, video, session window).

**The trade-off to say out loud:** "A view count that is a few seconds stale and off by a fraction of a percent is fine. Paying for a strongly consistent counter on every play would bottleneck the whole system."

## Failure Modes Worth Mentioning

- **A transcoding worker dies mid-job:** the queue redelivers the task; the job is idempotent, so the retry is safe.
- **An edge node goes down:** the player falls back to another edge node or to the origin. Playback degrades, it does not stop.
- **A metadata shard is unavailable:** reads fail over to a replica. Writes to that shard queue up or are rejected with a clear error, but watching already-published videos keeps working.
- **A viral video spikes traffic:** the CDN absorbs the read burst; the origin never sees it. The write path (uploads, likes) is unaffected because reads and writes are separate paths.


## Common Mistakes

- **Designing the upload as a synchronous request.** Uploading and transcoding take minutes; the client must get a video ID immediately and the processing must happen asynchronously in a queue.
- **Putting video bytes in the database.** Blob storage and metadata storage are different tools. Mixing them is the most common structural error in this question.
- **Forgetting the write path for reads.** Likes, views, and comments are writes at massive scale. If your design only covers "watch a video," you have covered half the system.
- **Demanding exact view counts.** Insisting on a strongly consistent counter for every play shows you have not weighed cost against user-visible value.

## Related Reading

- [What Is System Design and How Interviews Work?](/blog/what-is-system-design-and-how-interviews-work/) — the interview framework for this walkthrough.
- [Caching and CDNs for System Design](/blog/caching-and-cdns-for-system-design/) — edge delivery for popular video.
- [Data Pipeline](/blog/data-pipeline/) — pipelines behind transcoding and analytics.
- [Apache Kafka](/blog/apache-kafka/) — event streams for views and uploads.
- [Databases for System Design](/blog/databases-for-system-design/) — metadata storage choices.
- [Back-of-the-Envelope Calculations for Data Engineers](/blog/back-of-the-envelope-calculations-for-data-engineers/) — storage and bandwidth estimation.

## Key Takeaways

- Split the problem: upload pipeline, blob storage, metadata store, CDN delivery, search, recommendations, and counting are separate subsystems with different storage and consistency needs.
- Video bytes go in a blob store as immutable chunks; metadata goes in a sharded database; delivery happens from the edge.
- Transcoding is an asynchronous, queue-driven pipeline — idempotent tasks, retries, and a dead-letter queue.
- Recommendations are a data platform: batch feature computation in the lake, online serving from a feature store, and training-serving consistency as the correctness issue.
- View counts are approximate and delayed by design. Exactness is not worth its price.

## Resources

- Designing Data-Intensive Applications, Martin Kleppmann — https://dataintensive.net/
- Amazon S3 documentation — https://aws.amazon.com/s3/
- Amazon CloudFront documentation — https://docs.aws.amazon.com/cloudfront/
- Apache Kafka documentation — https://kafka.apache.org/documentation/
- Apache Spark documentation — https://spark.apache.org/docs/latest/
- HTTP Live Streaming (RFC 8216) — https://www.rfc-editor.org/rfc/rfc8216
