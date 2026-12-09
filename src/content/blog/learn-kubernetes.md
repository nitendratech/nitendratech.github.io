---
title: "What is Kubernetes?"
description: "Kubernetes (k8s) explained — what the open-source container orchestration platform does, its declarative configuration model, why it is popular, and core concepts such as pods, nodes, services, and deployments."
pubDate: 2023-03-08
author: "nitendratech"
updatedDate: 2026-12-08
category: "Cloud & Architecture"
subcategory: "Kubernetes"
draft: false
tags: ["kubernetes", "devops", "cloud-computing"]
image: "/images/featured/learn-kubernetes.jpg"
imageAlt: "What is Kubernetes?"
---

Kubernetes is an open-source orchestration platform that automates the deployment, scaling, and management of [containerized](/blog/learn-containerization/) applications. It was originally developed by Google, drawing on Google's internal experience running containers at scale, and is now maintained by the Cloud Native Computing Foundation (CNCF). It is also known as `k8s`, the abbreviation formed from the first and last letters with eight letters between them. Kubernetes has become the standard platform for running containerized workloads, from small startups to large enterprises, and it sits underneath a growing share of data platforms as well: Spark jobs, Airflow workers, and streaming applications increasingly run as Kubernetes workloads.

Kubernetes provides an extensible set of APIs and a large ecosystem of tools and plugins. With it, a team deploys and manages containers across a cluster of machines and scales applications automatically with demand. That makes it suited to cloud-native applications designed for distribution, resiliency, and scalability, and it integrates directly into DevOps and CI/CD workflows as a consistent deployment target.

## The Declarative Configuration Model

Kubernetes follows a declarative configuration model. Instead of issuing step-by-step commands, you define the desired state of the application — how many replicas, which image, what resources, which ports — in YAML manifests, and Kubernetes continuously works to make the actual state match. Controllers watch the cluster, compare reality against the declaration, and act on any difference: a crashed pod is replaced, a deleted replica is recreated, a node failure triggers rescheduling elsewhere.

This reconciliation loop is the core idea, and most Kubernetes behavior follows from it. Rolling updates replace pods gradually while keeping the service available. Automated rollbacks return to the previous version when a deployment fails. Self-healing restarts failed containers without operator intervention. Horizontal scaling adds or removes replicas based on metrics such as CPU utilization. Defining state declaratively, and storing those definitions in version control, reduces configuration error and makes every change reviewable and reversible.

## Kubernetes Architecture

A Kubernetes cluster has two parts. The control plane makes decisions: the API server is the front door for every request, etcd stores the cluster's state and configuration, the scheduler assigns new pods to nodes based on resource requests and constraints, and the controller manager runs the reconciliation loops. Worker nodes do the work: each runs a kubelet, which starts and supervises pods, a container runtime that executes the containers, and networking components that route traffic between pods and services.

This split has a practical consequence. If the control plane is briefly unavailable, running applications keep serving traffic, but nothing new can be scheduled or changed. Managed services such as Amazon EKS, Google GKE, and Azure AKS operate the control plane for you, which is why most organizations consume Kubernetes as a managed service rather than installing it themselves.

## Why Kubernetes Is Popular

### Container Orchestration

Kubernetes automates the full container lifecycle: scheduling, deployment, scaling, health checking, and replacement of failed instances across a fleet of machines. Work that once required custom scripts and manual runbooks becomes declared configuration.

### Portability

The same manifests run on any cloud and on-premise, which makes Kubernetes attractive for hybrid and multi-cloud architectures. Deployment strategies such as rolling updates, blue-green, and canary releases are built on the same primitives, so teams standardize one release process everywhere.

### Scalability

Kubernetes is designed to run large, complex applications across many nodes. The Horizontal Pod Autoscaler adjusts replica counts with load, and the cluster autoscaler adds or removes nodes themselves, so capacity follows demand in both directions.

### Flexibility

Storage, networking, and security are pluggable. Persistent volumes abstract local, cloud, and network storage behind one API. Services provide discovery and load balancing, ingress routes external HTTP traffic, and network policies restrict which pods may talk to each other.

### Security

Role-based access control governs who can perform which actions on which resources, namespaces scope that access per team, and network policies limit pod-to-pod communication. Secrets keep credentials out of container images, though they still require encryption at rest and careful handling to remain protected.

### Community Support

A large, active community of developers and contributors maintains Kubernetes and the ecosystem around it, from ingress controllers to observability tooling. That ecosystem depth is itself a reason organizations adopt it: most platform problems already have a maintained solution.

## Important Concepts of Kubernetes

