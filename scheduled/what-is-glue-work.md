---
title: "What Is Glue Work, and How Do Staff and Principal Engineers Make It Visible?"
description: "Glue work is the coordination and unblocking that holds data teams together. We explain how senior engineers do it well and make it visible at work."
pubDate: 2029-04-23
author: "nitendratech"
category: "Engineering Leadership"
subcategory: "Soft Skills"
draft: false
tags: ["career", "software-engineering", "data-engineering"]
image: "/images/featured/what-is-glue-work.jpg"
imageAlt: "What Is Glue Work, and How Do Staff and Principal Engineers Make It Visible?"
---

## Why Glue Work Decides Senior Data Roles

Every data platform depends on work that appears in no backlog: the engineer who notices two teams building the same pipeline and merges the efforts, who writes the onboarding guide that halves ramp-up time, who sits in the consumer's planning meeting and heads off a quarter of misdirected work, who reviews the RFC nobody else wanted to touch. This is glue work, the coordination, communication, and maintenance-of-the-team labor that keeps technical work possible.

It matters to senior roles for two reasons. First, staff and principal engineers are expected to do a meaningful share of it, because their vantage point is where the gaps are visible. Second, it is systematically under-recognized: promotion systems reward shipped systems with clear owners, and glue has neither a launch date nor a demo. Leaders who understand glue work can do three valuable things, perform it deliberately, protect the people who do it, and make it legible to the systems that reward work.

## What Glue Work Looks Like in Data Organizations

The data-specific catalogue is long. Onboarding and mentoring new engineers into a sprawling platform. Maintaining the documentation, runbooks, and data catalog entries everyone relies on and nobody owns. Coordinating migrations across consumer teams. Triaging the intake queue and translating vague stakeholder asks into scoped work. Running the design review forum, taking notes, and chasing the decisions to closure. On-call stewardship: tuning noisy alerts, updating playbooks, making the rotation survivable. Deprecation diplomacy, convincing the last consumer off a legacy pipeline so it can finally die. Cross-team incident communication while the engineers fix the problem.

Notice the pattern: each item multiplies other people's output. A good runbook turns every future incident responder into a faster one; a retired legacy pipeline returns maintenance hours to the whole team forever.

## The Recognition Problem

Glue work is unevenly distributed. It tends to flow toward the conscientious, often toward the same few people, and toward those least able to decline it. Over years this produces a recognizable injustice: the engineer who held the team together has a thinner portfolio of headline projects than the engineer who declined every unglamorous task, and a naive promotion process rewards the second. Managers and senior ICs who see this dynamic have a duty to correct it, because left alone it selects against exactly the behaviors senior roles require.

There is also a balance to strike in the other direction. Glue work alone, however excellent, does not demonstrate the technical depth senior roles demand. The healthy senior profile mixes both: headline technical leadership and a visible share of the work that makes the organization function.

## Making Glue Work Visible

Visibility is a practice, not a complaint. Name the work in the artifacts organizations already read: project updates that credit coordination explicitly ("the migration landed because X ran the consumer cutover across six teams"), status documents that list deprecations and documentation alongside features, and planning processes that allocate capacity to glue instead of pretending it is free. Keep a running record, a simple work log of decisions unblocked, documents written, teams coordinated, because memory at review time is unreliable and biased toward launches.

Managers can institutionalize this: include team-health and platform-stewardship contributions in review criteria, rotate unavoidable glue so it does not pool on the same people, and say in calibration discussions, concretely, what would have failed without a person's glue work. Principals can do the same from the IC track by treating coordination outcomes as first-class results in their own summaries and in peer feedback for others.

## For Managers: Auditing Glue in Your Own Team

A practical exercise for any data leader: once a quarter, list the glue your team depends on, the runbooks, the intake triage, the migration coordination, the onboarding, the forum facilitation, and write down who actually does each item. Three findings are common. First, concentration: a small number of people hold most of it, and the team would feel their absence in a week. Second, invisibility: several items appear in nobody's goals, which means nobody is formally accountable and nobody gets credit. Third, fragility: for the most critical items there is no second person who could do them, which is an operational risk disguised as a personnel compliment.

The fixes follow directly. Put the significant glue into goals and rotation schedules so it is assigned, shared, and survivable. Bring the list to calibration and promotion discussions with the same seriousness as the project list, and be specific about consequences: not "she helps a lot," but "the consumer migration program finished a quarter early because she ran the cutover; without that work, three teams would still be on the legacy platform." Concreteness is what separates recognition from a compliment.

Over time, this audit changes what a team values. Engineers watch what leaders count, and when glue work is counted, visibly, in the same forums as launches, doing it stops being a career tax and becomes part of what senior means.

## A plain example from a data team

A new engineer joins the team and needs to run the nightly pipeline on a laptop. The setup steps live in three old chat threads and one wiki page that is out of date. A senior engineer spends half a day writing the steps down in order, testing them, and fixing the broken links. No ticket was closed. No feature was shipped. But the next three new engineers will each save that half day.

That is glue work in its simplest form. It does not show up in a sprint demo. It shows up in how fast the team moves over the next six months.

We can make this work visible with small habits. Write the setup guide as a ticket with an owner. Link it in the team channel. In the weekly update, name the person who wrote it and say what it unblocked. These are small acts, but they put the work on the record.

Managers have a role here too. When we plan a quarter, we should leave room for documentation, onboarding help, and cross-team coordination. If the plan is full of feature work only, the glue work still happens. It just happens at night, or it does not happen and the team slows down.

One caution. Glue work should be shared, not dumped on the same helpful person every time. Rotate the on-call steward role. Rotate who runs the design review. When the same person always takes the notes and chases the decisions, that person loses time for the deep technical work their promotion case also needs.

The goal is not to praise glue work in words only. The goal is to count it when we plan, staff, and reward the team.

## Related Reading

- [Careers in Computer Science](/blog/career-computer-science/) - how senior careers are judged.
- [Data Steward](/blog/data-steward/) - a role that carries a lot of glue work.
- [Technical Interviews](/blog/technical-interviews/) - talking about impact in interviews.
- [Data Engineering User Guide](/blog/data-engineering-user-guide/) - the work glue work supports.
- [Production Support Models](/blog/production-support-models/) - on-call and support work nobody demos.
- [Data Platform](/blog/data-platform/) - platform teams and the coordination they need.

## Key Takeaways

- Glue work is the coordination, documentation, and unblocking labor that multiplies a data team's output, and senior roles are expected to carry a share of it.
- It is systematically under-recognized because it has no launch, no demo, and often no single owner.
- Left uncorrected, it pools on the same conscientious people and quietly disadvantages them in promotion.
- Make it visible through the artifacts that already exist: credited updates, planning capacity, work logs, and review criteria that name stewardship.
- The senior profile to aim for mixes both: headline technical work and a deliberate, credited share of glue.

## Resources

- Google re:Work, research behind great managers — https://rework.withgoogle.com/intl/en/guides/following-the-data-the-research-behind-great-managers
