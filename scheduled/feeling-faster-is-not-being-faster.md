---
title: "Feeling Faster Is Not Being Faster"
description: "Feeling faster with AI is not being faster. The METR trials and field experiments show why professionals should measure output, not impressions."
pubDate: 2027-10-25
author: "nitendratech"
category: "AI & ML Platforms"
subcategory: "AI in the Workplace"
draft: false
tags: ["artificial-intelligence", "career", "software-engineering", "programming"]
image: "/images/featured/feeling-faster-is-not-being-faster.jpg"
imageAlt: "Feeling Faster Is Not Being Faster"
---

Feeling faster is not the same as being faster.

That is the simplest way to put a problem in a lot of professional work. An AI tool can make a task feel smoother — text appears sooner, a first draft arrives in seconds, boilerplate no longer has to be typed out. The experience of speed is real. Whether the work was actually finished sooner, and finished well, is a separate question, and it can only be answered by measuring.

This matters because most workplace claims about AI productivity are built on feelings. Someone estimates how long a task would have taken, compares that with how the work felt, and reports a saving. That number then travels — into team updates, business cases, and vendor ROI stories. If the feeling is unreliable, everything built on it is unreliable too.

## What the METR Trial Actually Measured

The clearest illustration comes from METR, which published a randomised controlled trial in July 2025. According to METR (2025), 16 experienced open-source developers worked on 246 real issues in large, mature repositories they knew well — repositories they had contributed to for around five years on average — using early-2025 AI tools. The tasks were not toy exercises; they were real maintenance and feature work.

Before starting, the developers forecast that they would be about 24% faster with AI, according to METR (2025). Afterwards, they still believed they had been about 20% faster. The measured completion times told a different story: according to METR (2025), developers were about 19% slower when AI was allowed, with a confidence interval of roughly 2% to 39% slower.

That gap — believing work went about 20% faster while measured time went about 19% slower, per METR (2025) — is the perception gap. People are poor at estimating their own elapsed time, especially when part of a task feels fluent.

## The 2026 Update Changes the Story

It would be wrong to stop at the 2025 result and conclude that AI slows developers down. METR itself did not stop there.

In its February 2026 follow-up, METR reported raw estimates pointing the other way: about 18% faster for returning developers and about 4% faster for newly recruited developers, with both confidence intervals spanning zero. METR also warned that selection effects make those estimates unreliable, because many developers no longer wanted to work without AI, and noted developers are likely more sped up in early 2026 than in early 2025.

So the honest summary is less dramatic than most headlines: according to METR (2025), developers in one setting were measurably slower than they believed in early 2025; according to METR's February 2026 follow-up, newer raw estimates pointed toward a speedup that could not be distinguished from zero, with important selection-effect caveats. The evidence is unsettled, and moving. Quoting the 2025 result without the 2026 update misrepresents it.

## Why Other Studies Point the Other Way

Other results point the other way, which is why context matters more than any single number.

Peng et al. (2023) found that developers completed a task 55.8% faster with GitHub Copilot. Its limits deserve equal emphasis: Peng et al. (2023) measured one controlled JavaScript lab task, not weeks of real project work, and the study was vendor-affiliated, conducted by researchers from GitHub and Microsoft, the companies behind the tool. A vendor-affiliated lab result can be informative, but it is not a general workplace average.

Cui et al. (2025) ran three field randomised controlled trials with 4,867 developers in real work settings. According to Cui et al. (2025), developers with AI assistance completed 26.08% more tasks, though with wide error bars — so the true effect could be meaningfully smaller or larger, and completed tasks are not identical to value delivered.

There is no defensible single "developer productivity" number. A lab task, a mature repository, and enterprise field work are different contexts. Context decides the result.

## Why Feelings Mislead at Work

The perception gap is easy to recognise in generic, everyday scenarios.

Consider a professional drafting a routine report. An AI tool produces a structured first draft in minutes, and the work feels dramatically faster. Less visible is the time spent checking figures, correcting confident-sounding errors, and rewriting sections that missed the point. The drafting felt instant; the verification was the real work, and it is rarely counted.

Or consider a data task, such as writing a query or a small transformation script. The generated code arrives quickly and looks plausible, so the task feels nearly done. The time then goes into testing edge cases, fixing subtle logic problems, and confirming the output matches the source data. If only generation is remembered, the saving is overstated. If the full cycle — generation, review, correction, and re-checking — is measured, the picture changes.

Fluency is part of the trap. Work that flows feels fast, even when total elapsed time is unchanged. Effort that disappears from one step often reappears in another, usually review.

## How to Measure Your Own Work Honestly

The practical response is not to reject AI tools, nor trust first impressions. It is to measure output instead of feelings.

- **Measure completed work, not estimated savings.** Track tasks completed, cycle time from start to accepted finish, and checked quality — for example, rework needed after review.
- **Run small before-and-after comparisons on your own work.** Take similar, recurring tasks, do some with AI and some without, record actual times, and compare. Small samples are imperfect, but more relevant than a vendor average from a different context.
- **Count the whole task.** Include prompting, reviewing, correcting, and verifying. Excluding review is the most common way savings get inflated.
- **Treat self-reported savings with caution.** Because self-reported time savings are systematically unreliable, and they underpin most vendor ROI stories, ask what was actually measured before accepting any headline percentage.
- **Revisit the question periodically.** The shift between METR's July 2025 and February 2026 results is a reminder that tools and results change quickly.

None of this requires a formal study. It requires a timer, an honest definition of "done," and a willingness to be surprised. Use the tools, enjoy the fluency, and then check the clock and the quality before deciding what they are worth in your own work.

## Related Reading

- [Unlocking the Future: How Artificial Intelligence is Revolutionizing Our World?](/blog/artificial-intelligence/) — AI tools whose productivity is being measured.
- [How to Start a Career in Computer Science and get Jobs for Computer Science Majors?](/blog/career-computer-science/) — Career context for adopting new tools.
- [What is Machine Learning and why it is important?](/blog/machine-learning/) — ML background behind coding assistants.
- [What is Large Language Models(LLM)?](/blog/what-is-large-language-modelsllm/) — The models inside AI coding tools.
- [What is Data Engineering and Why It is Important? A Guide for a career in Data Engineering](/blog/data-engineering/) — Measuring engineering work honestly.
- [Technical Interviews](/blog/technical-interviews/) — Evaluating engineering skill and output.

## Key Takeaways

- Feeling faster is not being faster: according to METR (2025), developers believed they were about 20% faster with AI while measured times showed them about 19% slower.
- The evidence is unsettled, not settled: METR's February 2026 follow-up reported raw speedup estimates of about 18% for returning developers and 4% for new recruits, with confidence intervals spanning zero and warnings about selection effects.
- Headline figures need context: Peng et al. (2023) reported 55.8% faster completion on one vendor-affiliated lab task, while Cui et al. (2025) reported 26.08% more tasks across 4,867 developers, with wide error bars.
- Self-reported savings are systematically unreliable and underpin most vendor ROI stories, so treat them as impressions, not measurements.
- Measure output — tasks completed, checked quality, and full cycle time — and run your own small before-and-after comparisons on your own work.

## Resources

- METR, Measuring the Impact of Early-2025 AI on Experienced Open-Source Developer Productivity — https://metr.org/blog/2025-07-10-early-2025-ai-experienced-os-dev-study/
- METR, We are Changing our Developer Productivity Experiment Design — https://metr.org/blog/2026-02-24-uplift-update/
- Cui et al., The Effects of Generative AI on High-Skilled Work (SSRN) — https://papers.ssrn.com/sol3/papers.cfm?abstract_id=4945566&s=04
