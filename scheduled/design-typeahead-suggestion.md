---
title: "Design Typeahead Suggestion: Autocomplete at Scale"
description: "Design typeahead and autocomplete at scale: tries, prefix ranking, hot-prefix caching, typo handling, personalization, and the latency budget."
pubDate: 2027-07-19
author: "nitendratech"
category: "Data Engineering"
subcategory: "System Design"
draft: false
tags: ["system-design", "caching", "databases", "distributed-systems", "data-engineering"]
image: "/images/featured/design-typeahead-suggestion.jpg"
imageAlt: "Design Typeahead Suggestion: Autocomplete at Scale"
---

## What Is Typeahead?

Typeahead — also called autocomplete — is the feature that suggests completions while a user is still typing: the search box on Google, the "to" field in an email client, the command palette in an editor. The user types a few characters and the system returns a ranked list of suggestions in well under a tenth of a second.

The design problem is a latency problem. A suggestion that arrives after the user has finished typing is useless. Everything in this design exists to serve one number: the response must come back in roughly 50 to 100 milliseconds, while handling tens of thousands of queries per second, against a corpus of millions of candidate terms, with typos tolerated and popularity reflected in the ranking.

**The interview framing:** an interviewer asking for typeahead is testing whether you can pick the right data structure (a trie), reason about ranking as a data problem, and defend a latency budget with caching and offline index building. The product is simple; the engineering is in the numbers.

## Step 1: Clarify the Requirements

**Functional requirements:**

- As the user types each character, return the top 5 to 10 suggestions matching the prefix.
- Suggestions should be ordered by relevance: popularity first, then personalization.
- The system should tolerate typos and offer corrections.
- Suggestions should reflect fresh trends — a query that spikes today should appear today.

**Non-functional requirements:**

- Latency: under 100 ms end to end, ideally under 50 ms. Typing feels instant or it feels broken.
- Availability: a search box that fails is a visible outage, so the serving path must survive single-node failures.
- Scale: tens of thousands of queries per second for a large service, with a corpus of millions of distinct terms.
- Freshness: the index must update as popularity changes — hourly at minimum, faster for trending terms.

**What is out of scope:** the full search engine behind the suggestions. Typeahead only produces the completions; clicking a suggestion hands off to search. Drawing this boundary early is exactly what the interviewer wants to see.

## Step 2: The Core Data Structure — The Trie

**Definition:** A trie (prefix tree) is a tree where each node represents one character, and the path from the root to a node spells out a prefix. All completions of a prefix live in the subtree below the node for that prefix.

A trie is the natural data structure for this problem because a lookup is proportional to the length of the prefix, not the size of the corpus. Looking up "dat" walks three edges — d, a, t — and the subtree below that node contains every term starting with "dat": "data", "database", "data engineering", "data lake". Finding the top suggestions is a traversal of that subtree, collecting the highest-ranked terms.

Each node stores the term's metadata: search frequency, recency, and a precomputed score. The leaves — nodes marked as complete terms — carry the suggestion itself. In practice, the trie is often compressed into a radix tree (shared single-child paths collapsed) or a finite-state transducer, which stores the same information in far less memory. A large production corpus fits in a few gigabytes of memory, which is why the serving layer keeps the trie in RAM rather than on disk.

**The trade-off to say out loud:** "A trie gives me prefix lookup in time proportional to the prefix length, independent of corpus size. The cost is memory — I am storing every character of every term — so I compress it and keep it in memory on the serving nodes."

## Step 3: Ranking — Popularity, Recency, and Personalization

A trie returns candidates; ranking decides the order. The score for a suggestion is a blend of three signals:

- **Frequency:** how often the term is searched overall. Historical query logs, aggregated over weeks, give the base score. "data engineering" outranks "data entry" because far more people search for it.
- **Recency:** how hot the term is right now. A term spiking in the last hour gets a boost, so trending topics surface quickly. This is usually a decaying score — a spike's boost fades over hours, not days.
- **Personalization:** what this user has searched before. If you searched for "delta lake" yesterday, "del" should suggest it to you before the global ranking would. Personalized suggestions are stored per user (or per user segment) and merged with the global list.

Ranking usually happens in two stages: the trie returns a few dozen candidates, and a ranking function scores and sorts them. The interview point is to separate candidate generation (fast, trie-based) from ranking (richer, slower).

**Data engineering example:** the frequency table is a batch aggregation problem. Query logs stream into Kafka, a Spark job aggregates counts per term per day into a Delta Lake table, and a scheduled job rebuilds the ranked term list. The trie is built from that table, not from raw logs — the pipeline is the boundary between the analytics world and the serving world.

## Step 4: Caching Hot Prefixes

Most typeahead traffic is concentrated on a small set of prefixes. The first few characters of popular queries — "da", "dat", "how", "what" — account for an outsized share of requests. So the serving path has a cache in front of the trie:

- A distributed cache (Redis or Memcached) stores the top suggestions for the most common prefixes. A cache hit returns in a few milliseconds and never touches the trie.
- The cache is populated from the same offline build that produces the trie, and refreshed on the same schedule — hourly, or faster for trending prefixes.
- A CDN or edge cache can serve the very hottest prefixes even closer to the user, although this is only worth it for globally popular queries.

**The trade-off to say out loud:** "I cache the hot prefixes because the traffic distribution is skewed — a small number of prefixes dominate. The cache trades a little freshness for a lot of latency and a lot of load off the index."

