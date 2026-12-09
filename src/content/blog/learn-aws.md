---
title: "What is Amazon Web Services(AWS)?"
description: "An introduction to Amazon Web Services (AWS) — what it is, its key features, the solutions and services it offers, types of EC2 instances, and major companies using it."
pubDate: 2020-04-22
author: "nitendratech"
updatedDate: 2026-12-08
category: "Cloud & Architecture"
subcategory: "AWS"
draft: false
tags: ["aws", "cloud-computing", "system-design"]
image: "/images/featured/learn-aws.jpg"
imageAlt: "What is Amazon Web Services(AWS)?"
---

AWS, or Amazon Web Services, is a subsidiary of Amazon that provides various [cloud computing](/blog/cloud-computing/) options. It provides on-demand resources for hosting web services, storage, networking, databases, and other resources over the Internet, with a pay-as-you-go pricing system.

Pay-as-you-go changes the economics of infrastructure. A team provisions a cluster for a job, pays for the hours it runs, and releases it when the job finishes. No hardware purchase, no capacity planning meeting, no server that sits idle for eleven months to cover a December peak. The trade-off is that cost becomes a runtime property: a misconfigured job burns money as fast as it burns CPU, and the bill arrives at the end of the month.

## Features of AWS-based cloud Infrastructure

Amazon AWS is available in 245 countries and territories, with 39 launched Regions and 124 Availability Zones as of late 2026. AWS is used by customers across many industries of every size, ranging from startups to large enterprises.

A Region is a geographic area, such as US East (N. Virginia) or Europe (Frankfurt), that contains multiple Availability Zones. An Availability Zone is one or more discrete data centers with independent power, cooling, and networking. Every Region has at least three Availability Zones, and the zones connect over low-latency links. Deploying across zones inside a Region protects a workload from a single data center failure, and deploying across Regions protects it from a regional outage.

Below are some features provided by AWS.

- Security
- Availability
- Performance
- Global Footprint
- Scalability
- Flexibility

Security on AWS follows the shared responsibility model. AWS secures the cloud itself: the physical data centers, the hypervisor, and the network. The customer secures what runs in the cloud: IAM policies, security groups, encryption keys, and application code. A public S3 bucket is a customer misconfiguration, not an AWS failure.

## Solutions provided by Amazon

AWS has many products that are used in many verticals. Some important ones are listed below.

- Analytics (EMR, Kinesis, Redshift, [Glue](/blog/aws-glue-interview/), QuickSight)
- Application Integration
- AR & VR (Amazon Sumerian)
- Blockchain (Quantum Ledger Database)
- Containers (Amazon EKS, Elastic Container Service)
- Storage (S3, EBS, EFS, AWS Storage Gateway)
- Business Applications (Alexa, Chime)
- Gaming Technology (Amazon GameLift, Amazon Lumberyard)
- Network and Content Delivery (VPC, API Gateway, Elastic Load Balancing)
- Compute (EC2, EC2 Auto Scaling, AWS Lambda, VMware Cloud)

The analytics row is the one data engineers live in. S3 is the storage layer for the lakehouse, holding raw and curated data as objects. EMR runs Spark and Hadoop clusters on demand. Glue provides serverless ETL and a data catalog. Redshift serves the warehouse, Kinesis ingests streaming data, and QuickSight visualizes it. A modern pipeline rarely touches a single service: data lands in S3, Glue catalogs it, EMR or Glue transforms it, and Redshift or Athena queries it.

## Types of AWS EC2 Instances

AWS provides various types of EC2 instances.

- General-purpose
- Storage Optimized
- Accelerated Computing
- Computer Optimized
- Memory-Optimized

Instance families map to workload shapes. General-purpose instances balance CPU, memory, and networking, and they suit web servers and small databases. Compute-optimized instances pack more vCPUs per dollar for CPU-bound work such as Spark transformations. Memory-optimized instances hold large in-memory datasets, which suits caching and in-memory analytics. Storage-optimized instances attach fast local NVMe disks for workloads that read and write constantly. Accelerated computing instances add GPUs for machine learning training and inference.

