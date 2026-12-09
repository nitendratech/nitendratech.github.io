---
title: "Back-of-the-Envelope Calculations Interview Questions and Answers"
description: "Interview questions and answers on back-of-the-envelope calculations — sizing servers, storage, throughput vs latency, p99, bandwidth, and Little's Law."
pubDate: 2026-11-22
author: "nitendratech"
updatedDate: 2026-12-08
category: "Data Engineering"
subcategory: System Design
draft: false
tags: ["system-design", "interview-questions", "data-engineering"]
image: "/images/featured/back-of-the-envelope-calculations-interview-questions.jpg"
imageAlt: "Back-of-the-Envelope Calculations Interview Questions and Answers"
---

These questions cover the estimation techniques from the companion post, "Back-of-the-Envelope Calculations for Data Engineers." Interviewers use this math to test whether you can size a system before you design it. State every assumption out loud, round aggressively, and treat each number below as an illustrative example rather than a measured benchmark.

## Interview Questions

**Q: How many servers do I need to handle 10,000 requests per second?**

**Start with per-request cost.** Request count alone sizes nothing, because one request may read a cached key while another scans a table. Assume, for example, a 10-millisecond service time: Little's Law gives roughly 100 requests in flight. If one server comfortably holds 50 concurrent requests, you need at least two, plus headroom and redundancy. The trap is naming a server count before asking what each request does.

**Q: How much storage do I need for 1 TB a day over a year?**

**Multiply, then layer assumptions.** The raw total is 1 TB times 365 days, or about 365 TB. Three copies for replication raise that to roughly 1.1 PB, while a compressed columnar copy might shrink the curated data substantially, depending on the data. State retention, replication, compression, and index overhead separately. The trap is presenting one precise total while hiding the assumptions that dominate it.

**Q: What is the difference between throughput and latency?**

**Measure speed two ways.** Latency measures how long one request takes from start to finish. Throughput measures how many requests the system completes per second. Parallel workers raise throughput without necessarily reducing the latency of any single request, and batching can raise throughput while making each item wait longer. The trap is quoting throughput as proof that individual users experience a fast system.

**Q: Why does p99 matter more than average latency?**

**Averages hide the tail.** The p99 is the latency below which 99 percent of requests complete, so one request in a hundred runs slower. At an assumed 10,000 requests per second, that slow slice still represents about 100 requests every second. Fan-out makes matters worse because one page may wait on many services. The trap is capacity-planning against the mean and discovering the tail in production.

**Q: How do you estimate bandwidth for a file upload service?**

**Size for peak traffic.** Multiply uploads by average file size, then apply a peak factor. Assume one million uploads a day at 10 MB each: that is 10 TB a day, or roughly 115 MB per second averaged over the day. Convert bytes to bits for network capacity, and assume peak hours run several times higher. The trap is provisioning for the daily average and saturating links at peak.

**Q: What is Little's Law, and when do you use it?**

**Concurrency equals rate times time.** Little's Law states that the average number of items in a system equals the arrival rate multiplied by the average time each item spends there. Use it to size thread pools, connection pools, worker fleets, and queue consumers. It needs stable averages, so apply it to a defined time window. The trap is mixing peak arrival rates with average response times.

**Q: How do you estimate requests per second from daily active users?**

**Convert users to actions.** Start with daily active users, multiply by actions per user per day, and divide by the seconds in a day for the average rate. Assume 10 million users making 20 requests each: that is 200 million requests a day, or roughly 2,300 requests per second on average. Then apply a peak factor. The trap is treating every registered user as active every day.

**Q: How do you estimate whether a dataset fits in cache memory?**

**Size the hot set.** Multiply the number of hot keys by the average key and value size, then add overhead for metadata and fragmentation. Assume 100 million entries at 200 bytes each: the payload alone is about 20 GB, before overhead. Ask what fraction of traffic the hottest keys serve, because caching everything rarely pays. The trap is sizing for the full dataset when a small hot set drives most reads.

**Q: How do you estimate database storage from row counts?**

**Rows times row width.** Estimate the number of rows, multiply by the average stored size per row, and then add indexes, replication, and free space for updates. Assume one billion rows at 200 bytes each: the table payload is about 200 GB before indexes or copies. Growth rate matters as much as the starting size. The trap is forgetting indexes, which can rival the table itself.

