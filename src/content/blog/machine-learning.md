---
title: "What is Machine Learning and why it is important?"
description: "What machine learning is, its four categories — supervised, unsupervised, reinforcement, and semi-supervised learning — and where it is used in the real world."
pubDate: 2018-04-08
author: "nitendratech"
updatedDate: 2026-12-08
category: "AI & ML Platforms"
subcategory: "Machine Learning"
draft: false
tags: ["machine-learning", "artificial-intelligence", "data-science"]
image: "/images/featured/machine-learning.jpg"
imageAlt: "What is Machine Learning and why it is important?"
---

Machine Learning is a field of computer science that uses statistical techniques to train a computer system to learn from data and act according to it. This field consists of many data-driven applications that are not explicitly programmed. We use this application to derive results from underlying data. These applications infer patterns and relationships between different variables in data sets. We can derive knowledge based on this relationship which helps to predict the outcome from the target data sets.

The difference from traditional software is the source of the rules. A traditional program follows rules a developer wrote. A machine learning system derives its rules from examples, which lets it handle problems where the rules are too complex to write by hand, such as recognising speech or reading a handwritten address. The trade-off is that the system is only as good as its training data. Biased, stale, or mislabelled data produces a confident model that is wrong in production.

## Why Machine Learning Matters

Machine learning allows us to analyze massive amounts of data. Though it takes some time to learn machine learning techniques initially, it brings many opportunities and profits to an organization when used properly. A rules-based system breaks when the data changes shape, because every new case needs a new rule. A learned model adapts by retraining on fresh data, which is why it fits fraud detection, recommendations, and forecasting, where patterns shift constantly. The value is turning accumulated data into decisions that improve with every new example.

## Categories in Machine Learning

There are mainly four categories of machine learning. Each category fits a different kind of problem, and choosing the wrong one is the most common beginner mistake.

- Supervised learning. Supervised learning trains on labelled examples, where each input carries the correct answer. Classification predicts a category, such as spam or not spam, while regression predicts a number, such as a house price. Labelling is usually the most expensive part.
- Unsupervised learning. Unsupervised learning trains on data with no labels, and finds structure on its own. Clustering groups similar customers, and dimensionality reduction compresses many features into a few. It fits exploration and anomaly detection, where nobody knows the right answer in advance.
- Reinforcement learning. Reinforcement learning trains an agent that acts in an environment and learns from rewards and penalties. The agent shifts toward actions that earn more reward over time. It fits games, robotics, and control systems, and training usually runs in simulation first.
- Semi-supervised learning. Semi-supervised learning mixes a small labelled dataset with a large unlabelled one. The labelled examples anchor the model, and the unlabelled examples reveal the shape of the data. It fits problems where labelling is costly, such as medical imaging.

## The Machine Learning Workflow

A model is a pipeline, not a single algorithm, and each stage can silently break the ones after it.

- Data. Collect and clean the raw data, define the target, and split off a holdout set first. Leakage here, such as a feature that contains the answer, inflates every later metric.
- Features. Transform raw fields into features the model can use: encode categories, scale numbers, and build aggregates. Feature quality decides the ceiling of model performance.
- Train. Choose an algorithm and fit it on the training data. Compare a simple baseline first, because a baseline that is hard to beat means the problem is genuinely difficult.
- Evaluate. Measure the model on the holdout set with metrics that match the business cost, such as precision for fraud. Tune on validation data, never on the holdout.
- Deploy. Ship the model behind a service, monitor its predictions, and retrain on a schedule. A deployed model decays as the world changes, so monitoring is part of the system.

## The Data-Engineer Angle

Data engineers own the two stages that decide whether a model works in production: features and serving. Features must be computed identically in training and serving, or the model sees different inputs in production than it learned from. This mismatch is training-serving skew, and it is the most common cause of a model that scores well offline and fails live. The fix is a shared feature pipeline, or a feature store, that both paths call. Engineers also own versioned datasets, reproducible pipelines, and lineage showing which records produced a given model.

## Use of Machine Learning in Real-World

Some applications and verticals use Machine Learning in real-time. Some of them are listed below.

- Video Game development. Games use learning for opponent behaviour, difficulty tuning, and procedural content generation.
- Computer Vision. Models detect objects, faces, and defects on production lines.
- Driverless Car. Driverless cars fuse camera, lidar, and radar data to steer and brake.
- Spam Filtering in Email. Spam filters classify email from labelled examples, and adapt as spammers change tactics.
- Medical Diagnosis. Diagnostic models flag anomalies in scans and lab results for clinicians to review.
- Image Recognition. Models classify photos, from medical scans to product images.
- Time series forecasting. Forecasting models predict demand, prices, and sensor readings from history.
- Fraud Detection in Banks and Finance. Fraud models score transactions in real time and block anomalous ones.
- Sentiment analysis. Sentiment models read reviews and social posts to measure how customers feel.
- Financial market analysis. Market models find patterns in price and volume data to support trading and risk decisions.
- Voice recognition. Speech models transcribe audio and power voice assistants.
- Recommender systems for Movie, music, book, clothes, etc. Recommenders suggest movies, music, books, and clothes from past behaviour.

## Related Reading

- [Unlocking the Future: How Artificial Intelligence is Revolutionizing Our World?](/blog/artificial-intelligence/) — What artificial intelligence is, the four components of the AI ecosystem — machine learning, deep learning, natural language processing, and…
- [Skills Needed For Data Scientist](/blog/skills-data-scientist/) — The skills and concepts needed to start a career as a Data Scientist — statistics, statistical modelling, R, Python, data mining, and…
- [Connection between Technology and Precision Agriculture](/blog/technology-precision-agriculture/) — How precision agriculture (smart farming) relies on technology — data collection, remote sensing, GPS, IoT sensors, automated machinery, and…
- [What are the Sources of Big Data and How it gets generated?](/blog/big-data-sources/) — The main sources of big data — IoT sensors, social media, digital media, transactions, healthcare, and more — and how they fall into machine,…
- [What is Apache NiFi? An Introduction](/blog/apache-nifi/) — An introduction to Apache NiFi — what it is, where it came from, its real-world use cases, and how it compares with Apache Kafka on ingestion…
- [What is Data Analysis ?](/blog/data-analysis/) — What data analysis is and how it is done — cleaning the data, the languages and visualization tools used, techniques for handling missing or…

## Key Takeaways

We learned about machine learning, its categories, and the use of machine learning in real-world scenarios.

- Machine learning derives rules from data instead of hand-written logic.
- Supervised learning needs labels, unsupervised learning finds structure, reinforcement learning learns from rewards, and semi-supervised learning mixes both.
- The workflow runs data, features, train, evaluate, and deploy, and each stage can silently break the next.
- Features must match between training and serving, or training-serving skew breaks the model in production.
- The model is only as good as its training data, so data quality is a modelling concern.

## References

[Mohammed Guller, Big Data Analytics with Spark: A Practitioner's Guide to Using Spark for Large Scale Data Analysis, Apress, Berkely, CA, 2015](https://www.amazon.com/Big-Data-Analytics-Spark-Practitioners/dp/1484209656)

[Machine Learning](https://en.wikipedia.org/wiki/Machine_learning)

## Resources

- scikit-learn User Guide — https://scikit-learn.org/stable/user_guide.html
- TensorFlow Guide — https://www.tensorflow.org/guide
- PyTorch Documentation — https://pytorch.org/docs/stable/index.html
- Google Machine Learning Crash Course — https://developers.google.com/machine-learning/crash-course

---

*Originally published on nitendratech.com on 2018-04-08, updated 2024-02-18.*
