---
title: "Fraud Detection and AML for Data Engineers"
description: "Fraud detection and AML for data engineers: real-time transaction scoring, graph entity resolution, continuous monitoring, and controlling false positives."
pubDate: 2027-11-17
author: "nitendratech"
category: "Data Engineering"
subcategory: "Risk Modeling"
draft: false
tags: ["data-engineering", "machine-learning", "streaming", "data-quality", "data-privacy"]
image: "/images/featured/fraud-detection-and-aml-for-data-engineers.jpg"
imageAlt: "Fraud Detection and AML for Data Engineers"
---

A stolen card can be drained in minutes. A money laundering network can move funds through dozens of accounts before anyone notices. The systems that stop both are built by data engineers. Fraud detection and anti-money laundering, or AML, are two different problems with overlapping machinery: real-time scoring, entity resolution, and continuous monitoring. This post explains how those systems work, where they differ, and the engineering trade-offs that decide whether they help or drown the bank in false alarms.

This post is a learning-oriented explainer of how fraud and AML data systems are generally designed. It describes public patterns and trade-offs, not any specific institution's systems or controls.

## Two Problems, One Platform

Fraud detection protects the bank and its customers from unauthorized transactions. A card is stolen, an account is taken over, or a payment is forged, and the system must block it before the money leaves. The decision is measured in milliseconds, and a wrong decline costs a customer relationship. Anti-money laundering protects the financial system from being used to hide criminal proceeds. The transactions themselves may look legitimate, and the crime is in the pattern across accounts, entities, and time. AML analysis is measured in days and weeks, not milliseconds, and a missed case can cost the bank regulatory penalties and reputational damage. Both problems run on the same platform: transaction streams, customer data, and case management. The difference is the time horizon and the cost of each kind of error.

## Real-Time Transaction Scoring

When a card payment is authorized, the bank has roughly a hundred milliseconds to decide whether to approve it. The scoring pipeline must fetch features, run the model, and return a decision inside that window. Features include the transaction amount, the merchant category, the location, the device, the time of day, and the customer's recent behavior: how many transactions in the last hour, whether the location matches the usual pattern, and whether the card was recently used in another country. The standard architecture splits the work into two layers. A streaming layer, usually built on Kafka and Flink or Spark Streaming, maintains rolling feature aggregates and serves them at low latency. A batch layer retrains the model on historical data and publishes new model versions. The two layers must compute features identically, or the model will see different inputs in production than it saw in training. That training-serving skew is the most common silent failure in fraud systems. Every decision is logged with its features and model version, because a declined customer may dispute the decision, and investigators need to reconstruct exactly what the model saw.

## Graph-Based Entity Resolution

Money laundering rarely happens in a single account. A typical scheme moves funds through a network of accounts, shell companies, and individuals, each transaction small enough to avoid notice. Graph analysis finds the network. Entity resolution links records that refer to the same person or business across different spellings, addresses, phone numbers, devices, and accounts. The resolved entities become nodes in a graph, and transactions become edges. Analysts then look for structures: accounts that share a device, funds that fan out and reconverge, or chains that pass money through many hops in a short window. Community detection algorithms surface clusters that no single transaction would reveal. Building this graph is a data engineering problem. Identity data arrives from account opening, transaction systems, device fingerprinting, and external watchlists, and it must be matched, merged, and kept current as new data arrives. A graph built on stale or poorly matched entities produces false links, and false links waste investigator time.

## KYC and Continuous Monitoring

Know Your Customer, or KYC, is the process of verifying who a customer is and understanding what normal activity looks like for them. At account opening, the bank collects identity documents, verifies them, and assigns a risk rating based on the customer type, geography, and expected activity. Customer due diligence rules require banks to identify beneficial owners of legal entity customers. KYC does not end at onboarding. Continuous monitoring compares ongoing activity against the customer's expected profile and flags deviations: a retail account that suddenly receives large wire transfers, or a business whose transactions no longer match its stated purpose. When monitoring flags a case, analysts investigate and, if the activity looks suspicious, the bank files a suspicious activity report with FinCEN. The engineering work is in the profile: building a current, accurate picture of each customer from fragmented source systems, and keeping it updated as the customer's behavior changes.

