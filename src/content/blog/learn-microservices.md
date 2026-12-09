---
title: "Introduction to MicroServices"
description: "An introduction to microservices architecture — building applications as small, independently deployable services instead of a single monolith, and the challenge of maintaining data consistency across them."
pubDate: 2017-05-22
author: "nitendratech"
updatedDate: 2026-12-08
category: "Cloud & Architecture"
subcategory: "Microservices"
draft: false
tags: ["software-engineering", "web-development", "cloud-computing"]
image: "/images/featured/learn-microservices.jpg"
imageAlt: "Introduction to MicroServices"
---
Microservices architecture builds an application as a suite of small, independently deployable services. Each service runs in its own process, owns a narrow business capability, and communicates with the others through lightweight mechanisms such as HTTP APIs or asynchronous messaging. The style became popular because it solves real scaling and delivery problems, but it also trades one set of problems for another. This post explains what microservices are, how they differ from a monolith, where the hard parts actually sit, and when the architecture is the wrong choice.

## What a Microservice Actually Is

A microservice is a service that can be developed, deployed, and scaled independently of the rest of the system. Three properties define it in practice. First, it is organized around a business capability, such as billing, inventory, or identity, rather than a technical layer. Second, it owns its data: the service is the only component allowed to write to its database, and other services reach that data through its API. Third, it is independently deployable, which means a team can ship a change to one service without rebuilding or retesting the whole application.

Size is the least important property. A service is not better because it is smaller. The goal is a boundary that lets a team change one part of the system without coordinating with every other team. Services communicate over the network, typically with [REST (Representational State Transfer)](/blog/restful-web-services/) APIs exchanging JSON, with binary formats such as Protocol Buffers over gRPC where latency and payload size matter, or with events published to a message broker when the interaction does not need an immediate answer.

This architecture suits products that must support many clients at once, spanning web, mobile, [Internet of Things (IoT)](/blog/internet-of-things/) devices, and wearables, because each client can consume the same services through an API gateway that handles authentication, rate limiting, and request routing.

## Monolith Versus Microservices

A monolith is a single deployable unit. The server-side application handles HTTP requests, executes business logic, and reads and writes the database, all in one process. That simplicity is a genuine advantage early on: one codebase, one deployment, in-process calls, and database transactions that span the whole operation.

The costs appear as the system and the team grow. A small change in one module requires building, testing, and deploying the entire application. Scaling one hot function means scaling everything, including the parts that are idle. A defect in one module can take down the whole process. Long-lived monoliths also accumulate coupling, so changes that should be local become risky.

Microservices invert these trade-offs:

| Concern | Monolith | Microservices |
| --- | --- | --- |
| Deployment | One unit, all or nothing | Each service ships on its own schedule |
| Scaling | Scale the whole application | Scale only the services under load |
| Failure impact | One defect can stop the process | Failures are contained if boundaries are respected |
| Data consistency | Single database, ACID transactions | Distributed data, eventual consistency |
| Operational cost | One system to run and monitor | Many systems, plus discovery, tracing, and networking |
| Team structure | Coordination inside one codebase | Autonomous teams aligned to services |

![Microservice Architecture](/images/monolithic-vs-microservices-architecture.png)

