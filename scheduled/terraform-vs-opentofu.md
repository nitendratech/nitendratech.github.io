---
title: "Terraform vs OpenTofu: What Changed After the HashiCorp–IBM Acquisition?"
description: "Terraform and OpenTofu compared in plain terms: licensing, governance, compatibility, and what changed after IBM acquired HashiCorp in 2025."
pubDate: 2029-02-12
author: "nitendratech"
category: "Cloud & Architecture"
subcategory: "Infrastructure as Code"
draft: false
tags: ["cloud-computing", "devops", "data-engineering"]
image: "/images/featured/terraform-vs-opentofu.jpg"
imageAlt: "Terraform vs OpenTofu: What Changed After the HashiCorp–IBM Acquisition?"
---

Terraform and OpenTofu are both infrastructure as code tools that let you define cloud and on-premises resources in configuration files, review a plan of proposed changes, and then create, update, or delete those resources in a repeatable way. Both use HashiCorp Configuration Language, usually shortened to HCL, and both work through providers that translate configuration into calls to a cloud or service application programming interface. OpenTofu began as a fork of Terraform, so the two tools share a common origin and, for many configurations, a very similar workflow.

## Why This Comparison Matters

For a data engineer, infrastructure as code is the layer underneath the data platform. Storage buckets, networks, managed Kubernetes clusters, databases, and the identities that access them are often defined this way rather than created by hand in a console. If the tool managing that layer changes its license, owner, or direction, teams need to know whether existing configuration still works, whether their policies allow it, and what moving would involve.

The comparison matters for three reasons. First, licensing affects what legal and procurement teams will approve. Second, governance affects who decides the roadmap. Third, compatibility affects cost and risk: a tool that reads the same configuration and state is a different proposition from one that requires a rewrite.

## What Happened: A Short Timeline

Terraform was originally released by HashiCorp under the Mozilla Public License 2.0, an open source license. In August 2023, HashiCorp changed the license for future releases to the Business Source License 1.1. Terraform 1.6 was the first release under the new license. The Business Source License is source-available, not an open source license as defined by the Open Source Initiative. It allows end users to use Terraform for their own infrastructure, but restricts offering a competing commercial product built on it.

In response, community members and companies forked the last Mozilla Public License version of Terraform, version 1.5, and created OpenTofu. OpenTofu was placed under the Linux Foundation and remains under the Mozilla Public License 2.0.

Separately, IBM announced an agreement to acquire HashiCorp in 2024, and the acquisition was completed in February 2025. HashiCorp became part of IBM, and Terraform continued under that ownership. The acquisition did not restore the Mozilla Public License and did not merge Terraform and OpenTofu back together, which is why this comparison is still relevant.

## Licensing Compared

This is the clearest difference. Terraform, from version 1.6 onward, uses the Business Source License 1.1. Under that license, each release is scheduled to convert to the Mozilla Public License after a period defined in the license terms. OpenTofu uses the Mozilla Public License 2.0.

For a team that only runs the tool against its own infrastructure, day-to-day use of Terraform is generally permitted, and many teams have continued without any change in workflow. The distinction becomes important for vendors that embed or resell the tool, for organisations whose policy requires open source licenses for core tooling, and for anyone who wants certainty that license terms cannot be changed by a single company. Those points, rather than features alone, explain most adoption decisions.

## Governance and Roadmap

Terraform is developed by HashiCorp, now part of IBM. Its roadmap, releases, and commercial platform are decided by that company. That model brings vendor support and a hosted offering, HCP Terraform, which provides remote state, run management, policy controls, and a private module registry.

OpenTofu is governed as a Linux Foundation project with maintainers from multiple organisations. Decisions are made in public through requests for comments and community discussion. Support typically comes from community resources or third-party companies.

Neither model is automatically better. A team that values a single vendor contract and an integrated hosted platform may prefer Terraform. A team that values open governance and an open source license may prefer OpenTofu.

## Compatibility and Feature Divergence

Because OpenTofu forked from Terraform 1.5, the core concepts are the same: configuration, providers, modules, variables, outputs, state, and the plan and apply workflow. Many Terraform configurations work with OpenTofu with little or no change, and OpenTofu reads Terraform state files, which is why migration is usually described as swapping the command-line tool, running initialisation again, and checking that a plan shows no unexpected changes.

The tools are not identical, and they have begun to diverge. OpenTofu has added its own features, including client-side state encryption, while Terraform has continued to develop features tied to its own roadmap and hosted platform. Provider availability is broadly similar because providers are separate projects, but teams should check the specific providers and versions they use. Over time, new features in one tool may not be supported in the other, so using the newest features of one tool may make a later move harder.

A careful evaluation therefore tests a real configuration: copy it, run a plan with the other tool in a non-production environment, and check the plan output, state handling, modules, and provider versions before deciding.

## How to Choose

Start with policy. If your organisation requires an open source license, that points to OpenTofu. If you already depend on HCP Terraform features or vendor support, that points to staying with Terraform. Next, check compatibility with your providers, modules, and state backends. Then consider team familiarity: Terraform experience is widely described in job requirements, and because the tools are so similar, it largely transfers to OpenTofu. Finally, consider the long term. Choosing one tool today is not irreversible, but switching becomes harder if you adopt features only one tool provides.

## A practical way to decide

For a team starting fresh, the choice is mostly about licensing comfort and community direction. Both tools read similar configuration, and both work with the same providers in most cases. We should test our real modules, not a toy example, before we commit.

For a team with years of Terraform code, the question is different. What would a move cost us? We need to test state handling, provider versions, and our CI pipeline. A small pilot on one non-production environment answers most of these questions in a week.

Also check the modules we depend on. Some public modules now state which tool they support. If a key module drops support for one side, that fact matters more than any opinion about licensing.

One more point: keep the decision boring. Infrastructure tooling should be stable and well understood by the team on call. The best choice is the one our engineers can debug at night, with good documentation and a clear upgrade path. Write the decision down, with the reasons, so the next team does not reopen it every quarter.

## Related Reading

- [cloud computing basics](/blog/cloud-computing/): The platforms infrastructure as code manages.
- [learning AWS](/blog/learn-aws/): A common target for Terraform and OpenTofu code.
- [continuous integration](/blog/continuous-integration/): Where infrastructure plans get checked and applied.
- [Git command cheatsheet](/blog/git-command-cheatsheet/): Version control habits for infrastructure code.
- [Kubernetes interview questions](/blog/kubernetes-interview-questions/): Another layer of platform tooling teams manage.
- [building a data platform](/blog/data-platform/): Infrastructure choices under a data platform.

## Key Takeaways

- Terraform and OpenTofu share the same origin, language, and core workflow; OpenTofu is a fork of Terraform 1.5.
- The main difference is licensing and governance: Terraform uses the Business Source License 1.1 and is developed by HashiCorp, now part of IBM, while OpenTofu uses the Mozilla Public License 2.0 and is a Linux Foundation project.
- IBM completed its acquisition of HashiCorp in February 2025; the acquisition changed ownership but did not change Terraform's license or reunite the two projects.
- Many configurations and state files work with both tools today, but the projects are diverging, so compatibility should be tested rather than assumed.
- The right choice depends on license policy, need for vendor support or HCP Terraform, provider compatibility, and tolerance for future divergence.

## Resources

- Terraform documentation — https://developer.hashicorp.com/terraform
- OpenTofu documentation — https://opentofu.org/docs/
- IBM: HashiCorp acquisition announcement — https://newsroom.ibm.com/2025-02-27-ibm-completes-acquisition-of-hashicorp
