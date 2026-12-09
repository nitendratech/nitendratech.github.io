---
title: "What do Egress and Ingress Mean?"
description: "What egress and ingress network traffic mean in cloud and on-premise systems, with examples of each and the data-exfiltration threats organizations need to watch for."
pubDate: 2022-04-27
author: "nitendratech"
updatedDate: 2026-12-08
category: "Cloud & Architecture"
subcategory: "Cloud Networking"
draft: false
tags: ["cloud-computing", "system-design", "data-engineering"]
image: "/images/featured/egress-ingress-cloud.jpg"
imageAlt: "What do Egress and Ingress Mean?"
---

Every byte that moves through a network travels in one of two directions relative to a boundary you care about: into your network, or out of it. Ingress is traffic coming in. Egress is traffic going out. The distinction sounds trivial, and in an on-premise data center it mostly was. In the cloud it decides two things data engineers feel directly: how much data movement costs, and where the security exposure sits. Providers charge for egress and give ingress away free, and attackers exfiltrate data over egress paths.

## What Egress and Ingress Mean

Egress traffic originates inside a private network and leaves that network for an external destination, such as the public internet or another cloud. The connection is initiated from inside, and the data flows outward. Common examples include:

- Sending email to an external recipient.
- Uploading documents or images to a cloud storage bucket in another account or provider.
- Moving files to external storage or a partner's SFTP server.
- An application calling a third-party API over HTTP or HTTPS.

Ingress traffic travels in the opposite direction: it is generated outside the network and arrives at a system inside it. Examples include:

- A user downloading a file from your public website or object storage.
- Receiving email from an external sender.
- A client application sending requests to your API endpoint.
- A partner pushing data files into your landing bucket.

One subtlety matters for everything that follows. A single request-response exchange contains both directions. When a user downloads a report from your dashboard, the request is a small amount of ingress and the report itself is a large amount of egress. Cloud bills treat those two legs separately, which is why a workload that looks inbound from a product perspective can still generate a large egress bill.

## Why Cloud Providers Charge for Egress, Not Ingress

All three major clouds follow the same pricing shape: data transfer into the cloud is free, and data transfer out to the internet is metered per gigabyte. On AWS, the first 100 GB of internet egress each month is free, aggregated across services and regions; after that the rate starts at $0.09 per GB for the first 10 TB in a US region, tiering down to $0.05 per GB above 150 TB. Google Cloud prices Premium Tier internet egress at $0.12 per GiB for the first tier to North America, with a cheaper Standard Tier that hands traffic to the public internet near its source. Ingress is free on all of them, although the resource processing the inbound data, such as a load balancer, may carry its own charge.

The asymmetry is deliberate. Free ingress removes friction from moving workloads into a cloud, and metered egress makes moving data back out, or splitting it across providers, expensive at scale. Moving 10 TB out of AWS to the internet costs roughly $900 at list price. For a data platform, this turns data placement into an architectural decision: compute should run next to the data it reads, because every copy shipped across the boundary is billed by the gigabyte for as long as the pipeline runs.

## The Hidden Egress Meters

Internet egress is only the most visible meter. Data crossing smaller boundaries is also charged, and these charges surprise teams more often because the traffic never leaves the provider.

| Path | Typical AWS rate |
| --- | --- |
| Into the cloud from the internet | Free |
| Out to the internet | $0.09 per GB after 100 GB free |
| Between Availability Zones in one region | $0.01 per GB in each direction |
| Between regions | About $0.01 to $0.02 per GB |
| Through a NAT gateway | $0.045 per GB processed, plus transfer |

The NAT gateway deserves special attention because it stacks meters. A private subnet has no direct internet route, so outbound connections go through a NAT gateway, which charges an hourly fee plus $0.045 for every gigabyte processed in either direction, with the standard data transfer charge on top. The standard fix is to keep AWS-service traffic off the NAT gateway entirely: gateway VPC endpoints for S3 and DynamoDB carry no hourly or per-gigabyte charge, and interface endpoints for other services cost about $0.01 per GB processed. A pipeline that reads terabytes from S3 through a NAT gateway is paying for a routing mistake.

## Ingress and Egress in Kubernetes and VPC Terms

