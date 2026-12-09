---
title: "Caching and CDNs Interview Questions and Answers"
description: "Interview questions and answers on caching and CDNs — distributed cache design, eviction, stampede, consistency, and CDN failure modes."
pubDate: 2026-11-23
author: "nitendratech"
updatedDate: 2026-12-08
category: "Data Engineering"
subcategory: System Design
draft: false
tags: ["system-design", "interview-questions", "caching"]
image: "/images/featured/caching-and-cdns-for-system-design-interview-questions.jpg"
imageAlt: "Caching and CDNs Interview Questions and Answers"
---

These questions cover the caching and CDN designs from the companion post, "Caching and CDNs: Distributed Cache, Eviction, and Content Delivery" — the placement, eviction, and failure questions interviewers ask when the cache is part of the design. Each answer states a position first, then the systems reasoning behind it, because interviewers evaluate judgment about trade-offs rather than recall of definitions. Read the companion post first for the full design, then use these questions to test whether the decisions hold under pressure.

## Interview Questions

**1. "Design a [distributed cache](/blog/caching-and-cdns-for-system-design/). How do you place data across nodes?"**

**Hash keys consistently.** Consistent hashing maps keys and nodes onto a ring, so adding or removing a node remaps only the keys near that node instead of the entire keyspace. Replicate each entry to neighboring nodes so one failure does not cold-start its shard. The trap is designing for [cache](/blog/cache/) durability; the backing store remains the source of truth, and losing entries must only cost latency.

**2. "When would you use LFU instead of LRU?"**

**Match eviction to access.** LRU assumes recency predicts reuse, which fails when a one-time scan touches many cold keys and evicts the hot set. LFU tracks access frequency, so persistently popular entries survive scans. The cost is bookkeeping and slow adaptation when popularity shifts. The trap is naming an algorithm without identifying the access pattern that justifies it.

**3. "What is cache stampede, and how do you prevent it?"**

**Coalesce concurrent misses.** When a popular entry expires, many requests miss together and recompute the same value against the database. Lock or coalesce so one requester recomputes while others wait or serve stale, and add jitter to TTLs so entries never expire in lockstep. The failure mode is a self-inflicted traffic spike that arrives exactly when the entry is hottest.

**4. "How do you keep a cache consistent with the database?"**

**Bound staleness explicitly.** TTLs cap how stale an entry can become and need no cooperation from writers, so they are the reliable baseline. Explicit invalidation on write is fresher but breaks when any write path forgets to invalidate. Versioned keys are most robust because a new version is a new key. The trap is promising strong consistency from a cache.

**5. "How does a CDN decide what to cache, and what can go wrong?"**

**Cache by response headers.** Cache-control headers mark static, shareable content for edge caching, while personalized or dynamic responses pass through to the origin. Two failures dominate: a purge that fails to propagate leaves one region serving stale content, and caching a personalized response leaks one user's data to another. The second failure is a security incident, not a performance bug.

**6. "Your cache node dies. What happens?"**

**Degrade, then repopulate gradually.** Its entries are gone, so reads for those keys miss to the backing store and refill the cache. The danger is the repopulation storm, where full production traffic lands on the database at once. Replication, request coalescing, and admission limits on misses bound the blast radius. The trap is sizing the database only for cache-hit traffic.

**7. "Cache-aside or write-through: which do you choose?"**

**Default to cache-aside.** The application reads the cache, falls back to the database on a miss, and populates the entry, so only requested data occupies memory. Write-through updates cache and database together, keeping entries warm but caching data nobody may read and coupling write latency to both systems. The trap is write-through without a plan for partial failure between the two writes.

**8. "How do you choose a TTL?"**

**Derive it from staleness tolerance.** The TTL is a correctness parameter first: it states how old data may be before users or downstream systems are harmed. Shorter TTLs raise database load and miss rates; longer TTLs raise staleness. Add jitter so synchronized expirations do not create stampedes. The trap is picking a round number with no stated staleness budget behind it.

**9. "What is a hot key, and how do you handle it?"**

**Replicate the hot entry.** A single key receiving disproportionate traffic overloads the one node that owns it, because consistent hashing cannot split a key. Replicate that entry across nodes, cache it locally in application processes with a short TTL, or shard it with key suffixes and merge reads. The trap is adding cache nodes, which does nothing for one saturated key.

