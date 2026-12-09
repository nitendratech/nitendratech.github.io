---
title: "What is Cache? And How Does it Work?"
description: "What cache is and how it works — cache types and layers, hit and miss behavior, eviction policies such as LRU and LFU, invalidation, and pitfalls."
pubDate: 2024-03-30
author: "nitendratech"
updatedDate: 2026-12-08
category: "Core Tech & Programming"
subcategory: "Caching"
draft: false
tags: ["caching", "programming", "tutorials"]
image: "/images/featured/cache.jpg"
imageAlt: "What is Cache? And How Does it Work?"
---

In software engineering, caching is the process of storing frequently accessed, expensive-to-produce data in a faster temporary storage area called a cache. The goal is to improve the performance and efficiency of applications by reducing the time and resources required to retrieve that data. A cache acts as short-term memory: it holds a limited set of recently or frequently used items close to the consumer, so repeat requests are served without returning to the slower original source.

Caching reduces load on backend systems and databases, which lowers CPU consumption, network bandwidth, and database query volume. The trade-off is freshness. Cached data is a copy, and every copy can diverge from the source, so caching is always a deliberate decision about how much staleness a use case can tolerate.

## How a Cache Works

A cache lookup follows a simple pattern. When an application needs a piece of data, it checks the cache first using a key that identifies the item. If the item is present, the lookup is a cache hit and the stored value is returned immediately. If the item is absent, the lookup is a cache miss, and the application fetches the value from the original source, stores a copy in the cache, and returns it. The next request for the same key then hits.

The cache hit ratio, the share of requests served from cache, is the central measure of caching effectiveness. A high hit ratio means the cache holds the right items; a low ratio means the system pays the overhead of cache lookups and storage while still loading the backend. Hit ratio depends on workload locality, the tendency of requests to repeat.

Because cache capacity is limited, storing a new item eventually requires removing an existing one. That removal decision is governed by an eviction policy, and entries can also expire after a configured time to live. Both mechanisms bound how stale a cached value can become.

## Common Use Cases of Cache

Caching appears at nearly every layer of computing, and each layer caches for the same reason: the next layer down is slower or more expensive to reach.

- **Hardware:** CPU caches hold recently used data and instructions close to the processor cores, hiding main memory latency.
- **Operating systems:** Page caches keep file contents in memory so repeated reads avoid disk access.
- **Web browsers:** Browsers store static assets such as images, stylesheets, and scripts so repeat visits load quickly.
- **Web and application servers:** HTTP caching and application-level caches store rendered pages, computed results, and session data.
- **Databases:** Buffer pools keep frequently accessed data pages in memory, and query caches store results of repeated queries.
- **Content delivery networks:** CDNs cache content at edge locations near users, reducing both latency and origin server load.

## Types of Caches

Caches differ in where they live and who shares them, and the placement decision shapes consistency and capacity.

### In-Memory Cache

An in-memory cache stores entries in the application's own process memory. It offers the lowest latency because no network hop is involved, but each instance holds its own copy and capacity is limited to one machine's memory. It suits small, read-heavy reference data that changes rarely.

### Distributed Cache

A [distributed cache](/blog/caching-and-cdns-for-system-design/) runs as a separate service, such as Redis or Memcached, shared by all application instances. Every instance sees the same cached values, capacity scales by adding nodes, and the cache survives application restarts. The cost is a network round trip on every lookup.

### Disk Cache

A disk cache stores entries on local solid-state or hard disk storage. It holds far more data than memory at lower speed, which suits large assets, build artifacts, and intermediate results that are expensive to regenerate but too large for RAM.

### Browser and HTTP Cache

Browser caches store responses on the client, governed by HTTP cache headers that declare how long a response may be reused and when it must be revalidated with the server.

| Cache type | Location | Shared across instances | Typical use |
| --- | --- | --- | --- |
| In-memory | Application process | No | Reference data, computed results |
| Distributed | Separate service such as Redis | Yes | Sessions, shared query results |
| Disk | Local storage | No | Large assets, build artifacts |
| Browser | Client device | Per user | Static web assets |

## Cache Eviction Policies

When a cache is full, an eviction policy decides which entry to discard to make room for a new one. The right policy depends on the access pattern of the workload.

