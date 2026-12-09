---
title: "How to Implement Row-Level and Column-Level Security in a Warehouse / Lakehouse"
description: "Row-level and column-level security in a warehouse or lakehouse: policies, classification tags, masking, negative-user testing, and downstream exits."
pubDate: 2028-05-01
author: "nitendratech"
category: "Data Engineering"
subcategory: "Data Security"
draft: false
tags: ["databases", "data-privacy", "data-governance", "sql"]
image: "/images/featured/row-level-and-column-level-security.jpg"
imageAlt: "How to Implement Row-Level and Column-Level Security in a Warehouse / Lakehouse"
---

Row-level security and column-level security are two ways of controlling access inside a shared warehouse or lakehouse, rather than deciding only who can enter the platform at all. Row-level security, often implemented as row-access policies, limits which rows a user can see. Column-level security, often implemented as masking policies, limits which columns a user can see, or shows those columns only in masked form. Together they let one governed dataset serve many audiences safely, instead of forcing a team to copy the data into separate, less controlled versions for each audience.

These controls matter because modern platforms are shared by design. Analysts, support staff, data scientists, and reporting tools may all query the same tables. Giving every role the same view is rarely appropriate, and giving no one a useful view pushes people toward extracts and workarounds. Row and column controls are how a platform stays both useful and restricted at the same time.

## Row-Level Security: Which Rows a User Can See

A row-access policy filters rows based on who is asking. The classic pattern is a regional one: a user responsible for one region sees only rows for that region, and not rows belonging to other regions or entities. The table itself is shared, but the result of a query depends on the identity running it.

In practice, the policy usually compares an attribute on each row, such as a region or entity value, against an attribute of the current user, such as the regions that user is assigned to. When the two match, the row is returned. When they do not, the row is simply absent from the result, as if it were not there.

## Column-Level Security: Which Columns Are Hidden or Masked

Column-level security works on the vertical slice of a table instead of the horizontal one. A masking policy can hide a column entirely for some roles, or return it in masked form, depending on the role of the user or the tag applied to the column. A support analyst role, for example, might see enough of an identifier to confirm they are looking at the right record, but not the full sensitive value, while a small number of authorised roles see the complete value because their work requires it.

The distinction between hiding and masking is worth keeping. Hiding removes the column from that user's view. Masking keeps the column present but transforms what is returned, which can preserve the shape of a query or report while removing the sensitive content. Choosing between them is a design decision per column and per role, driven by what the role genuinely needs to do its work.

Secure views are a legacy pattern for achieving similar results: a view presents a pre-filtered, pre-masked version of a table, and users are given access to the view rather than the underlying table. Views can still be useful, but on their own they tend to multiply over time, each with slightly different logic, which makes central review harder. Policy-based enforcement is generally easier to govern consistently.

## Drive Enforcement from Classification Tags

The approach that scales is to implement these controls through tag-based policies, so that data classification drives enforcement centrally. When a column is tagged as sensitive, the platform applies the masking policy associated with that tag. When a table carries a classification, row and column rules attached to that classification follow automatically, rather than depending on an engineer remembering to add them table by table.

This central pattern has two benefits. First, new datasets inherit sensible protection as soon as they are classified, which closes the common gap where a new table is published before anyone applies controls. Second, a policy change is made once, in one place, and applies everywhere the tag is used, which makes reviews and audits far simpler than auditing dozens of individually written grants and filters.

Classification therefore has to come first. Tag-based security cannot protect what has not been classified, and a tag applied incorrectly will enforce the wrong rule with complete confidence.

## Test with Positive and Negative Users, and Watch the Exits

Testing these controls needs both kinds of test user. A positive test user is one who should see the data, and the test confirms their access still works. A negative test user is one who should not see the data, and the test confirms the rows are absent and the columns are hidden or masked for them. Testing only the positive case is a common failure: the control can be broken in the permissive direction and nobody notices until an incident or a review.

Enforcement at the warehouse also does not automatically follow the data downstream, and this is where leaks most often happen. Results can escape row and column controls through aggregates that reveal small groups, through exports taken out of the platform, through notebooks that save query results, through business intelligence extracts that are refreshed and stored elsewhere, and through machine learning feature stores built from warehouse data. Each of those paths needs its own decision: what may leave, in what form, and under which controls at the destination. A platform that is tightly controlled at query time but freely exported is not tightly controlled.

## What This Means for a Data Engineer and a Data Leader

The data leader owns the access design for their platform. That means deciding, per dataset, which roles see which rows, which columns are hidden or masked for which roles, and how classification tags map to those decisions. It also means insisting on negative testing before a dataset is published, and reviewing downstream copies with the same seriousness as the warehouse itself.

Enterprise identity is not the data leader's to own. The chief information security officer function and the identity and access management team own the enterprise identity platform that supplies the users, groups, and attributes these policies depend on. The data leader consumes that identity foundation and builds platform enforcement on top of it, escalating gaps, such as a missing region attribute, rather than inventing a local workaround.

Control catalogues such as NIST SP 800-53 describe access control as a formal control family, which is a useful reminder that row and column policies are not a convenience feature. They are the platform-level expression of an enterprise access control obligation, and they should be designed, tested, and evidenced with that weight in mind.

## Related Reading

- [data privacy](/blog/data-privacy/) — the principles these controls enforce.
- [security in big data](/blog/security-bigdata/) — protecting platforms at scale.
- [database views](/blog/database-view/) — the legacy pattern policies replace.
- [data warehouse interview questions](/blog/data-warehouse-interview/) — how access control gets assessed.
- [metadata governance](/blog/metadata-governance-bigdata/) — classification tags that drive policies.
- [database constraints](/blog/database-constraints/) — integrity rules at the storage layer.

## Key Takeaways

- Row-level security limits which rows a user can see, such as only the rows for their own region or entities.
- Column-level security hides a column or returns it masked, based on the user's role or the column's tag.
- Secure views are a legacy pattern; tag-based policies let classification drive enforcement centrally and consistently.
- Test with both positive test users, who should see data, and negative test users, who should not.
- Warehouse enforcement does not follow data downstream by itself, so aggregates, exports, notebooks, BI extracts, and ML feature stores each need attention.

## Resources

- Databricks — Row Filters and Column Masks — https://docs.databricks.com/en/data-governance/unity-catalog/filters-and-masks/
- Snowflake — Understanding Row Access Policies — https://docs.snowflake.com/en/user-guide/security-row-intro