## Step 5: Handling Typos

Users mistype. A good typeahead corrects "dta engineering" to "data engineering" instead of returning nothing. There are two standard approaches:

- **Edit distance:** allow suggestions within one or two edits (insertion, deletion, substitution, transposition) of the typed prefix. The classic way to do this efficiently is a deletion-based index — store every term with each of its one-deletion variants, so a lookup for a mistyped prefix can find the original term by deleting one character from the query too. This is how many production systems implement fuzzy search without scanning the whole corpus.
- **Phonetic and learned corrections:** for common misspellings, a correction table built from logs — pairs of "what the user typed" and "what they eventually clicked" — is more accurate than any distance metric. The logs already contain the corrections; the pipeline just has to extract them.

Typo handling runs only when exact-prefix results are thin, so the common path stays fast and the extra cost is paid only where needed.

**The trade-off to say out loud:** "Exact prefix match is the fast path. Fuzzy matching is a fallback that fires only when exact results are thin — I never pay the fuzzy cost on every keystroke."

## Step 6: Scale, Freshness, and the Offline Build

The serving path and the build path are separate systems:

**Serving path:** the user types → a load balancer routes to an API node → the API checks the prefix cache → on a miss, it queries the trie service → the ranker orders the candidates → the response returns. Each hop is measured in single-digit milliseconds. Trie nodes are replicated and sharded by prefix range, so adding traffic means adding nodes, not redesigning.

**Build path:** query logs land in a data lake → a batch job (Spark) aggregates frequencies, extracts typo corrections, and computes trending scores → a new trie is built and validated offline → the new index is pushed to the serving nodes, usually as a rolling update so there is no downtime. The build runs hourly or daily; trending terms get a faster lane, with a small delta update every few minutes.

Sharding by prefix range means a lookup touches exactly one machine, and replication covers node failures. The index is read-only during serving, which makes replication simple — there are no writes to coordinate, only periodic replacement of the whole index.

**Data engineering example:** this is a lambda-style split you already know — a batch layer that rebuilds the index on a schedule, and a serving layer that answers from the latest built artifact. The same shape appears in feature stores, search indexes, and recommendation serving. The freshness question is always the same: how stale can the serving artifact be before the product suffers? For typeahead, an hour is usually fine; for trending terms, minutes.

## Step 7: Putting It Together — The Architecture

1. The user types a character; the client sends the current prefix to the API.
2. The API looks up the prefix in the distributed cache. On a hit, it returns the cached suggestions.
3. On a miss, the API routes to the trie shard that owns the prefix range, collects the top candidates, and ranks them.
4. If exact results are thin, the fuzzy path runs — deletion-based lookup or the correction table.
5. Personalized suggestions, if any, are merged in and the top 5 to 10 are returned.
6. Offline, a batch pipeline rebuilds the frequency tables, the trie, and the cache contents from query logs on a schedule, with a fast lane for trending terms.

The whole request, cache hit or miss, completes in well under 100 ms. The expensive work — aggregation, ranking computation, index building — happens offline, where latency does not matter.


## Common Mistakes

- **Designing the serving path around a database query.** A database is the source of truth for terms, not the per-keystroke lookup path. Every keystroke hitting disk is a design that misses the latency budget.
- **Forgetting the offline build.** The trie, the frequencies, and the cache contents all come from a batch pipeline. A design with no build path is a design with a stale index and no way to fix it.
- **Ranking with frequency alone.** Frequency without recency means yesterday's news outranks today's. Without personalization, every user sees the same list. A good answer names all three signals.
- **Treating typo handling as the main path.** Fuzzy matching is expensive. Running it on every keystroke wastes the latency budget; it belongs behind the exact-match fallback.

## Related Reading

- [What Is System Design and How Interviews Work?](/blog/what-is-system-design-and-how-interviews-work/) — the interview framework for this walkthrough.
- [Cache](/blog/cache/) — caching hot prefixes close to users.
- [Caching and CDNs for System Design](/blog/caching-and-cdns-for-system-design/) — edge caching for suggestion traffic.
- [Databases for System Design](/blog/databases-for-system-design/) — storage for terms and frequencies.
- [Data Pipeline](/blog/data-pipeline/) — the offline pipeline that rebuilds the index.
- [Traffic Management: DNS, Load Balancers, and Rate Limiters](/blog/traffic-management-dns-load-balancers-rate-limiters/) — handling keystroke request volume.

## Key Takeaways

- Typeahead is a latency problem: the whole design serves a 50–100 ms budget.
- A trie gives prefix lookup in time proportional to the prefix length, independent of corpus size.
- Ranking is a data problem — frequency, recency, and personalization, computed offline and served from memory.
- Cache the hot prefixes: skewed traffic means a small cache absorbs a large share of load.
- Typo handling is a fallback, not the main path.
- Serving and building are separate systems: an in-memory serving path fed by a batch pipeline that rebuilds the index on a schedule.

## Resources

- Designing Data-Intensive Applications, Martin Kleppmann — https://dataintensive.net/
- Apache Kafka documentation — https://kafka.apache.org/documentation/
- Apache Spark documentation — https://spark.apache.org/docs/latest/
- Delta Lake documentation — https://docs.delta.io/latest/delta-intro.html
- Redis documentation — https://redis.io/docs/latest/
- Elasticsearch Documentation — https://www.elastic.co/guide/en/elasticsearch/reference/current/index.html
