---
title: "Terraform Interview Questions and Answers"
description: "Terraform interview questions with concise model answers on state, backends, plans, providers, modules, drift, imports, OpenTofu, and team workflows."
pubDate: 2027-05-19
author: "nitendratech"
category: "Cloud & Architecture"
subcategory: "Interview Prep"
draft: false
tags: ["interview-questions", "cloud-computing", "devops", "aws"]
image: "/images/featured/terraform-interview-questions.jpg"
imageAlt: "Terraform Interview Questions and Answers"
---

Terraform is an infrastructure as code tool from HashiCorp that lets you define infrastructure in configuration files written in HashiCorp Configuration Language, review a plan, and then apply that plan through providers to cloud and service platforms. Interviewers ask about Terraform because the answers reveal more than command recall. They show whether a candidate understands state, change safety, reuse, and teamwork — the areas where real infrastructure work succeeds or fails, including for data platforms built from storage, networks, and clusters.

The questions below are common starting points. Each answer is deliberately concise: it states the core idea to explain in your own words, and the detail an interviewer is usually listening for.

## The Questions

### 1. What is Terraform, and how is it different from a configuration management tool?

**Provision infrastructure, not configuration.** Terraform provisions and manages infrastructure itself: networks, storage, compute, databases, and managed services. Configuration management tools mainly configure software on machines that already exist. Terraform is declarative. You describe the desired end state, and Terraform works out the changes needed to reach it, rather than you scripting each step in order.

### 2. What is Terraform state, and why is it needed?

**State records managed reality.** State is the record that maps each resource in configuration to a real object, storing its identifier, attributes, and dependency metadata. Terraform uses state to decide what to create, update, or delete on each run. Without state, Terraform would not reliably know which real resource a configuration block refers to.

### 3. Where should state be stored for a team?

**Remote state enables collaboration.** In a remote backend, not on one person's laptop and not in version control. A remote backend makes state available to the team and to pipelines, and supporting backends provide locking and controlled access. State can contain sensitive values in plain text, so it should be encrypted where possible and access restricted.

### 4. What is the difference between `terraform plan` and `terraform apply`?

**Plan previews, apply executes.** `terraform plan` refreshes state, compares configuration with recorded and actual infrastructure, and shows the proposed actions without making changes. `terraform apply` shows the same plan and, after confirmation unless automation approves it, carries out the actions and writes the updated state. Reviewing the plan before applying is the main safety check in the workflow.

### 5. What is a provider, and what is a module?

**Providers connect, modules reuse.** A provider is a plug-in that talks to a specific platform through its application programming interface, exposing resources and data sources for that platform. A module is a reusable package of configuration: resources, variables, and outputs grouped together so the same pattern can be used repeatedly with different inputs.

### 6. How do variables, locals, and outputs differ?

**Inputs, locals, exposed outputs.** Variables are inputs to a configuration or module, supplied from defaults, files, environment, or the command line. Locals are named values computed inside the configuration to avoid repetition. Outputs are values a configuration or module exposes after apply, for display or for use by another configuration. Mark a variable or output as sensitive to hide its value in output.

### 7. What does `terraform init` do, and when do you run it?

**Init prepares working directory.** Initialisation prepares a working directory, installs required providers and modules, and configures the backend. You run it when you first use a configuration, and again after changing provider, module, or backend requirements. It does not create infrastructure.

### 8. How does Terraform handle dependencies between resources?

**References build dependency graph.** Terraform builds a dependency graph from references between resources. If one resource uses an attribute of another, Terraform creates the referenced resource first and destroys it last. Most dependencies are implicit from those references. An explicit dependency can be declared when a relationship exists but no attribute reference expresses it.

### 9. What is drift, and how do you handle it?

**Drift breaks declared intent.** Drift is when actual infrastructure differs from configuration and state, usually because someone changed a resource outside Terraform. Refresh during planning detects it, and the plan proposes a correction. You either update configuration to accept the change as the new intention, or apply to restore the declared configuration. Repeated drift usually means ownership of that resource needs clarifying.

### 10. How do you bring an existing resource under Terraform management?

**Import before managing resources.** Use an import workflow: write configuration describing the resource, import the existing object so state records the binding between the configuration address and the real identifier, then run a plan. The plan should show no changes, or only intended changes, before you apply anything. Import adds management; it does not automatically generate complete, clean configuration.

### 11. What is the difference between Terraform and OpenTofu?

**Fork preserves open licensing.** OpenTofu is a fork of Terraform created after HashiCorp changed Terraform's license in 2023 from the Mozilla Public License 2.0 to the Business Source License 1.1. OpenTofu remains under the Mozilla Public License 2.0 and is a Linux Foundation project, while Terraform is developed by HashiCorp, now part of IBM. The language and workflow are very similar, but the projects are diverging, so compatibility should be tested.

### 12. How do you work safely with Terraform in a team?

**Review plans, lock state.** Store state remotely with locking, keep configuration in version control and review changes before merging, run and review a plan in the pipeline, apply from a controlled process rather than individual laptops where possible, use separate state per environment, and protect state and credentials as secrets.

### 13. How do you separate environments: workspaces or separate state?

**Separate state per environment.** Independent state files isolate blast radius, so a production apply cannot touch development resources through one shared state. Workspaces suit short-lived copies of identical infrastructure, but teams often outgrow them when environments diverge. The trap is one state for everything, where a single bad plan endangers every environment at once.

### 14. How do you handle secrets in Terraform?

**State contains your secrets.** Marking values sensitive hides them from output, but state still stores them in plain text, so encrypt the backend and restrict access tightly. Prefer referencing secrets from a secrets manager at apply time over committing values. The trap is assuming the sensitive flag protects state files or plan artifacts.

## How to Prepare With These Questions

Do not memorise the answers word for word. For each question, practise explaining the idea, giving a small example — for instance, a storage bucket and a cluster that depends on its network — and naming the risk the concept controls. Interviewers often follow up on state, backends, and drift because those answers show whether a candidate has thought about failure, not just syntax.

## Related Reading

- [DevOps Interview Questions](/blog/dev-ops-interview-questions/) — Adjacent operations preparation.
- [Cloud Computing](/blog/cloud-computing/) — The infrastructure Terraform manages.
- [AWS Interview Questions](/blog/aws-interview-questions/) — Cloud platform questions that pair with Terraform.
- [Continuous Integration](/blog/continuous-integration/) — Where plan review fits in delivery.
- [Git Interview Questions](/blog/git-interview-questions/) — Version control for infrastructure code.
- [Technical Interviews](/blog/technical-interviews/) — Structuring infrastructure answers.

## Key Takeaways

- Strong Terraform interview answers centre on state: what it stores, where it lives, how locking protects it, and why it is sensitive.
- The core workflow is initialisation, plan, and apply; reviewing the plan is the safety step, not an optional extra.
- Providers connect Terraform to platforms, modules package configuration for reuse, and the dependency graph orders creation and destruction.
- Drift, import, and team workflow questions test operational judgement as much as tool knowledge.
- Terraform and OpenTofu share an origin and language but differ in license and governance, a distinction worth explaining calmly and accurately.

## Resources

- Terraform Documentation — https://developer.hashicorp.com/terraform
- OpenTofu Documentation — https://opentofu.org/docs/