The same two words name concrete controls in container platforms. In [Kubernetes](/blog/kubernetes-interview-questions/), an Ingress resource manages external HTTP and HTTPS access to services inside the cluster, routing by hostname and path through an Ingress controller. The Ingress API is stable but frozen, and the Kubernetes project now recommends the Gateway API for new work. Egress has no equivalent single resource; outbound traffic is controlled with NetworkPolicy rules, which select pods and declare which ingress connections they accept and which egress connections they may open. By default pods are non-isolated and can talk freely in both directions, so egress restriction only exists where a policy explicitly creates it.

In an AWS VPC, the boundary devices map to the same directions. An internet gateway allows traffic both ways for resources with public addresses. A NAT gateway allows egress only: private resources can initiate outbound connections, but nothing outside can initiate a connection in. Security groups filter each direction separately, so opening ingress for an application does nothing for the egress path its database calls depend on.

## Data-Transfer Cost Traps in Data Architecture

Four patterns account for most surprise egress bills on data platforms. The first is chatty cross-AZ traffic: workers in one Availability Zone reading from storage or a database in another pay $0.01 per GB in each direction, and at petabyte scale that rivals compute. The second is pulling data out for consumption, such as an external BI tool reading warehouse extracts over the internet instead of querying in place. The third is multi-cloud or hybrid replication, where every replicated gigabyte is egress from the source cloud, forever. The fourth is the NAT gateway pattern above, where private-subnet traffic to S3 pays processing fees a VPC endpoint would eliminate.

The design response is consistent: colocate compute with data, replicate deliberately, and treat every boundary crossing in an architecture diagram as a priced edge. An architecture review that does not ask where the gigabytes flow will find out from the invoice.

## Security: Egress Is the Exfiltration Path

Ingress gets the attention in security reviews because it is where attacks arrive, but data leaves over egress. Sensitive and proprietary information is exactly what malicious actors target, and phishing, malware, and backdoor trojans all end in the same step: an outbound connection carrying stolen data to an attacker-controlled destination, often disguised as ordinary HTTPS or cloud storage uploads.

The practical controls are egress-side. Restrict outbound connections to an allowlist of known destinations, so a compromised workload cannot connect to an arbitrary server. Encrypt data in transit whenever it leaves the organization. Monitor outbound volume per workload and alert on anomalies, because exfiltration at any useful scale is a visible spike in egress. SQL injection and similar ingress attacks matter because they are how the attacker gets in, but the damage is done on the way out.

## Related Reading

- [Traffic Management: DNS, Load Balancers, and Rate Limiters](/blog/traffic-management-dns-load-balancers-rate-limiters/) — How requests reach your system and stay under control: DNS resolution and routing, load balancer tiers and algorithms, and rate limiter design…
- [What is Kubernetes?](/blog/learn-kubernetes/) — Kubernetes (k8s) explained — what the open-source container orchestration platform does, its declarative configuration model, why it is popular,…
- [What are HDFS Data Blocks?](/blog/hdfs-data-blocks/) — What HDFS data blocks are, how block size and replication work in Hadoop, the benefits of block transfer, and how HDFS differs from Network…
- [Most asked System Design Interview Questions](/blog/system-design-interview-questions/) — System design interview questions and answers on distributed systems, covering CDN, TTL, load balancing, caching, replication, the CAP theorem,…
- [What is Cloud Computing? Explained in Detail](/blog/cloud-computing/) — What cloud computing is, its deployment types (public, private, hybrid), service models (PaaS, IaaS, SaaS), benefits, major platforms, and the top…

## Key Takeaways

- Ingress is traffic into your network and egress is traffic out of it, and a single request-response exchange contains both.
- Cloud providers make ingress free and meter egress per gigabyte, so data placement is an architectural cost decision.
- Cross-AZ, cross-region, and NAT gateway traffic carry their own per-gigabyte meters that stack on top of internet egress.
- In Kubernetes, Ingress routes HTTP traffic in, while NetworkPolicy rules govern both directions; pods allow all egress until a policy restricts it.
- Egress is the data-exfiltration path, so allowlists, encryption in transit, and outbound volume monitoring belong on the way out.

## Resources

- Amazon VPC Pricing — https://aws.amazon.com/vpc/pricing/
- Google Cloud VPC Network Pricing — https://cloud.google.com/vpc/network-pricing
- Kubernetes Ingress — https://kubernetes.io/docs/concepts/services-networking/ingress/
- Kubernetes NetworkPolicy API Reference — https://kubernetes.io/docs/reference/kubernetes-api/networking/network-policy-v1/

---

*Originally published on nitendratech.com on 2022-04-27, updated 2022-06-06.*
