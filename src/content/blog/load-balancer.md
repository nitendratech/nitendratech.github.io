---
title: "What is a Load Balancer? How does load balancing work?"
description: "What a load balancer is, Layer 4 vs Layer 7 balancing, health checks, common algorithms including consistent hashing, sticky sessions, TLS termination, and why redundant load balancers are needed."
pubDate: 2022-02-15
author: "nitendratech"
updatedDate: 2026-12-08
category: "Cloud & Architecture"
subcategory: "System Design"
draft: false
tags: ["system-design", "distributed-systems", "cloud-computing"]
image: "/images/featured/load-balancer.jpg"
imageAlt: "What is a Load Balancer? How does load balancing work?"
---

A load balancer, or LB, is one of the critical components of a distributed system. It spreads incoming requests across several servers so that no single server carries the full traffic load. The result is better availability and responsiveness for internet-based applications, whether the application is a website, an API, or a database tier.

A load balancer tracks the servers in its pool and sends each request to a healthy one. If a server stops responding, the load balancer removes it from rotation and directs traffic to the remaining servers. This behavior prevents a single server failure from becoming an application outage, and it lets operators add or remove capacity without changing the address clients connect to.

## Applications That Rely on Load Balancers

Almost every large internet service places load balancers in front of its server tiers.

- **Internet-based services** such as Gmail, Google Search, and Microsoft Bing
- **Video streaming platforms** such as YouTube, Hulu, and Netflix
- **Audio streaming applications** such as Apple Music, Pandora, and Spotify
- **International websites** such as cnn.com, bbc.com, and espn.com
- **E-commerce websites** such as Amazon.com, Walmart.com, and Etsy.com
- **Databases**, both relational and non-relational, where a load balancer or proxy spreads connections across replicas

## Where a Load Balancer Sits

The location of the load balancer depends on the complexity of the application. A mission-critical system usually has load balancing at several tiers.

- Between the user and the web server, as the public entry point
- Between the web server and the internal application layer
- Between the internal application layer and the database

Each tier scales independently because the load balancer hides how many servers sit behind it. The web tier can grow during a traffic spike while the database tier stays fixed, and neither change affects client configuration.

## Layer 4 vs Layer 7 Load Balancing

Load balancers operate at different layers of the network stack, and the layer decides what routing intelligence is available.

### Layer 4 (Transport Layer)

A Layer 4 load balancer routes based on IP address and TCP or UDP port. It forwards connections without inspecting the application payload, which makes it fast and protocol-agnostic. It cannot route based on a URL path, a header, or a cookie, because it never reads them. Layer 4 suits databases, message brokers, and any traffic where raw throughput matters more than content-based decisions.

### Layer 7 (Application Layer)

A Layer 7 load balancer understands HTTP and HTTPS. It routes based on URL path, host name, headers, and cookies, so `/api` traffic can go to one service and `/images` traffic to another behind a single domain. It can also rewrite paths, add headers, and enforce rate limits. The cost is more processing per request and a deeper coupling to the application protocol.

| Aspect | Layer 4 | Layer 7 |
| --- | --- | --- |
| Routing basis | IP address and port | URL, host, headers, cookies |
| Payload inspection | None | Full HTTP awareness |
| Speed | Higher, simpler forwarding | Lower, more processing |
| Typical use | Databases, TCP services | Web applications, APIs |

Many architectures use both: a Layer 4 balancer at the edge for raw capacity, and Layer 7 routing inside for service-level decisions.

## Health Checks

A load balancer must know whether a server is healthy before sending it requests. It probes each backend at a regular interval and removes servers that fail the probe from the healthy pool. Requests resume only after the server passes the probe again.

Health checks come in two forms. A passive check infers health from real traffic, such as connection failures or error responses. An active check sends synthetic requests, for example an HTTP request to a `/health` endpoint, and expects a success status within a timeout. Active checks catch a server that accepts connections but cannot do useful work, such as a process whose database connection pool is exhausted.

Health check design needs care. A shallow check that only verifies the process is running keeps broken servers in rotation. A deep check that verifies every downstream dependency can remove the entire pool when one shared dependency fails, turning a partial outage into a total one. A sound check verifies the server itself and reports dependency status separately.

## Load Balancing Algorithms

Once the load balancer knows which servers are healthy, an algorithm decides which one receives each request.

- **Round Robin:** Requests go to the next server in the list, wrapping to the beginning after the last server. This works well when servers are similar and requests cost roughly the same.
- **Weighted Round Robin:** Each server carries a weight based on its capacity, such as memory or processing power. A server with a higher weight receives proportionally more connections, which suits mixed instance sizes.
- **Least Connections:** The request goes to the server with the fewest active connections. This suits persistent connections that distribute unevenly, such as long-lived WebSocket or database sessions.
- **Least Response Time:** The request goes to the server with the fewest active connections and the lowest average response time, which accounts for servers that slow down under load.
- **Least Bandwidth:** The request goes to the server currently using the least bandwidth, measured in megabits per second. This suits content delivery where response sizes vary widely.
- **IP Hash:** The load balancer hashes the client's IP address and maps the hash to a server, so a given client consistently reaches the same backend.
- **Consistent Hashing:** Servers and keys map onto a hash ring, and each key goes to the next server on the ring. Adding or removing a server remaps only a small fraction of keys, which makes consistent hashing the standard choice for caches and sharded data tiers.
- **Least Requests:** Similar to least connections, this counts in-flight requests rather than connections and suits HTTP workloads where one connection carries many requests. Some implementations sample two random servers and pick the less loaded one, which approximates the optimum with far less coordination.

