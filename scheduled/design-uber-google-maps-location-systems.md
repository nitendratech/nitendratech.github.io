---
title: "Design Uber, Google Maps, and Proximity Services: Location Systems"
description: "Design location systems like Uber and Google Maps: geohashing, quadtrees, nearby-driver search, dispatch matching, ETA estimation, and location updates."
pubDate: 2027-07-07
author: "nitendratech"
category: "Data Engineering"
subcategory: "System Design"
draft: false
tags: ["system-design", "distributed-systems", "databases", "caching", "data-engineering"]
image: "/images/featured/design-uber-google-maps-location-systems.jpg"
imageAlt: "Design Uber, Google Maps, and Proximity Services: Location Systems"
---

## What Is a Location System?

A location system answers questions about where things are and how long it takes to get somewhere: which drivers are near me, how long until my ride arrives, which route is fastest. Uber, Google Maps, and food delivery all run on the same core problem — millions of moving objects reporting their position, and millions of queries asking what is nearby.

The design problem is a write problem before it is a read problem. Every driver's phone reports its location every few seconds, so the system ingests a continuous firehose of position updates. The reads — "find drivers near this point" — must answer in milliseconds, against data seconds old at most. A nearby-driver list a minute stale is a list of drivers who are no longer there.

**The interview framing:** an interviewer asking for Uber is testing whether you can index two-dimensional space. The names that matter are geohashing and quadtrees, and the answer they want is how a nearby search turns a spatial problem into a key lookup. The dispatch, ETA, and surge pricing are the layers on top.

## Step 1: Clarify the Requirements

**Functional requirements:**

- Drivers report their location continuously; the system tracks every active driver in near real time.
- A rider requests a ride; the system finds nearby available drivers and dispatches the best match.
- The rider sees the driver's location moving on a map, and an estimated time of arrival.
- The system computes routes and ETAs using live traffic conditions.
- Pricing responds to supply and demand — surge pricing when drivers are scarce relative to riders.

**Non-functional requirements:**

- Latency: nearby-driver search and dispatch in well under a second; location updates processed within seconds.
- Scale: millions of drivers and riders, with location updates arriving every few seconds per driver — tens of millions of writes per minute at peak.
- Freshness: driver positions must be seconds old, not minutes. Stale positions produce bad matches.
- Availability: the ride flow is revenue-critical; the dispatch path must survive node failures.
- Consistency: eventual consistency is acceptable for positions; dispatch decisions need stronger guarantees so two riders are not matched to the same driver.

**What is out of scope:** payments, the rider/driver mobile apps themselves, and the machine-learning models that predict demand in detail. The design is the location and matching system underneath them.

## Step 2: Indexing Space — Geohashing and Quadtrees

A location is a pair of coordinates. The problem is that a database cannot efficiently answer "what is near this point" from raw coordinates. The standard solution is to convert two-dimensional space into one-dimensional keys that preserve locality.

**Geohashing** does this by interleaving the bits of latitude and longitude into a single base32 string. The longer the hash, the smaller the area it describes, and nearby points usually share a long common prefix — so "find drivers near me" becomes "find keys with this prefix", a range lookup in an ordinary key-value index. The edge case is the boundary problem: two points a metre apart can fall in different cells and share no prefix, so a correct nearby search checks the neighbouring cells too — typically the eight surrounding cells.

**Quadtrees** solve it differently: recursively divide the map into four quadrants, subdividing only the quadrants with enough points. Dense city centres get fine-grained cells; empty countryside stays coarse. A nearby search walks to the cell containing the query point, then expands to neighbours until enough candidates are found. Quadtrees adapt to density, their advantage over a fixed geohash grid — but they are harder to distribute across machines, because the tree is a single structure.

**Data engineering example:** geohashing is partitioning applied to space. A Kafka topic of location updates can be keyed by geohash prefix, so all updates for one neighbourhood land in the same partition, in order. The skew problem is the same too: a downtown cell at rush hour is a hot partition, which is why production systems use finer cells in dense areas.

**The trade-off to say out loud:** "Geohashing turns a two-dimensional search into a key prefix lookup any key-value store can serve. I pay for it at cell boundaries, where I check neighbouring cells — and accept that, because the alternative is scanning every driver."

## Step 3: Nearby-Driver Search

With positions indexed by geohash, the nearby search is straightforward:

1. The rider's location is converted to a geohash at the chosen precision.
2. The system looks up the drivers in that cell and the eight neighbouring cells, from an in-memory store.
3. Candidates are filtered — available, not already on a trip, vehicle type matches — and ranked by distance and estimated pickup time.
4. If too few candidates are found, the search expands to the parent cell and repeats.

The store holding driver positions is an in-memory key-value store, typically Redis with its GEO commands. Positions are written on every update and read on every search, so it must handle very high write throughput with millisecond reads. Durability is secondary: if the store is lost, drivers re-report within seconds and the picture rebuilds itself — a live feed that replays itself.

**The trade-off to say out loud:** "Driver positions live in memory, not in a durable database, because the feed is self-healing — every driver re-reports within seconds. I trade durability for write throughput and latency."

## Step 4: Dispatch and Matching

Finding nearby drivers is only half the job; dispatch is choosing one and making sure two riders do not get the same driver.

The naive design — give the rider the nearest driver — breaks under load: the nearest driver might be finishing a trip, or ten riders might all see the same one. Production dispatch works in small batches: requests arriving within a few seconds are collected, and an assignment algorithm matches riders to drivers to minimise total pickup time. Batching trades a couple of seconds for far better matches and steadier behaviour under spikes.

Once a driver is assigned, the assignment must be atomic: the driver is marked busy in the same operation that creates the trip, so no second request can claim them. This is the one place in the design that needs a strong guarantee — a conditional write or a short-lived lock on the driver's record — because a double assignment is a visible, expensive failure.

