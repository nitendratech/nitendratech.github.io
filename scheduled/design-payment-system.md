---
title: "Design a Payment System: Money Movement and Idempotency"
description: "Design a payment system: authorization, capture, settlement, idempotency keys, double-entry ledgers, reconciliation, fraud hooks, and safe retry handling."
pubDate: 2027-07-14
author: "nitendratech"
category: "Data Engineering"
subcategory: "System Design"
draft: false
tags: ["system-design", "distributed-systems", "databases", "data-quality", "data-engineering"]
image: "/images/featured/design-payment-system.jpg"
imageAlt: "Design a Payment System: Money Movement and Idempotency"
---

## What Is a Payment System?

A payment system moves money from a buyer to a seller and proves that it did. That sounds simple until you count what can go wrong: a card is declined, a network call times out after the money moved, the same request arrives twice, the amounts in two systems disagree by a cent. A payment design is really a correctness design — every other requirement (speed, scale, cost) is secondary to never losing money and never double-charging a customer.

For a data engineer, this system is familiar ground in different clothes: a ledger is an append-only log, reconciliation is a batch pipeline that joins two datasets and flags mismatches, and idempotency is the deduplication problem from every streaming job.

## The Payment Flow: Authorize, Capture, Settle

**Definition:** A card payment moves through three stages. Authorization checks that the card is valid and the funds exist, and places a hold on the amount. Capture takes the held amount. Settlement moves the money between banks, usually in a batch at the end of the day.

Walk through a checkout:

1. **Authorization.** The customer submits the card. Your payment service sends an authorization request to the payment processor, which routes it to the card network (Visa, Mastercard) and on to the issuing bank. The bank checks the balance and fraud signals, then approves or declines. An approval places a hold on the funds — the money has not moved yet, but the customer cannot spend it elsewhere.
2. **Capture.** When you are ready to fulfil the order — usually when the item ships — you capture the authorized amount. The hold becomes a real charge. They are separate because a merchant should not charge for something it has not shipped, and an authorization expires (typically in about 7 days) if never captured.
3. **Settlement.** Captured payments are not moved one by one. At the end of the day, the processor batches all captures into a settlement file and the money moves between banks through the card networks. Settlement is a batch job: it runs on a schedule, it is reconciled, and it can be retried.

**Data engineering example:** Settlement is a batch pipeline with all the same properties as any nightly ETL job — a scheduled run, an input file, transformations (fees, currency conversion, netting), an output (the settlement file and the ledger entries), and a reconciliation step that compares what you expected against what the bank reports. If you have built a nightly pipeline that must not silently drop records, you already understand settlement.

**The trade-off to say out loud:** "Authorization is synchronous and user-facing, so it must be fast. Settlement is asynchronous and batch, so it can be slow and exact."

## Idempotency: Making Retries Safe

**Definition:** An operation is idempotent if doing it twice has the same effect as doing it once. In a payment system, idempotency is not a nice-to-have — it is the mechanism that stops a customer from being charged twice when a network call times out.

The problem: a client sends a charge request, the server processes it, and the response is lost. The client cannot tell whether the charge happened, so it retries — and without protection, the retry charges the customer a second time.

The standard solution is the **idempotency key**. The client generates a unique key for each payment attempt (a UUID) and sends it with the request. The server stores the key with the result of the first request. When the retry arrives with the same key, the server returns the stored result instead of charging again. The key must be stored durably and atomically with the charge — if one is recorded without the other, the guarantee breaks.

**Data engineering example:** This is the same pattern as deduplicating events in a streaming pipeline. A Kafka consumer that writes to Delta Lake with an idempotent key — the event ID — can safely replay a batch: the second write is a no-op. The payment system's idempotency key and the pipeline's dedup key are the same idea applied to different stores.

**The trade-off to say out loud:** "Idempotency keys cost a lookup and a durable write on every request. The alternative is occasionally charging a customer twice, which is not an acceptable trade at any price."