- **Nodes:** A node is a physical or virtual machine in the cluster that runs pods. The control plane coordinates scheduling containers onto nodes based on available resources.
- **Pods:** A pod is the smallest deployable unit in Kubernetes. It holds one or more containers that share a network namespace and storage volumes, and it is treated as ephemeral: pods are replaced, not repaired.
- **Namespaces:** A namespace is a logical partition within a cluster, used to organize resources and scope access controls so teams and environments share one cluster without colliding.
- **Services:** A service defines a stable network endpoint — a virtual IP and DNS name — in front of a set of pods selected by labels, so clients reach a workload without tracking individual pod addresses.
- **ReplicaSets:** A ReplicaSet ensures a specified number of pod replicas are running at all times, creating replacements when pods fail or are deleted. It superseded the older replication controller.
- **Deployments:** A deployment manages ReplicaSets and provides declarative updates, rolling out new versions gradually and rolling back when a release goes wrong.
- **ConfigMaps:** ConfigMaps decouple configuration data from application code, storing key-value pairs or files that pods consume as environment variables or mounted volumes.
- **Secrets:** Secrets hold sensitive information such as passwords, tokens, and keys, delivered to pods separately from the container image.
- **Labels:** Labels are key-value pairs attached to objects, used to organize resources and select subsets of them, for example all pods belonging to one application version.
- **Annotations:** Annotations attach non-identifying metadata, such as build numbers or ownership information, to objects without affecting selection.

## Kubernetes for Data Engineering Workloads

Data engineers meet Kubernetes in specific places. Apache Spark can run natively on Kubernetes, with the driver creating executor pods on demand. Apache Airflow's KubernetesExecutor launches each task as its own pod, isolating dependencies per task. Batch jobs use the Job and CronJob objects, which run pods to completion on a schedule. The operational concerns differ from stateless web services: shuffle data, spot-instance interruption, and storage throughput dominate, and resource requests must be set honestly or the scheduler packs nodes until jobs starve.

## When Kubernetes Is the Wrong Tool

Kubernetes earns its complexity when an organization runs many services, needs consistent deployment across environments, or must scale workloads elastically. For a single small application, a managed container service or a plain virtual machine is simpler and cheaper to operate. Adopting Kubernetes means operating, or paying a provider to operate, a distributed system; teams should take that cost on deliberately, not by default.

## Organizations Using Kubernetes

Many organizations run production workloads on Kubernetes, including Google, Shopify, Uber, Lyft, Spotify, GitHub, and AT&T. The cloud providers themselves build managed Kubernetes offerings — Amazon EKS, Google GKE, and Microsoft AKS — which is where most enterprise clusters run today.

## Related Reading

- [Important Kubernetes Interview Questions](/blog/kubernetes-interview-questions/) — Important Kubernetes interview questions and answers — what Kubernetes is, clusters, load balancing, pods, namespaces, ingress, kubectl,…
- [What do Egress and Ingress Mean?](/blog/egress-ingress-cloud/) — What egress and ingress network traffic mean in cloud and on-premise systems, with examples of each and the data-exfiltration threats…
- [What is the Data Ingestion Process? Key Concepts Needed for Data Strategy](/blog/data-ingestion/) — What data ingestion is and how it works — common sources and destinations, batch vs.
- [What is Data Engineering and Why It is Important? A Guide for a career in Data Engineering](/blog/data-engineering/) — What data engineering is, what data engineers do, why it matters, and the skills, tools, and platforms needed for a career in data engineering.
- [Understanding the World of Linux Operating Systems](/blog/linux-operating-system/) — An introduction to the Linux operating system — its key features including open source, multi-user support, multitasking, and security, its core…

## Key Takeaways

- Kubernetes is a declarative orchestration platform: you define desired state and controllers reconcile reality toward it.
- The control plane (API server, etcd, scheduler, controllers) decides; worker nodes execute pods.
- Pods, services, deployments, namespaces, ConfigMaps, and Secrets are the core objects every user needs.
- Portability, autoscaling, and a deep ecosystem drive adoption, including for Spark and Airflow workloads.
- Managed Kubernetes removes control plane operations, but the platform still carries real complexity that small workloads may not justify.

## Resources

- Kubernetes Documentation — https://kubernetes.io/docs/home/
- Kubernetes Concepts — https://kubernetes.io/docs/concepts/
- Kubernetes Architecture — https://kubernetes.io/docs/concepts/architecture/
- Cloud Native Computing Foundation — https://www.cncf.io/

---

*Originally published on nitendratech.com on 2023-03-08, updated 2024-08-03.*
