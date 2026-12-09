---
title: "What is Post-Quantum Cryptography? What Data Engineers and Banks Need to Know"
description: "Post-quantum cryptography uses algorithms designed to stay secure against large quantum computers. Here is what data engineers and banks need to know."
pubDate: 2029-02-07
author: "nitendratech"
category: "General Technology"
subcategory: "Security"
draft: false
tags: ["data-privacy", "cloud-computing", "data-engineering"]
image: "/images/featured/what-is-post-quantum-cryptography.jpg"
imageAlt: "What is Post-Quantum Cryptography? What Data Engineers and Banks Need to Know"
---

Post-quantum cryptography, often shortened to PQC, is cryptography designed to run on ordinary computers today but to resist attacks from a future large-scale quantum computer. It is not quantum cryptography, and it does not require quantum hardware. It is a replacement set of algorithms for the public-key cryptography that currently protects data in transit, data at rest, software updates, and digital identities.

Most data work relies on cryptography without naming it: Transport Layer Security for database connections, encryption for object storage and backups, and key exchange when services talk to each other. If the underlying algorithms change, data teams will feel it in libraries, drivers, certificates, and vendor defaults.

## Why Quantum Computers Threaten RSA and ECC

Most public-key systems in use today rely on Rivest-Shamir-Adleman, known as RSA, or on elliptic curve cryptography, known as ECC. Their security rests on mathematical problems that are hard for classical computers: factoring large integers for RSA, and solving discrete logarithm problems for elliptic curves.

A sufficiently large and stable quantum computer running Shor's algorithm would solve those problems much more efficiently. That would break RSA and ECC key exchange and digital signatures. Symmetric encryption such as the Advanced Encryption Standard is affected differently. Grover's algorithm gives a quantum computer a speed-up against symmetric keys, but increasing key length is generally understood to address that concern. The urgent replacement problem is mainly with public-key algorithms.

No one can state a reliable date for when a cryptographically relevant quantum computer will exist. Estimates vary widely among researchers, vendors, and governments, and they depend on assumptions about error correction and engineering progress. Planning does not require agreeing on a date. It requires recognizing that migration across a large estate takes years, and that some data needs protection for longer than that planning window.

## What NIST Standardized

The United States National Institute of Standards and Technology, known as NIST, ran a multi-year public process to evaluate and select post-quantum algorithms. In August 2024, NIST finalized the first three Federal Information Processing Standards for post-quantum cryptography.

FIPS 203 specifies ML-KEM, the Module-Lattice-Based Key-Encapsulation Mechanism, derived from CRYSTALS-Kyber. ML-KEM is the primary standard for key establishment, the step used to agree on a shared secret for encrypted communication.

FIPS 204 specifies ML-DSA, the Module-Lattice-Based Digital Signature Algorithm, derived from CRYSTALS-Dilithium. ML-DSA is the primary standard for digital signatures.

FIPS 205 specifies SLH-DSA, the Stateless Hash-Based Digital Signature Algorithm, derived from SPHINCS+. SLH-DSA is also a digital signature standard, based on hash functions rather than lattice mathematics, and serves as an alternative to ML-DSA.

These standards give vendors, cloud providers, and regulated industries a fixed target to implement against. Work on additional algorithms and guidance has continued since then, so teams should check the NIST project page rather than treating the August 2024 set as the last word.

## Harvest Now, Decrypt Later and Financial Data

The most immediate risk is called harvest now, decrypt later. An attacker can record encrypted traffic or copy encrypted files today, store them, and wait. If a future quantum computer can break the key exchange used to protect that data, the stored material could be decrypted later.

This matters most for data with a long confidentiality life. Financial services data often falls in that category: customer records, transaction histories, loan and payment files, regulatory submissions, and archived backups may need to stay confidential for many years under retention rules and business practice.

For a data platform, the exposure includes data in data lakes and warehouses, long-retained backups, replicated copies in other regions, extracts shared with partners, and logs that contain sensitive fields. Encryption that is adequate against today's attackers may not end the analysis if the same ciphertext must remain secret for a decade or more.

## How Migration Usually Works

Published migration guidance generally follows a similar sequence.