## The Ledger: Double-Entry Bookkeeping as a Data Model

**Definition:** A ledger records every movement of money as balanced entries: every debit has a matching credit, and the books always balance. Double-entry bookkeeping is a data model, not just an accounting rule — it makes certain classes of error impossible.

Design the ledger as an **append-only log**. Each entry is immutable: account, amount, direction (debit or credit), transaction ID, and timestamp. Balances are never stored as a single mutable number that gets overwritten — they are computed by summing the log, or maintained as a materialized view that is rebuilt from the log. If a balance is wrong, you can replay the log and find exactly where it diverged.

Why double-entry matters: it gives you an invariant you can check mechanically — total debits must equal total credits. A job verifying that invariant catches a missing fee, a duplicated entry, or a rounding error that no unit test would.

**Data engineering example:** An append-only ledger on a lakehouse is a Delta Lake table with `append` writes and time travel. Balances are a gold-layer aggregate recomputed from the ledger, and the double-entry invariant is a Great Expectations-style check that runs after every load: sum of debits equals sum of credits, or the pipeline fails loudly. This is the same bronze/silver/gold pattern applied to money.

**The trade-off to say out loud:** "An append-only ledger costs storage and makes reads slower — balances are computed, not looked up. It buys you an audit trail and a replayable source of truth, which is worth far more than the storage."

## Reconciliation: The Batch Job That Proves the Money Is Right

**Definition:** Reconciliation is the process of comparing two independent records of the same money and explaining every difference. Your ledger says you captured $1,000,000 today; the processor's settlement report says $999,980. Reconciliation finds the $20.

The pipeline takes three inputs — your ledger, the processor's settlement report, and the bank statement — joins them on transaction ID and amount, and produces matched records plus exceptions: unmatched records and mismatches, which go to a queue for a human to investigate.

Reconciliation runs on a schedule — daily for settlement, hourly for high-volume merchants — and it must be idempotent itself: re-running it on the same inputs produces the same exceptions, and a record that was already explained does not reappear.

**Data engineering example:** This is a join and a data-quality pipeline: the ledger and the settlement report join on transaction ID, and the exceptions are a data-quality report — the same skills you use reconciling a source system against a warehouse.

**The trade-off to say out loud:** "Reconciliation is not a feature you add later — it is the control that proves the system is correct. I design the ledger and the settlement pipeline so reconciliation is possible from day one."

## Fraud Detection Hooks

**Definition:** Fraud detection is the set of checks that run before money moves, scoring each payment for risk and blocking or challenging the suspicious ones.

The design has two parts. The **synchronous path** runs during authorization and must answer in milliseconds: rule-based checks (velocity — how many payments from this card in the last hour? — device fingerprint, geography, amount thresholds) and a machine-learning risk score from a model served online. If the score is above a threshold, the payment is blocked or stepped up to additional verification. The **asynchronous path** runs after the fact: batch jobs that look for patterns across days and weeks — a ring of accounts, a new fraud pattern, a merchant whose chargeback rate is climbing — and feed new rules and training data back into the synchronous path.

**Data engineering example:** The asynchronous path is a feature-engineering pipeline. Velocity features (payments per card per hour, per device per day) are computed from the payment event stream and served from a feature store. The model is trained on historical labeled data — chargebacks are the labels. This is the same offline/online feature pattern you use in any ML platform.

**The trade-off to say out loud:** "Fraud checks trade false positives against false negatives. Block too much and you lose good customers; block too little and you lose money. The threshold is a business decision, and the system must make it tunable without a redeploy."

## Failure Modes and Retries

**Definition:** A payment system fails in specific ways, and each one has a designed response. The interview-relevant failures are: a timeout after the charge (handled by idempotency keys), a duplicate webhook from the processor (handled by deduping on the event ID), a partial capture (handled by making capture an explicit step with its own state), and a settlement file that does not arrive (handled by alerting and re-requesting, never by assuming it is empty).

