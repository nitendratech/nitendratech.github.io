---
title: "What is Prompt Engineering?"
description: "Prompt engineering is how we write instructions a language model can follow reliably. Below are the techniques that matter for data pipelines."
pubDate: 2029-03-28
author: "nitendratech"
category: "Data Engineering"
subcategory: "AI & ML"
draft: false
tags: ["artificial-intelligence", "machine-learning", "data-engineering", "data-quality"]
image: "/images/featured/what-is-prompt-engineering.jpg"
imageAlt: "What is Prompt Engineering?"
---

A large language model does not run a program, it completes a pattern. The prompt is the pattern you give it. Prompt engineering is the discipline of writing prompts that produce reliable, structured, repeatable output instead of plausible-sounding guesses, and it has become a named skill in AI-leaning data engineering roles because so much of the AI application layer is now built on prompts.

## What is prompt engineering?

Prompt engineering is the practice of designing the input to a language model, the instructions, context, examples, and constraints, so the output is correct, consistent, and usable by downstream code. It sits between raw model capability and a working application: the same model with a vague prompt and a precise prompt can behave like two different systems.

A prompt usually has three parts: a **system instruction** that sets the role and rules ("You are a data quality assistant. Reply only with JSON."), a **user input** that carries the actual data or question, and often **examples** that show the exact format expected.

## The techniques that matter

- **Be specific, not clever.** State the task, the output format, and the constraints in plain language. "Classify this support ticket into one of Billing, Bug, or Feature Request, and reply with only the label" beats "What is this ticket about?" every time.
- **Few-shot examples.** Show two or three input-output pairs before the real input. The model copies the pattern, format, labels, level of detail, far more reliably than it follows a written description of the same pattern.
- **Chain-of-thought.** For reasoning tasks, ask the model to work step by step before giving the final answer ("Think through the calculation, then give the total"). Accuracy on multi-step problems improves measurably, at the cost of more output tokens.
- **Structured output.** Ask for JSON with named fields, and validate it. A pipeline cannot parse a paragraph; it can parse `{"category": "Bug", "confidence": 0.9}`. If the model must return SQL, say so, and say which dialect.
- **Constraints and guardrails.** Tell the model what it must not do: do not invent values, do not answer outside the provided data, say "unknown" instead of guessing. For data work, the "say unknown" rule is the most valuable line in the prompt.

```text
System: You classify customer feedback. Reply with JSON only.
User: Feedback: "The export button gives an empty file since Tuesday."
Classify into one of: Bug, Feature Request, Billing, Other.
Reply exactly: {"category": "...", "confidence": 0.0-1.0}
```

## Prompt engineering in data pipelines

Data engineers meet prompts in concrete places: generating SQL from a natural-language question, classifying or extracting fields from unstructured text, summarizing logs or tickets, drafting data quality rules from a schema, and building the retrieval prompts inside a RAG pipeline. In each case the prompt is production code, versioned, tested, and reviewed like any other code, because a small wording change can change the output for every row.

That is also why prompts need **evaluation**: a set of test inputs with expected outputs, run whenever the prompt or the model changes. A prompt that works on five examples and fails on the sixth is not finished.

## Limits and honest caveats

- **Prompts do not fix a wrong model.** If the task needs up-to-date facts, private data, or precise arithmetic, the answer is retrieval, tools, or code, not a better prompt.
- **Outputs are non-deterministic.** The same prompt can return different wording on different runs, especially at higher temperature. Pipelines that need exact repeatability set temperature low and validate the output shape.
- **Prompt injection is real.** Text from untrusted sources (a document, a ticket, a web page) can contain instructions the model follows. Never let untrusted input override the system instruction, and never let model output execute code or queries without validation.

For a data engineer, prompt engineering is a small skill with outsized use: it is how you turn a language model from a chatbot into a reliable pipeline component, and it is now explicit in job postings, so it is worth being able to demonstrate, not just describe.

## A worked example for a data pipeline

Say we have a pipeline that reads support tickets and tags each ticket with a category. The categories are billing, login, data quality, and other. We want the model to return JSON only, so the next step in the pipeline can parse it.

A weak prompt says, "Tag this ticket." The model may reply with a paragraph, a new category name, or a polite apology. The pipeline then fails to parse the output, or worse, it parses it wrong and loads bad data.

A better prompt gives the role, the allowed values, and two short examples. It also says what to do when the ticket does not fit any category. Use the following shape in your own work and change the words to match your use case.

- Role: you are a ticket tagging assistant for a data platform team.
- Task: read the ticket text and return one category from the allowed list.
- Allowed values: billing, login, data quality, other.
- Output: JSON with two fields, category and reason, and nothing else.
- Example input and output pairs, two or three of them, taken from sample tickets.

This looks like extra writing. It is really a contract. The prompt tells the model the shape of the answer, and the pipeline code checks that shape before it loads anything. If the JSON is broken or the category is not in the list, we send the row to a review table instead of the main table.

## How we test a prompt

We test a prompt the same way we test code. Keep a small set of sample inputs with known correct outputs. Run the prompt against that set after every change. Count how many answers match. If the score drops, we do not ship the new prompt.

Also keep the prompt in version control, next to the pipeline code. A prompt change is a logic change. It should go through review, and the team should be able to roll it back. When a prompt lives only in a notebook or a chat window, nobody can reproduce last month's output.

One more point from production work. Log the prompt version, the model name, and the raw output for a sample of rows. When a user asks why a ticket got the wrong tag, we need that record. Without it, we are guessing.

Prompt engineering will not fix bad source data. If the ticket text is empty or the categories overlap, the model will still guess. Fix the data and the category list first. Then write the prompt.

## Related Reading

- [What Are Large Language Models?](/blog/what-is-large-language-modelsllm/) - the model underneath every prompt.
- [What Is Retrieval-Augmented Generation?](/blog/what-is-retrieval-augmented-generation/) - giving a model your own documents to read.
- [Artificial Intelligence](/blog/artificial-intelligence/) - the wider field prompt work belongs to.
- [Data Quality](/blog/data-quality/) - why model output still needs checks.
- [Data Pipeline](/blog/data-pipeline/) - where prompts run inside a pipeline.
- [Machine Learning](/blog/machine-learning/) - how prompts differ from trained models.

## Key Takeaways

- A good prompt states the role, the task, the allowed values, and the output format in plain words.
- We test prompts with sample inputs and known outputs, and we keep prompts in version control.
- Pipeline code validates model output before loading it, and bad rows go to a review table.
- Prompts do not fix bad source data or a wrong model choice.
## Resources

- OpenAI, Prompt engineering guide — https://platform.openai.com/docs/guides/prompt-engineering
- Anthropic documentation — https://docs.anthropic.com/