**Q: How do you estimate peak load from average load?**

**Apply an explicit peak factor.** Traffic follows daily and weekly patterns, so the busiest hour often carries several times the average rate. State the factor you assume, such as three to five times average for a consumer workload, and justify it from the usage pattern. Provisioning, autoscaling speed, and queue depth all depend on that choice. The trap is designing for the average and calling the peak an anomaly.

**Q: How does the read-to-write ratio change your estimate?**

**Split reads from writes.** Reads scale with replicas and caches, while writes hit the primary store, its log, and every replica that applies them. Assume 100,000 requests per second at a 95-to-5 read-to-write split: you must absorb 5,000 writes per second, not 100,000. Index maintenance and replication lag follow the write rate. The trap is sizing the write path for total traffic, or ignoring writes because reads dominate.

**Q: How do you estimate how long a queue backlog takes to drain?**

**Compare drain rate to arrival.** Subtract the ongoing arrival rate from the consumer processing rate to get the net drain rate, then divide the backlog by that rate. Assume 600,000 queued messages, consumers processing 2,000 per second, and 1,000 new messages arriving per second: the backlog clears in about 600 seconds. The trap is ignoring new arrivals and promising recovery twice as fast as reality.

**Q: How do you estimate the cost of replication and redundancy?**

**Count every copy.** Storage multiplies by the replication factor, and write bandwidth multiplies because each write travels to every replica. Availability math matters too: assume a target of 99.9 percent uptime, which allows roughly 43 minutes of downtime in a 30-day month. Each additional nine cuts that budget by about ten times. The trap is budgeting for one copy of the data and one copy of the traffic.

**Q: How do you estimate log or event volume for a pipeline?**

**Events times event size.** Multiply events per second by average event size, then extend across the retention window. Assume 50,000 events per second at 1 KB each: that is about 50 MB per second, or roughly 4.3 TB a day before compression and replication. Separate hot retention from cheaper archival storage. The trap is estimating from event count alone while payloads quietly grow with each new field.

## Related Reading

- [Back-of-the-Envelope Calculations for Data Engineers](/blog/back-of-the-envelope-calculations-for-data-engineers/) — How to estimate servers, storage, bandwidth, and latency with rough numbers — the powers of ten, latency figures, and worked examples interviewers…
- [How can anyone Navigate on Linux using CD Command?](/blog/navigating-linux/) — How to navigate the Linux filesystem with the cd command — changing directories, going to a specific path, returning home with the tilde symbol,…
- [What are SQL Transactions?](/blog/sql-transactions/) — What SQL transactions are — a logical atomic unit of database operations satisfying the ACID properties — and the transaction controls: BEGIN…
- [What Is System Design Interview Questions and Answers](/blog/what-is-system-design-interview-questions/) — Interview questions and answers on system design — what the interview tests, how to start an answer, what a good answer sounds like, how to…
- [Databases for System Design Interview Questions and Answers](/blog/databases-for-system-design-interview-questions/) — Interview questions and answers on databases for system design — NoSQL vs relational, replication, quorums, hot partitions, dual stores, and…
- [Traffic Management Interview Questions and Answers](/blog/traffic-management-interview-questions/) — Interview questions and answers on traffic management — DNS balancing, L4 vs L7 load balancers, rate limiting, long-lived connections, and…

## Key Takeaways

- Every estimate starts with per-request cost and clearly stated assumptions; the reasoning matters more than the final number.
- Latency measures one request, throughput measures completed requests per second, and p99 exposes the slow tail that averages hide.
- Little's Law links arrival rate, response time, and concurrency, which makes it the core tool for sizing pools and workers.
- Peak load, replication, indexes, and cache misses multiply the naive total, so estimate each factor separately.

## Resources

- The System Design Primer — https://github.com/donnemartin/system-design-primer
- Designing Data-Intensive Applications, Martin Kleppmann — https://dataintensive.net/
- Google Site Reliability Engineering books — https://sre.google/books/
- System Design Interview, Alex Xu (Vol. 1 & 2) — https://www.bytebytego.com/