First, build a cryptographic inventory. List where cryptography is used: protocols, libraries, certificates, key management systems, database drivers, storage encryption settings, and third-party services. Many organizations discover this inventory does not exist in one place.

Second, prioritize by data lifetime and exposure. Systems carrying long-lived, sensitive data over networks that others could record deserve attention before short-lived internal traffic.

Third, adopt hybrid key exchange where providers offer it. Hybrid approaches combine a classical algorithm with a post-quantum algorithm, so the connection remains at least as strong as the classical method while post-quantum support is introduced and tested.

Fourth, design for crypto-agility. Crypto-agility means systems can change algorithms, key sizes, and providers through configuration and standard interfaces rather than hard-coded choices buried in code. If an algorithm must be replaced again, an agile system can change without a rewrite.

Finally, test for size and performance effects in your own environment. Post-quantum keys, ciphertexts, and signatures are generally larger than their elliptic curve equivalents, which can affect handshake size and certificate chains. Teams should measure this in test systems rather than assume figures from other environments apply to them.

## What Data Engineers Do Versus What Security Teams Own

Security and cryptography teams normally own algorithm selection, policy, certificate strategy, and compliance interpretation. Data engineers and platform teams should not choose algorithms on their own.

The data and platform contribution is practical. It includes knowing which pipelines move sensitive data, which stores retain it longest, which vendors and managed services are in the path, and whether drivers, connectors, and libraries support current provider settings for Transport Layer Security. It includes keeping encryption configuration visible in infrastructure code and avoiding hard-coded cryptographic choices in application code.

In a bank or other regulated company, the useful step for a data engineer is usually to ask precise questions: Where is our cryptographic inventory? Which data stores hold data with the longest confidentiality requirement? Do our cloud and database providers publish a post-quantum roadmap, and does our configuration track it? Those questions support the security team's plan without overstepping into it.

## What a data team should do now

Most data engineers will not pick these algorithms themselves. Security teams and cloud providers will do that work. Our job is different. We need to know where encrypted data sits, how long it must stay secret, and whether we can re-encrypt it when standards change.

A simple first step is an inventory. Which tables hold sensitive data? Which files are encrypted, and with which keys? Which external feeds send us encrypted data, and who controls those keys? Many teams cannot answer these questions today. That gap is a bigger near term risk than the quantum timeline itself.

The second step is to avoid hard coding one algorithm everywhere. When we use a cloud key service or a standard library, the provider can update the algorithm behind the same API. When we write our own encryption code in ten pipelines, every change becomes a migration project.

Also think about retention. Data we delete after one year has a short risk window. Data we must keep for ten years, like loan records, needs more care. Retention policy and encryption policy should be reviewed together, not by separate teams in separate meetings.

## Related Reading

- [security in big data systems](/blog/security-bigdata/): Practical security for stored and moving data.
- [data privacy basics](/blog/data-privacy/): Why long lived data needs strong protection.
- [cloud computing basics](/blog/cloud-computing/): Where encryption services usually come from.
- [learning AWS](/blog/learn-aws/): Cloud services that handle keys and encryption.
- [learning data lakes](/blog/learn-datalake/): Stored data that may need re-encryption later.
- [metadata governance](/blog/metadata-governance-bigdata/): Knowing where sensitive data sits is step one.

## Key Takeaways

- Post-quantum cryptography is a set of algorithms for classical computers designed to resist quantum attacks on RSA and elliptic curve cryptography.
- NIST finalized FIPS 203 for ML-KEM, FIPS 204 for ML-DSA, and FIPS 205 for SLH-DSA in August 2024.
- Harvest now, decrypt later makes long-lived data, including much financial data and its backups, the priority even though timelines for large quantum computers are uncertain estimates.
- Migration starts with a cryptographic inventory, then prioritization, hybrid key exchange where available, and crypto-agility.
- Security teams own algorithm and policy decisions; data and platform teams own visibility into data flows, retention, configurations, and vendor dependencies.

## Resources

- NIST Post-Quantum Cryptography project — https://csrc.nist.gov/projects/post-quantum-cryptography
- NIST: post-quantum cryptography standardization — https://csrc.nist.gov/projects/post-quantum-cryptography/post-quantum-cryptography-standardization