Figure: [Monolithic Vs MicroServices Architecture](https://howtodoinjava.com/microservices/microservices-definition-principles-benefits)

## Drawing Service Boundaries

The hardest design decision is where one service ends and the next begins. Boundaries drawn around technical layers, such as a separate service for the database or the user interface, recreate the monolith's coupling across a network, which is strictly worse. Boundaries should follow business capabilities and the data those capabilities own.

A practical test is change. If two parts of the system always change together, deploy together, and scale together, they belong in the same service. If a capability has its own rate of change, its own scaling profile, or its own compliance requirements, it is a candidate for separation. The Single Responsibility Principle (SRP) applies at the service level: each service should have one reason to change, owned by one team.

Start coarse. A small number of well-separated services can be split later when the seams are proven. Splitting too early, before the domain is understood, produces a distributed monolith: many services that must still be deployed together, now with network latency and partial failures added.

## Data Consistency Across Services

Data is where microservices stop being a packaging decision and become a distributed systems problem. When each service owns its database, no transaction can span two services. A checkout flow that reserves inventory, charges a card, and creates an order touches three services, and any step can fail after the previous one succeeded.

Two patterns handle this in production systems. The **saga pattern** breaks a distributed transaction into a sequence of local transactions, each with a compensating action that undoes it. If the payment step fails, the saga runs the compensation that releases the inventory reservation. Sagas come in two forms: choreography, where services react to each other's events, and orchestration, where a coordinator directs the steps. Orchestration is easier to reason about and debug; choreography has fewer moving parts but the flow is harder to see.

The **transactional outbox pattern** solves the related problem of writing to a database and publishing an event atomically. The service writes the business change and an event record to an outbox table in the same local transaction. A separate relay process reads the outbox and publishes the events to the broker. This guarantees that an event is published if and only if the data change committed, without distributed transactions.

Both patterns accept eventual consistency. Reads may briefly see stale state, so APIs and user interfaces must be designed for it: idempotent operations, version checks, and clear handling of duplicate event delivery are requirements, not refinements.

## Communication and Failure Handling

Synchronous calls between services create chains, and chains multiply failure probability and latency. If a request passes through five services that are each available 99.9 percent of the time, the chain is available roughly 99.5 percent of the time. Prefer asynchronous events for anything that does not need an immediate response, and keep synchronous chains short.

Every remote call needs a timeout, bounded retries with backoff, and a circuit breaker so a failing dependency degrades one feature instead of exhausting thread pools across the system. Observability is equally non-negotiable: structured logs with a correlation ID, distributed tracing across service hops, and per-service health and latency metrics. Without tracing, debugging a production incident across twenty services is guesswork.

Platform capabilities such as service discovery, configuration management, secrets handling, and container orchestration are usually provided by Kubernetes and a service mesh or API gateway. Budget for this platform work explicitly. It is a permanent cost of the architecture, not a one-time setup.

## When Not to Use Microservices

Microservices are the wrong default for most new products. A small team building a product whose domain is still being discovered will move faster with a well-structured monolith, sometimes called a modular monolith, where module boundaries are enforced in code but deployment stays simple. The boundaries can be extracted into services later, when scale or team size demands it and the seams are known.

Avoid microservices when the team cannot yet operate distributed systems: no automated deployment pipeline, no centralized logging and tracing, and no on-call practice. Avoid them when the workload is a single cohesive transaction with strong consistency requirements, such as a core ledger, where splitting the data creates risk without benefit. The architecture pays off when independent scaling, independent deployment, and team autonomy are the binding constraints. Until then, it is overhead.

## Related Reading

- [Understanding difference between Stateless and Stateful Systems](/blog/stateless-stateful-systems/) — Stateless and stateful systems compared — how each processes requests and manages session data, their characteristics, advantages, and use cases…
- [What is Amazon Web Services(AWS)?](/blog/learn-aws/) — An introduction to Amazon Web Services (AWS) — what it is, its key features, the solutions and services it offers, types of EC2 instances, and…
- [Important Amazon Web Services(AWS) Interview Questions](/blog/aws-interview-questions/) — Common AWS interview questions and answers covering AWS features and solutions, EC2 instance types, core components such as S3, EC2, IAM and VPC,…
- [Databases for System Design: SQL vs NoSQL, Replication, Partitioning](/blog/databases-for-system-design/) — How to choose a database by access pattern, how replication and partitioning actually work, and the consistency trade-offs interviewers probe —…

## Key Takeaways

- A microservice is defined by independent deployment, a business-capability boundary, and ownership of its data, not by small size.
- Microservices trade the monolith's simplicity for independent scaling and delivery, at the cost of distributed data and higher operational overhead.
- Draw boundaries around business capabilities, start coarse, and split only when change patterns prove the seam.
- Cross-service consistency requires patterns such as sagas and the transactional outbox, with eventual consistency designed into the APIs.
- Keep synchronous call chains short, and treat timeouts, circuit breakers, and distributed tracing as requirements.
- A modular monolith is the right starting point for most teams; extract services when scale and team structure demand it.

## Resources

- Microservices Architecture — https://microservices.io/
- Martin Fowler, Microservices — https://martinfowler.com/articles/microservices.html
- AWS Architecture Center, Microservices — https://aws.amazon.com/microservices/
- Microsoft Azure Architecture Center, Microservices architecture style — https://learn.microsoft.com/en-us/azure/architecture/guide/architecture-styles/microservices

---

*Originally published on nitendratech.com on 2017-05-22, updated 2022-06-06.*