**10. "When should you add a local in-process cache in front of a distributed cache?"**

**Cache locally for read-heavy data.** A small in-process cache removes network round trips for the hottest entries and shields the distributed tier during spikes. The cost is coherence: every process holds its own copy, so invalidation becomes TTL-bound and memory is duplicated across instances. The trap is local caching mutable data that requires prompt visibility of writes.

**11. "How do you invalidate CDN content when it changes?"**

**Version URLs, purge sparingly.** Embedding a content hash or version in the URL makes new content a new cache entry, so no purge is needed and old entries expire naturally. Purge APIs remain necessary for incorrect or sensitive content, but propagation is asynchronous and regional. The trap is depending on instant global purge as part of a correctness argument.

**12. "What belongs at the CDN edge versus the origin?"**

**Push shareable bytes outward.** Static assets, images, downloads, and cacheable API responses belong at the edge, close to users, because they are identical for many requesters. Personalized, authenticated, or rapidly changing responses belong at the origin, or at the edge only with a carefully designed cache key. The trap is a cache key that omits a dimension the response varies on.

**13. "How do you measure whether a cache is working?"**

**Measure hits and origin load.** Hit ratio, miss latency, eviction rate, and the request rate reaching the backing store together show whether the cache absorbs load or merely adds a hop. A high hit ratio with rising origin load signals hot-key or stampede behavior. The trap is reporting hit ratio alone while the database saturates on misses.

**14. "What happens when the cache is full?"**

**Evict by policy, never block.** A cache must shed entries under memory pressure according to its eviction policy, because blocking writes turns a performance layer into an availability dependency. Monitor eviction rate as a capacity signal: sustained evictions of useful entries mean the working set exceeds memory. The trap is treating eviction as an error instead of normal operation.

**15. "How do negative caching and penetration attacks interact?"**

**Cache the absence briefly.** Repeated requests for keys that do not exist bypass the cache and hit the database every time, which is both wasteful and an attack vector. Caching a short-lived negative entry absorbs those lookups. Keep the negative TTL short so newly created data appears promptly. The trap is a long negative TTL that hides legitimately created records.

## Related Reading

- [Databases for System Design Interview Questions and Answers](/blog/databases-for-system-design-interview-questions/) — Interview questions and answers on databases for system design — NoSQL vs relational, replication, quorums, hot partitions, dual stores, and…
- [What Is System Design Interview Questions and Answers](/blog/what-is-system-design-interview-questions/) — Interview questions and answers on system design — what the interview tests, how to start an answer, what a good answer sounds like, how to…
- [Caching and Persisting Mechanism in Spark](/blog/caching-persisting-mechanism-spark/) — How Spark's cache() and persist() operations store RDDs for reuse in later stages, and the persistence storage levels from MEMORY_ONLY to…
- [What Is System Design? Interviews, Prep](/blog/what-is-system-design-and-how-interviews-work/) — What system design interviews actually test, how to prepare for them as a data engineer, and how to use a structured 45-minute framework to reason…

## Key Takeaways

- Consistent hashing places keys across nodes so adding or removing a node moves only a fraction of them.
- TTLs bound staleness to a known window; versioned keys and versioned URLs are the most robust invalidation.
- Cache stampede happens when a popular entry expires and every request misses at once — stagger TTLs, coalesce misses, or lock the first requester.
- Eviction policy, hot keys, and negative caching are access-pattern decisions, not default settings.
- A cache is a latency and load optimization, never the source of truth; the backing store must survive cache loss.

## Resources

- Redis documentation — https://redis.io/docs/latest/
- Memcached documentation — https://memcached.org/
- HTTP caching, MDN Web Docs — https://developer.mozilla.org/en-US/docs/Web/HTTP/Caching
- Amazon CloudFront documentation — https://docs.aws.amazon.com/cloudfront/
- Designing Data-Intensive Applications, Martin Kleppmann — https://dataintensive.net/
- The System Design Primer — https://github.com/donnemartin/system-design-primer
- System Design Roadmap — https://roadmap.sh/system-design
- Awesome System Design (curated resources) — https://github.com/madd86/awesome-system-design