## Anomaly Detection

Not all fraud matches a known pattern. Anomaly detection finds transactions that differ from a customer's established baseline without needing labeled examples of fraud. The methods range from simple statistical rules, such as flagging amounts far above a customer's usual range, to unsupervised machine learning models that score how unusual a transaction is. The strength of anomaly detection is coverage of novel fraud. Its weakness is precision. Unusual is not the same as fraudulent, and a model that flags every deviation will bury investigators in false positives. In practice, banks combine approaches: rules catch known patterns cheaply, supervised models score known fraud types, and anomaly detection catches what the others miss. The outputs feed a single alert queue, ranked by risk, so investigators work the most suspicious cases first.

## Latency Versus Accuracy

Fraud systems face a direct trade-off between speed and accuracy. A decision at authorization time has a hundred milliseconds and a limited feature set. A decision after authorization can use richer features: the full transaction history, graph context, and device intelligence. Banks resolve the trade-off with staged decisions. The real-time model blocks the obviously fraudulent and approves the obviously legitimate. The ambiguous middle goes through for further review, where a slower, richer model scores it within minutes, and a human analyst handles the rest. The engineering consequence is that the platform needs two paths: a low-latency path for the authorization decision and a near-real-time path for post-authorization analysis, both fed by the same feature definitions. Latency budgets are set by the payment network, not by the bank, so the real-time path cannot be slowed down to accommodate a better model.

## Alert Triage and Feedback Loops

A fraud model that produces alerts nobody can work through is worse than no model at all. Alert triage is therefore a first-class design problem. Alerts are scored, ranked, and routed to investigators with the context needed to decide: the transaction, the customer profile, the model score, and the reason codes. Investigator decisions feed back into the system as labels, which retrain the models. That feedback loop has a trap. Investigators only review the alerts the system produces, so the training data is biased toward what the model already flags. Fraud the model misses never becomes a label. Banks manage this by sampling: a fraction of low-scored transactions is reviewed anyway, and confirmed fraud from customer reports and chargebacks is fed back as labels. Label delay is another problem. A fraud case may take weeks to confirm, so the training data is always partly stale. Pipelines must handle late-arriving labels without corrupting the training set.

## Best Practices

- Compute features identically in training and serving, or the model will degrade silently.
- Log every scoring decision with its features and model version for reconstruction.
- Resolve entities before building graphs, and measure match quality continuously.
- Rank alerts by risk and route them with context, so investigators work the highest-value cases first.
- Feed investigator outcomes and customer-reported fraud back as labels, and sample low-scored transactions to fight selection bias.

## Related Reading

- [machine learning fundamentals](/blog/machine-learning/) — the modeling basics behind transaction scoring.
- [Apache Kafka](/blog/apache-kafka/) — the streaming backbone for real-time transaction events.
- [Spark Streaming](/blog/apache-spark-streaming/) — stream processing for scoring and monitoring workloads.
- [complex event processing](/blog/complex-event-processing/) — detecting patterns across streams of events.
- [data privacy](/blog/data-privacy/) — handling sensitive financial data responsibly.
- [data quality](/blog/data-quality/) — why scoring systems fail when their inputs cannot be trusted.

## Key Takeaways

- Fraud detection decides in milliseconds at authorization, while AML analysis works across accounts and time to find patterns.
- Real-time scoring depends on a streaming feature layer and a batch training layer using identical feature definitions.
- Graph-based entity resolution links accounts, devices, and people to expose laundering networks.
- KYC is continuous monitoring against a customer profile, not a one-time onboarding check.
- Anomaly detection covers novel fraud but needs ranking and triage to control false positives.
- Staged decisions resolve the latency versus accuracy trade-off, and feedback loops need sampling to avoid selection bias.

## Resources

- Financial Crimes Enforcement Network — https://www.fincen.gov/
- Federal Reserve, SR 11-7 Guidance on Model Risk Management — https://www.federalreserve.gov/boarddocs/srletters/2011/sr1107.pdf
- Apache Spark Documentation — https://spark.apache.org/docs/latest/
- Basel Committee on Banking Supervision — https://www.bis.org/bcbs/
