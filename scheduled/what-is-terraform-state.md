---
title: "What is Terraform State?"
description: "Terraform state records which real resources Terraform manages. Here is what state contains, where it should live, and how locking and drift affect it."
pubDate: 2029-02-28
author: "nitendratech"
category: "Cloud & Architecture"
subcategory: "Infrastructure as Code"
draft: false
tags: ["cloud-computing", "devops", "data-engineering"]
image: "/images/featured/what-is-terraform-state.jpg"
imageAlt: "What is Terraform State?"
---

Terraform state is the record Terraform keeps of the infrastructure it manages. It maps each resource declared in your configuration to a real object in a cloud or service account, stores the identifiers and attributes of that object as last known by Terraform, and records metadata such as dependencies between resources. State is the mechanism that lets Terraform work out, on each run, what already exists, what has changed, and what it needs to create, update, or delete to match the configuration.

## Why Terraform Needs State

A configuration describes desired resources, but it does not tell Terraform which real objects those declarations correspond to. A block defining a storage bucket or database could refer to an object created in a previous run, or to nothing at all. State provides that binding. Without it, Terraform would have no reliable way to know whether to create a resource or update an existing one.

State also helps in three other ways. It stores dependency metadata, so resources can be created and destroyed in a workable order. It can improve performance for large infrastructure, because Terraform does not need to query every provider for every resource on every run. And it provides a shared record for a team working on the same infrastructure, provided it is stored where the whole team can reach it.

Understanding state matters for data platform work because the resources involved, object storage, networks, clusters, warehouses, and access controls, are long-lived and shared. Losing or corrupting state, or allowing two people to change it at once, can make later runs plan the wrong changes, even when the configuration is correct.

## What State Contains

By default, Terraform stores state in a local file named `terraform.tfstate`, with a backup in `terraform.tfstate.backup`. The file uses JavaScript Object Notation format. It contains the state format version, a serial number that increases when state changes, a lineage identifier, and an entry for each managed resource. Each entry records the resource address, the provider that manages it, the real identifier returned by the provider, and its attributes.

Terraform refreshes state before planning by asking providers how the recorded objects look now. It then compares the configuration, the refreshed state, and the proposed actions, and produces a plan.

Two cautions follow. First, state can contain sensitive values. Passwords or keys that a resource needs or returns may be stored in plain text, even if marked sensitive for display, so state must be protected like a secret. Second, do not edit the file by hand. The documentation directs users to the `terraform state` subcommands for listing, showing, moving, or removing items, because manual edits can break the mapping between configuration and real resources.

## Where State Should Live: Backends

The place state is stored is configured by a backend. The local backend, which writes to a file on your own machine, is suitable for learning and for a single person experimenting in isolation. It is a poor choice for shared infrastructure because the file can be lost, it is not available to teammates, and it offers limited protection against conflicting runs.

Remote backends store state in a shared service, such as a cloud provider's object storage service, or in HCP Terraform, the hosted platform from HashiCorp. A remote backend makes state available to the team and to pipelines, and it is the normal starting point for any environment others depend on. Changing backends can migrate existing state to the new location.

State should not be committed to version control. Version control is the right place for configuration, which is code you review deliberately. State is generated data that changes on every apply, may contain secrets, and needs locking and controlled access rather than ordinary file sharing.

## Locking, Drift, and Common Problems

If two runs write state at the same time, the file can become inconsistent. Many backends therefore support state locking: while one run holds the lock, another waits or fails with a clear message instead of overwriting the first run's work. Locking only works when the backend supports it and it is enabled, which is another reason backend choice matters.

Drift is the difference between what state and configuration expect and what actually exists. It happens when someone changes a resource directly in a console, when another tool modifies the same resource, or when a resource is deleted outside Terraform. Refresh detects much of this on the next plan, and the plan proposes correcting it. Teams either update the configuration to accept the new reality or apply to restore the declared state. They should not ignore repeated drift, because it usually signals that ownership of a resource is unclear.

Other problems are easier to prevent than to repair. Importing brings an existing resource under Terraform management by adding it to state and writing matching configuration. Removing an item from state stops Terraform managing it without deleting the real object, which is useful when responsibility moves elsewhere. Keeping backups, restricting who can read and write state, and encrypting state at rest where the backend supports it all reduce the impact when something goes wrong.

## A Practical Way to Think About It

Configuration is the intention, the real cloud account is the reality, and state is Terraform's record linking the two. A plan explains the gap between intention and its record of reality. If any of those three is misunderstood, especially state, the plan will surprise you. Treating state as shared, sensitive data, stored remotely with locking, is the core habit here.

## A simple example

Suppose we create a storage bucket with Terraform. The configuration says the bucket should exist. The state file records the real bucket name and its settings after creation. On the next run, Terraform compares three things: the configuration, the state, and the real bucket in the cloud.

If a teammate changes the bucket setting by hand in the console, the next plan shows drift. Terraform wants to change it back. That is correct behavior. The configuration is our source of truth, and manual changes break that promise.

This is also why two engineers should not apply changes at the same time. Locking stops the second run until the first one finishes. Without a lock, both runs write state, and one write can hide the other. The result is a state file that no longer matches reality.

## Habits that keep state safe

Below are simple habits that prevent most state problems.

- Use a remote backend with locking and versioning from the first day.
- Never edit the state file by hand unless we have a tested recovery plan.
- Keep state files small by splitting infrastructure into logical parts.
- Review every plan before apply, especially deletes and replacements.
- Restrict who can read state, because it can contain sensitive values.

One more point. Backups of state are useful, but restoring an old state is a serious step. It can make Terraform forget resources that still exist. We should treat state recovery like database recovery: rare, planned, and tested.

## Related Reading

- [cloud computing basics](/blog/cloud-computing/): The resources state files describe.
- [learning AWS](/blog/learn-aws/): A common cloud for Terraform state backends.
- [Git command cheatsheet](/blog/git-command-cheatsheet/): Why state files do not belong in Git.
- [continuous integration](/blog/continuous-integration/): Pipelines that run plan and apply safely.
- [building a data platform](/blog/data-platform/): Infrastructure under data platforms.
- [Kubernetes interview questions](/blog/kubernetes-interview-questions/): Platform operations next to infrastructure as code.

## Key Takeaways

- Terraform state maps resources in configuration to real objects, storing their identifiers, attributes, and dependency metadata.
- Terraform uses state to decide what to create, update, or delete, and to improve performance on large infrastructure.
- By default state is a local JavaScript Object Notation file named `terraform.tfstate`; for team use it should be stored in a remote backend.
- State can contain sensitive values in plain text, so it must be protected, encrypted where possible, and kept out of version control.
- Do not edit state by hand; use the `terraform state` subcommands, and rely on backend locking to prevent conflicting writes.
- Drift is the gap between declared and actual infrastructure; refresh and plan surface it, and the team must decide whether to accept or correct it.

## Resources

- Terraform state documentation — https://developer.hashicorp.com/terraform/language/state
- Terraform backend documentation — https://developer.hashicorp.com/terraform/language/backend