**The trade-off to say out loud:** "Matching in small batches costs a few seconds and buys far better assignments. The assignment itself is the one atomic operation in the system, because a double-booked driver is a failure the rider sees."

## Step 5: ETA Estimation and Route Planning

An ETA is a route plus a traffic model. The road network is a graph — intersections are nodes, road segments are edges with a time cost that changes with traffic. Dijkstra's gives exact shortest paths, A* adds a geographic heuristic, and at production scale precomputed shortcuts (contraction hierarchies) answer route queries in milliseconds.

The traffic model is where the data engineering lives: every completed trip is a probe — the time it took to traverse each road segment, at a particular hour and day. Those probes stream into Kafka, a streaming job aggregates segment speeds in windows, and the results feed the routing service's edge costs. Historical patterns combine with live data to produce the ETA.

**Data engineering example:** the segment-speed table is a feature store in miniature — a batch layer for historical speeds, a streaming layer for live corrections, and a serving layer the routing engine reads.

## Step 6: Location Updates at Scale

The write path is the hardest scaling problem here: a million drivers reporting every 3 seconds is over 300,000 updates per second.

- **Ingestion:** phones send compact updates to a gateway, which validates them and forwards them to a Kafka topic keyed by geohash prefix.
- **Stream processing:** a streaming job filters noise and writes the latest position per driver to the in-memory store. Only the latest position matters, so the stream is a continuous upsert, not an append.
- **Throttling:** not every update needs to reach storage. A driver sitting in traffic sends the same position repeatedly, so the pipeline drops updates that move the position by less than a few metres.

**The trade-off to say out loud:** "Location updates are a stream of upserts. I filter noise at ingestion, keep only the latest position in memory, and archive raw updates to the lakehouse in batches — serving and analytics have different retention needs."

## Step 7: Surge Pricing Data Flow

Surge pricing is a supply-and-demand computation per geohash cell: a streaming job counts requesting riders and available drivers in each cell over a short window — say, five minutes — and computes a ratio. When demand exceeds supply by a threshold, the multiplier rises; when drivers arrive, it falls.

The pipeline is a standard streaming aggregation: events in, per-cell ratios out, served from a low-latency store the pricing service reads. The design decisions are the window size (too short and prices jitter; too long and they react slowly) and the cell granularity (too fine and counts are noisy; too coarse and one busy block surges a district).

**The trade-off to say out loud:** "Surge is a ratio over a window, not a real-time price. The window and cell size decide whether prices are stable or jittery, and fair or absurd."

## Step 8: Putting It Together — The Architecture

1. Driver phones send location updates to a gateway, which forwards them to Kafka, keyed by geohash prefix.
2. A streaming job cleans the updates and upserts the latest position per driver into an in-memory store.
3. A rider requests a ride; the dispatch service converts the rider's location to a geohash, reads the cell and its neighbours, and ranks nearby available drivers.
4. Requests are batched over a few seconds and matched to minimise total pickup time; the assignment is atomic.
5. The routing service computes the route and ETA from the road graph, using segment speeds from the streaming pipeline.
6. A separate streaming job computes per-cell supply and demand and feeds the surge pricing service.
7. Raw location events are archived to the lakehouse in batches for analytics.


## Common Mistakes

- **Querying by distance over raw coordinates.** Without a spatial index, every nearby search scans every driver. The geohash (or quadtree, or S2) is the design, not an optimization.
- **Forgetting the cell boundary problem.** Nearby points can sit in different cells. A design that checks only one cell silently misses the closest driver — the one standing just across the boundary.
- **Storing every GPS ping durably.** Location updates are a firehose of mostly-redundant data. The serving path needs only the latest position; the raw stream belongs in the lakehouse in batches.
- **Treating dispatch as a simple nearest-driver lookup.** Nearest-driver fails under load and double-books; batching and an atomic claim are the design.

## Related Reading

- [What Is System Design and How Interviews Work?](/blog/what-is-system-design-and-how-interviews-work/) — the interview framework for this walkthrough.
- [Databases for System Design](/blog/databases-for-system-design/) — indexing and storage for location data.
- [Caching and CDNs for System Design](/blog/caching-and-cdns-for-system-design/) — hot cells and cached map data.
- [Apache Kafka](/blog/apache-kafka/) — streaming location updates.
- [Traffic Management: DNS, Load Balancers, and Rate Limiters](/blog/traffic-management-dns-load-balancers-rate-limiters/) — routing update traffic at scale.
- [Back-of-the-Envelope Calculations for Data Engineers](/blog/back-of-the-envelope-calculations-for-data-engineers/) — estimating update volume.

## Key Takeaways

- Location search is an indexing problem: geohashing turns two-dimensional space into one-dimensional keys.
- Check neighbouring cells — the closest driver can be just across a cell boundary.
- Driver positions live in memory, because the feed is self-healing and only the latest position matters.
- Dispatch is batched matching plus one atomic claim, not a nearest-driver lookup.
- ETAs come from a road graph plus a streaming feature pipeline of segment speeds.
- Surge pricing is a per-cell supply-and-demand ratio over a time window.
- The same event stream feeds both the serving path and the lakehouse analytics path.

## Resources

- Designing Data-Intensive Applications, Martin Kleppmann — https://dataintensive.net/
- Apache Kafka documentation — https://kafka.apache.org/documentation/
- Apache Spark documentation — https://spark.apache.org/docs/latest/
- Delta Lake documentation — https://docs.delta.io/latest/delta-intro.html
- Redis documentation — https://redis.io/docs/latest/
- Google Site Reliability Engineering books — https://sre.google/books/
- PostGIS Documentation — https://postgis.net/documentation/