- **First In First Out (FIFO):** The entry stored longest is evicted first, regardless of how often it was accessed.
- **Last In First Out (LIFO):** The most recently stored entry is evicted first, regardless of access frequency. This suits workloads where older entries remain valuable and new entries are transient.
- **Least Recently Used (LRU):** The entry that has gone longest without access is evicted first. LRU is the most common general-purpose policy because recent access predicts near-future access in most workloads.
- **Most Recently Used (MRU):** The most recently accessed entry is evicted first. This fits scanning workloads where data just read is unlikely to be read again soon.
- **Least Frequently Used (LFU):** Access counts are tracked, and the least frequently accessed entry is evicted first. LFU protects consistently popular items but can retain formerly popular entries long after interest fades unless counts decay over time.
- **Random Replacement (RR):** A candidate is selected at random and evicted. It requires no bookkeeping and performs surprisingly adequately when access patterns carry little locality.

## Cache Invalidation

Cache invalidation is the process of updating or removing cached data when the original source changes. It triggers on updates, inserts, and deletions of source records, and it ensures that consumers do not keep reading stale or incorrect information. Invalidation is widely considered the hardest part of caching, because the system must know that a change happened, know which cached entries it affects, and act before stale reads cause visible harm.

Several strategies cover most designs.

- **Time-based expiration:** Each entry carries a time to live, after which it is refetched. Simple and predictable, with staleness bounded by the chosen lifetime.
- **Write-through:** Writes update the cache and the source together, so cached values stay current at the cost of slower writes.
- **Write-around:** Writes go to the source only, and the cache entry is removed or left to expire, which suits data that is written once and read rarely.
- **Explicit invalidation:** Application code deletes or refreshes specific keys when source data changes, giving precise control where the affected keys are known.

The practical rule is to match the strategy to the cost of staleness. A product description that lags by minutes is harmless, while an account balance or inventory count may require immediate invalidation or no caching at all.

## Common Pitfalls

Caching introduces failure modes that only appear under production load. A cache stampede occurs when a popular entry expires and many concurrent requests miss simultaneously, all querying the backend at once; locking, request coalescing, or staggered expiration prevents the thundering herd. Caching error responses without a short lifetime can pin a transient failure in place after the source recovers. Finally, caching sensitive per-user data under keys that do not include the user identity can serve one user's data to another, which is a correctness and privacy defect rather than a performance issue. Cache keys must capture every dimension that changes the value.

## Related Reading

- [Caching and Persisting Mechanism in Spark](/blog/caching-persisting-mechanism-spark/) — How Spark's cache() and persist() operations store RDDs for reuse in later stages, and the persistence storage levels from MEMORY_ONLY to…
- [Caching and CDNs Interview Questions and Answers](/blog/caching-and-cdns-for-system-design-interview-questions/) — Interview questions and answers on caching and CDNs — distributed cache design, eviction, stampede, consistency, and CDN failure modes.
- [Most asked System Design Interview Questions](/blog/system-design-interview-questions/) — System design interview questions and answers on distributed systems, covering CDN, TTL, load balancing, caching, replication, the CAP theorem,…
- [What is a Load Balancer? How does load balancing work?](/blog/load-balancer/) — What a load balancer is, Layer 4 vs Layer 7 balancing, health checks, common algorithms including consistent hashing, sticky sessions, TLS…
- [Blockchain Technology](/blog/blockchain-technology/) — An introduction to blockchain for business — how blocks, hashing, and consensus work, distributed ledgers and DLT, permissioned versus…

## Key Takeaways

- A cache stores copies of frequently accessed data in faster storage so repeat requests avoid the slower original source.
- Hit ratio measures effectiveness, and caching only pays off where workloads show locality of repeated access.
- In-memory, distributed, disk, and browser caches trade latency, sharing, and capacity differently.
- Eviction policies such as LRU and LFU decide what leaves a full cache, and time-to-live expiration bounds staleness.
- Invalidation strategy must match the cost of stale data, and keys must capture every dimension that changes a value.

## Resources

- MDN Web Docs, HTTP Caching — https://developer.mozilla.org/en-US/docs/Web/HTTP/Caching
- Redis Documentation — https://redis.io/docs/latest/
- Memcached Documentation — https://memcached.org/
- Amazon Web Services, Caching Overview — https://aws.amazon.com/caching/
