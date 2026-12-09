---
title: "Stop Automating Old Processes. Design New Ones Instead."
description: "Stop automating old processes and design new ones: workflow-level AI redesign, matching autonomy to risk, and designing the unhappy path before scaling."
pubDate: 2028-01-10
author: "nitendratech"
category: "AI & ML Platforms"
subcategory: "AI in the Workplace"
draft: false
tags: ["artificial-intelligence", "software-engineering", "career"]
image: "/images/featured/stop-automating-old-processes.jpg"
imageAlt: "Stop Automating Old Processes. Design New Ones Instead."
---

Most AI projects start in the wrong place. A team picks a frustrating task — writing a summary, tagging a product, drafting a reply — and asks AI to do it faster. The task gets quicker. The process stays the same.

That is the core idea in Shunko and Netessine's "Stop Automating Old Processes. Design New Ones Instead," published in Harvard Business Review in September 2026: treat the workflow, not the task, as the object of redesign.

If the old process was slow or full of handoffs, automating one step just helps you run a flawed process faster. The bigger question is: if we designed this work today, with AI as part of the team, how would it flow from start to finish?

## Paving Cow Paths, Again

The article traces this idea to Michael Hammer's 1990 Harvard Business Review warning against "paving cow paths" with IT — companies taking winding, inefficient manual paths and paving them over with technology instead of straightening the path first.

AI creates the same risk at a larger scale. A copilot added to a broken approval chain does not fix the chain. A summariser added to a report nobody trusts does not fix the reporting process.

## Start With Three Design Decisions

According to Shunko and Netessine (HBR, September 2026), a redesigned workflow needs three decisions made explicitly.

**1. What should change?** Map the end-to-end workflow, not just the task you want to automate. Where does work enter, who touches it, where does it wait, and where do errors happen? Some steps should be removed, moved, or happen only when an exception occurs.

**2. Where does human authority remain?** Decide in advance which judgements stay with people. That is a design choice about accountability and risk, not a temporary limitation until the model improves.

**3. How does the process respond when the model is uncertain or wrong?** Every AI workflow will produce uncertain or incorrect outputs. A good design assumes that and builds in signals, escalation, and correction — rather than discovering failure after a customer or regulator does.

## The 4A Ladder: Match Autonomy to Risk

The most practical framework in the article is the 4A ladder. Instead of treating automation as all-or-nothing, it places each step at one of four levels of AI autonomy, based on stakes, frequency, and how easy an error is to catch and reverse.

**Assist — AI suggests, a human decides.** AI suggests, drafts, or analyses, and a human evaluates and acts. Use this for high-stakes work, work needing tacit judgement, and low-frequency tasks.

**Approve — AI prepares, a human approves.** AI prepares a complete action, but a human must approve it before it executes. The approval must be a genuine check, not a rubber stamp.

**Audit — AI acts, humans sample and can reverse.** AI acts on its own, and humans sample and audit the results, with explicit exception triggers that pull a case out of the automated flow and hand it to a person.

**Automate — AI acts end-to-end within guardrails.** Reserve this, in the HBR framework, for work where the cost of an error is low, the knowledge involved is explicit rather than tacit, and the action is reversible.

Use the ladder as a conversation tool. For each step, ask: Assist, Approve, Audit, or Automate — and why? Steps can move up the ladder as evidence of reliability builds. Autonomy should be earned, not granted on day one.

## Design the Unhappy Path Before You Scale

Most demos show the happy path: a clean input, a confident model, a correct output. Production workflows live on the unhappy path. Shunko and Netessine argue for designing it before scaling, by answering four questions:

- How does the system signal uncertainty, so a user can see when the model is unsure?
- What triggers escalation to a human, defined in advance and in writing?
- Who can stop or reverse the system, and is reversal technically possible?
- How do corrections improve the next cycle, instead of disappearing?

Imagine a support team redesigning ticket triage. AI categorising tickets is the easy part. The real design work is the unhappy path: low-confidence tickets go to a human queue, sensitive language triggers escalation, a supervisor can pause the routing, and every corrected category becomes a signal for the following week. The workflow is safer not because the model never errs, but because the process expects error.

## Two Contrasting Cases

The HBR article contrasts two cases.

As reported in the HBR article — a company case, not independently audited — Wayfair redesigned its product-tag and supplier support work end-to-end rather than automating a single tagging task. The flow described in the article runs: define the tag, extract the attribute, apply confidence thresholds, route low-confidence items for human or supplier confirmation, and learn from corrections. According to the article, that redesign corrected 2.5 million product tags and automated around 41,000 supplier tickets per month. Humans were not removed. They were repositioned to the point of uncertainty, while confident items flowed through.

The counter-case points the other way. As reported in the same HBR article, Deloitte Australia in 2025 agreed to partially refund the Australian government after an AI-assisted report contained fabricated references and a made-up legal quote — a workflow with no effective verification gate before delivery. A report is a classic Assist or Approve task: AI can draft and gather, but a named human needs to verify sources and sign off. When that gate is missing, one fluent error can reach the client unchecked.

Both outcomes were designed — one by a workflow with thresholds, confirmation, and learning built in, the other by a workflow with no gate where it mattered most.

## Where to Start

The supporting principles are deliberately modest. Start where verification is easy, so you get honest evidence about reliability. Name an owner for every AI-assisted output — if nobody owns it, nobody verifies it. Log corrections and feed them back, so the same review burden does not repeat forever.

Then redesign one workflow end-to-end before scaling to ten. One well-designed workflow teaches more than a dozen disconnected pilots. AI rewards the organisation that redesigns its work so people and models each do the part they are accountable for.

## Related Reading

- [artificial intelligence fundamentals](/blog/artificial-intelligence/) — the technology being applied to workflows.
- [what large language models are](/blog/what-is-large-language-modelsllm/) — the models inside redesigned processes.
- [data engineering overview](/blog/data-engineering/) — the data foundations workflow redesign needs.
- [disruptive technology](/blog/disruptive-technology/) — how new technology reshapes established work.
- [machine learning fundamentals](/blog/machine-learning/) — where prediction fits inside a redesigned process.
- [careers in computer science](/blog/career-computer-science/) — how roles change when workflows are redesigned.

## Key Takeaways

- Treat the workflow, not the task, as the object of redesign — automating a step inside a broken process just runs the broken process faster, the modern version of "paving cow paths."
- Make three decisions explicitly: what should change, where human authority remains, and how the process responds when the model is uncertain or wrong.
- Use the 4A ladder from Shunko and Netessine (HBR, 2026) — Assist, Approve, Audit, Automate — and grant full automation only to work that is low-cost to get wrong, explicit, and reversible.
- Design the unhappy path before scaling: uncertainty signals, escalation triggers, a named person who can stop or reverse the system, and corrections logged and fed back.
- Start where verification is easy, and name an owner for every AI-assisted output.

## Resources

- Shunko and Netessine, Stop Automating Old Processes, Harvard Business Review — https://hbr.org/2026/09/stop-automating-old-processes-design-new-ones-instead
- NIST AI Risk Management Framework — https://www.nist.gov/itl/ai-risk-management-framework