Pick the family by the bottleneck. A Spark job that shuffles heavily needs network and CPU, so compute-optimized instances win. A Spark job that caches large DataFrames needs memory-optimized instances, because spilling cached data to disk kills performance. Choosing by habit instead of by bottleneck wastes money in both directions.

## Companies using AWS

There are main companies that use Amazon Web Services (AWS) for their computing, storage, and memory needs. Some of the biggest companies that use AWS are given below.

- Netflix
- LinkedIn
- ESPN
- Adobe
- Samsung
- BMW
- Airbnb
- NASA
- Spotify
- Unilever
- Siemens
- Pfizer
- General Electric

The list spans streaming, automotive, healthcare, and government. The common thread is variable demand: Netflix scales encoding for a premiere, NASA scales compute for a mission, and a pharmaceutical company scales a genomics pipeline for a study.

## Cost: The Failure Mode to Plan For

The most common AWS failure in data engineering is not an outage. It is an unexpected bill. A Spark job with a shuffle bug scans the same S3 prefix a hundred times, a Glue crawler runs hourly against a bucket with millions of objects, or a NAT gateway carries cross-AZ traffic that nobody measured. Each one is cheap per unit and expensive in aggregate.

Three controls prevent the surprise. First, tag every resource by team, project, and environment, so Cost Explorer attributes spend to the owner. Second, set billing alerts and budgets with a threshold well below the pain point, because an alert at the budget limit arrives after the money is spent. Third, measure the unit economics of the pipeline: cost per gigabyte processed, cost per job run, and cost per table refreshed. A pipeline whose cost per run doubles when the data doubles is healthy. A pipeline whose cost per run quadruples has a shuffle, a scan, or a retry bug hiding in it.

## Related Reading

- [Important Amazon Web Services(AWS) Interview Questions](/blog/aws-interview-questions/) — Common AWS interview questions and answers covering AWS features and solutions, EC2 instance types, core components such as S3, EC2, IAM and VPC,…
- [Essential AWS EMR Interview questions](/blog/amazon-emr/) — Amazon EMR explained — deployment options on EC2, EKS, and Serverless, node types, storage with S3 and HDFS, scaling, security, monitoring,…
- [What is a Data Platform?](/blog/data-platform/) — What a data platform is and why organizations need one — its importance, the layers from ingestion to applications, and popular platforms…
- [Restful (REST) Web Services](/blog/restful-web-services/) — What REST (Representational State Transfer) is, how RESTful web services work, the constraints of REST architecture — stateless, client-server,…

## Key Takeaways

- AWS provides on-demand compute, storage, networking, and databases with pay-as-you-go pricing, so capacity follows demand instead of being provisioned for the peak.
- A Region contains at least three Availability Zones. Deploy across zones for data center resilience and across Regions for regional resilience.
- Security follows the shared responsibility model: AWS secures the cloud, and the customer secures what runs in it, including IAM policies and encryption.
- The analytics services compose into a lakehouse: S3 stores, Glue catalogs, EMR or Glue transforms, and Redshift or Athena queries.
- Pick EC2 instance families by the workload bottleneck: compute-optimized for CPU-bound transforms, memory-optimized for cached data, storage-optimized for heavy I/O.
- Cost is a runtime property on AWS. Tag resources, set billing alerts early, and measure cost per gigabyte processed to catch runaway jobs before the bill arrives.

## Resources

- AWS Global Infrastructure — https://aws.amazon.com/about-aws/global-infrastructure/
- AWS Documentation — https://docs.aws.amazon.com/
- Amazon S3 Documentation — https://docs.aws.amazon.com/s3/
- Amazon EMR Documentation — https://docs.aws.amazon.com/emr/
- AWS Well-Architected Framework — https://aws.amazon.com/architecture/well-architected/
- AWS Pricing Calculator — https://calculator.aws.amazon.com/

---

*Originally published on nitendratech.com on 2020-04-22, updated 2024-08-04.*