Retries use exponential backoff with jitter and are bounded — a few attempts, then the payment is parked in a dead-letter queue for human review. An unbounded retry loop against a struggling processor turns a small outage into a large one.

**State machine thinking:** Model each payment as a state machine — `created → authorized → captured → settled`, with `failed`, `voided`, and `refunded` as terminal or side states. Every transition is recorded as an event in the ledger. A payment that is stuck in `authorized` past its expiry is voided by a scheduled sweeper job. This is the same state-machine discipline you use in orchestration: a task's state is explicit, transitions are logged, and a stuck task is visible.

**The trade-off to say out loud:** "I design for the failure, not just the happy path. Every external call has a timeout, every retry is bounded, and every stuck payment is visible in a queue a human can work."

## Putting It Together: The Architecture

A clean payment system has these components:

- **Payment API** — the synchronous front door. Validates requests, enforces idempotency keys, calls the fraud service, and talks to the processor. Stateless, so it scales horizontally.
- **Processor integration** — the adapter to the card networks. Handles authorization, capture, and webhooks. Its job is to translate the processor's quirks into your internal model.
- **Ledger service** — the append-only record of every money movement, with the double-entry invariant. The only service that writes money state.
- **Settlement pipeline** — the batch job that builds the settlement file, sends it, and reconciles the processor's report against the ledger.
- **Fraud service** — synchronous scoring during authorization, asynchronous pattern detection after the fact.
- **Exceptions queue** — where unmatched reconciliations, failed settlements, and stuck payments wait for a human.


## Common Mistakes

- **Treating exactly-once as a property of the network.** It is not. Delivery is at-least-once; exactly-once effects come from idempotency keys and dedup, and you must be able to explain the mechanism.
- **Storing balances as a mutable number.** A balance that is wrong has no history to debug. Append-only ledger entries with computed balances are the correct model for money.
- **Designing only the happy path.** The payment interview is a failure-mode interview: timeouts, duplicates, partial captures, missing settlement files. If you have no answer for a lost response, you have no design.
- **Putting fraud checks on the critical path without a timeout.** A fraud service that is slow or down should degrade gracefully, not take down checkout.

## Related Reading

- [What Is System Design and How Interviews Work?](/blog/what-is-system-design-and-how-interviews-work/) — the interview framework for this walkthrough.
- [ACID Property in Databases](/blog/acid-property-database/) — transaction guarantees behind ledger writes.
- [Databases for System Design](/blog/databases-for-system-design/) — choosing storage for money movement.
- [Data Quality](/blog/data-quality/) — controls that reconciliation depends on.
- [Messaging Queues and Task Scheduling](/blog/messaging-queues-and-task-scheduling/) — asynchronous settlement and notifications.
- [Non-Functional Requirements for System Design](/blog/non-functional-requirements-for-system-design/) — availability and correctness targets.

## Key Takeaways

- A payment system is a correctness system first: never lose money, never double-charge.
- Authorization is the fast path; capture is an explicit state transition; settlement is a batch job.
- Idempotency keys make retries safe, and they must be stored atomically with the result.
- A double-entry append-only ledger gives you an invariant you can check and a history you can replay.
- Reconciliation is a batch pipeline that proves the money is right — design for it from day one.
- Fraud is two systems: a fast synchronous score and a slow asynchronous pattern detector.
- Every external call has a timeout, every retry is bounded, and every stuck payment is visible.

## Resources

- Designing Data-Intensive Applications, Martin Kleppmann — https://dataintensive.net/
- Stripe API documentation — https://docs.stripe.com/
- Apache Kafka documentation — https://kafka.apache.org/documentation/
- Delta Lake documentation — https://docs.delta.io/latest/delta-intro.html
- Google Site Reliability Engineering books — https://sre.google/books/
- PostgreSQL Documentation — https://www.postgresql.org/docs/