No algorithm is universally best. Round robin is predictable and simple, least connections adapts to uneven work, and consistent hashing preserves locality. The right choice follows the connection pattern and whether the tier holds state.

## Sticky Sessions

Some applications store session state on the server that created it, so later requests from the same user must return to that server. Load balancers support this with sticky sessions, usually through a cookie the load balancer sets or a hash of the client address.

Stickiness solves the immediate problem and creates two others. Load becomes uneven, because a heavy user stays pinned to one server, and a server failure loses every session pinned to it. The durable fix stores session state in a shared store such as Redis or a database, which makes every server interchangeable and lets the load balancer distribute freely. Teams should treat sticky sessions as a transitional measure, not an architecture.

## TLS Termination

In TLS termination, the load balancer decrypts HTTPS traffic and forwards plain HTTP to the backends, or re-encrypts it with an internal certificate. Termination centralizes certificate management in one place, removes cryptographic work from application servers, and gives a Layer 7 balancer the visibility it needs for content-based routing.

The trade-off is that traffic between the balancer and the backend may travel unencrypted inside the network. Regulated environments usually re-encrypt that hop or use mutual TLS. Engineers should decide this explicitly rather than discovering during an audit that internal traffic is plaintext.

## Advantages of Load Balancing

- **Faster, uninterrupted service:** Users reach a responsive server instead of waiting behind a queue on an overloaded one.
- **Higher availability:** When a server fails, traffic reroutes to healthy servers, so customers do not experience downtime from a single failure.
- **Easier scaling and maintenance:** Operators add capacity during peaks and drain servers for deployment or patching without taking the application offline.
- **Less operational stress:** Distributed load reduces the failure rate of individual resources and gives system administrators a controlled point for [traffic management](/blog/traffic-management-dns-load-balancers-rate-limiters/).

## Redundant Load Balancers

A load balancer prevents server failures from becoming outages, but the load balancer itself can fail. A single balancer is therefore a single point of failure for the whole application. High-demand systems run redundant load balancers, typically as an active-passive pair or an active-active set behind a shared virtual IP address or DNS name.

In an active-passive setup, the standby monitors the active balancer through a heartbeat and takes over the virtual address when the active node fails. In an active-active setup, both balancers serve traffic and either can absorb the full load. Either way, redundancy only works if the failover is tested; an untested standby is a hope, not a control.

## Common Pitfalls

- **Health checks that lie:** Probes that pass while the application cannot serve real requests keep broken servers in rotation.
- **Uneven load from long connections:** Round robin ignores connection duration, so a few long-lived connections can overload one server.
- **Sticky sessions hiding state problems:** Pinning users to servers delays the shared-state fix and makes failures user-visible.
- **Forgetting connection limits:** The balancer itself has connection and port limits that surface only during peak traffic or a failover event.
- **Single balancer, redundant servers:** Protecting every tier except the entry point leaves the most exposed component unprotected.

## Related Reading

- [Traffic Management Interview Questions and Answers](/blog/traffic-management-interview-questions/) — Interview questions and answers on traffic management — DNS balancing, L4 vs L7 load balancers, rate limiting, long-lived connections, and…
- [Most asked System Design Interview Questions](/blog/system-design-interview-questions/) — System design interview questions and answers on distributed systems, covering CDN, TTL, load balancing, caching, replication, the CAP theorem,…
- [Important Kubernetes Interview Questions](/blog/kubernetes-interview-questions/) — Important Kubernetes interview questions and answers — what Kubernetes is, clusters, load balancing, pods, namespaces, ingress, kubectl,…
- [What is a Data Platform?](/blog/data-platform/) — What a data platform is and why organizations need one — its importance, the layers from ingestion to applications, and popular platforms…
- [Enterprise Data Warehouse Layers](/blog/enterprise-data-warehouse-layers/) — The layers of an Enterprise Data Warehouse (EDW) explained — the Integration Layer in near 3NF, the Semantic Layer of views for BI access, and the…

## Key Takeaways

- A load balancer spreads requests across healthy servers, which improves availability, responsiveness, and the ability to scale or maintain tiers independently.
- Layer 4 balancers route by address and port for speed, while Layer 7 balancers route by HTTP content for flexibility.
- Health checks decide pool membership, and their depth must balance catching broken servers against emptying the pool during a shared dependency failure.
- Algorithm choice follows the workload: round robin for uniform requests, least connections for persistent sessions, and consistent hashing when key locality matters.
- Sticky sessions and TLS termination are useful tools with real trade-offs, and the load balancer tier itself needs redundancy.

## Resources

- AWS Elastic Load Balancing Documentation — https://docs.aws.amazon.com/elasticloadbalancing/
- NGINX Load Balancing Guide — https://docs.nginx.com/nginx/admin-guide/load-balancer/http-load-balancer/
- HAProxy Documentation — https://docs.haproxy.org/
- Cloudflare, What Is Load Balancing — https://www.cloudflare.com/learning/performance/what-is-load-balancing/

---

*Originally published on nitendratech.com on 2022-02-15, updated 2024-02-18.*
