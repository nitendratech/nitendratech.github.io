---
title: "SQL LIKE Operator"
description: "How the SQL LIKE operator works in the WHERE clause: pattern matching with the percent (%) and underscore (_) wildcards, the ESCAPE clause, case sensitivity, index usage, NULL behavior, and LIKE and NOT LIKE examples on a customer table."
pubDate: 2023-07-03
author: "nitendratech"
updatedDate: 2026-12-08
category: "Data Engineering"
subcategory: "SQL"
tags: ["sql", "data-engineering", "big-data"]
image: "/images/featured/sql-like.jpg"
imageAlt: "SQL LIKE Operator"
---

The [SQL](/blog/learn-sql/) LIKE operator performs pattern matching in a `WHERE` clause. It compares a character column value against a pattern that may contain wildcard characters, and it returns rows whose values match that pattern. LIKE applies mainly to character data types such as `VARCHAR`, and it can appear in `SELECT`, `UPDATE`, and `DELETE` statements, as well as in a `SELECT` that feeds an `INSERT`.

The `NOT` operator negates the result. `NOT LIKE` excludes rows whose values match the specified pattern, subject to the NULL behavior described later in this post.

LIKE supports two wildcards.

| Wildcard | Description |
| --- | --- |
| Percent Sign (`%`) | Matches any string of any length (including zero length) |
| Underscore (`_`) | Matches on a Single Character or number |

## Syntax of SQL Like Operator

```sql
expression [NOT] LIKE pattern [ ESCAPE 'escape_character' ];
```

The below table gives some examples of SQL `Like` operators.

| LIKE Operator | Description |
| --- | --- |
| WHERE column LIKE 'b%' | Returns all the values that start with "b" |
| WHERE column LIKE '%b' | Returns all the values that end with "b" |
| WHERE column LIKE '%b%' | Returns all the values for a column that starts and ends with any value, but have 'b' in between them |
| WHERE Column LIKE '_a%' | Returns all the values for a column with the letter 'a' in the second position. |
| WHERE column LIKE 'b%a' | Returns all the value for the column that starts with the letter `b` and ends with letter `a` |

Examples used in this tutorial are based on this Oracle SQL [file](https://github.com/nitendragautam/blog_tutorials/blob/master/database/oracle_Sample_data.sql) that you can find on my GitHub page.

## Using percent(%) sign Wildcard

### LIKE Operator

Let's see an example where we will use a percentage sign(%) wild card to select the data.

```sql
SELECT * FROM OT.CUSTOMERS_DATA WHERE NAME LIKE 'As%';
```

| CUS_ID | NAME | ADDRESS | WEBSITE | CRDT_LMT |
| --- | --- | --- | --- | --- |
| 110 | Assurant | 101 N Falahee Rd, Jackson, MI | http://www.assurant.com | 650 |
| 111 | Assurano | 102 N Falahee Rd, Miami, FL | http://www.assurano.com | 800 |

As we can see, two records in the table start with the letter `As`. Now we will select the data from the customer's data table whose name ends with `y` using a percentage sign.

```sql
SELECT * FROM OT.CUSTOMERS_DATA WHERE NAME LIKE '%y';
```

| CUS_ID | NAME | ADDRESS | WEBSITE | CRDT_LMT |
| --- | --- | --- | --- | --- |
| 109 | DTE Energy | 8110 Jackson Rd, Ann Arbor, MI | http://www.dteenergy.com | 200 |
| 112 | State Country | 700 Hidden Ridge, Irving, TX | http://www.StateCountry.com | 800 |

Let's see how we use the % wildcard multiple times within the same string.

```sql
SELECT * FROM OT.CUSTOMERS_DATA WHERE NAME LIKE '%y%';
```

| CUS_ID | NAME | ADDRESS | WEBSITE | CRDT_LMT |
| --- | --- | --- | --- | --- |
| 103 | Reynolds American | 1610 Betrayal Crt, Bangalore, Kar | http://www.reynoldsamerican.com | 5000 |
| 105 | Henry Schein | 1615 Crackers Crt, Bangalore – India, Kar | http://www.henryschein.com | 5000 |
| 109 | DTE Energy | 8110 Jackson Rd, Ann Arbor, MI | http://www.dteenergy.com | 200 |
| 112 | State Country | 700 Hidden Ridge, Irving, TX | http://www.StateCountry.com | 800 |

Here, we are trying to find the names in the customer data table which have `y` in between.

### NOT LIKE Operator

Let's look at some examples using `NOT LIKE` operator. It is going to return the results from `CUSTOMERS_DATA` table whose name column does not have `y` at the end.

```sql
SELECT * FROM OT.CUSTOMERS_DATA WHERE NAME NOT LIKE '%y';
```

| CUS_ID | NAME | ADDRESS | WEBSITE | CRDT_LMT |
| --- | --- | --- | --- | --- |
| 102 | Unum Group | 1608 Amadeus St, Bangalore, Kar | http://www.unum.com | 3500 |
| 103 | Reynolds American | 1610 Betrayal Crt, Bangalore, Kar | http://www.reynoldsamerican.com | 5000 |
| 104 | Group 1 Automotive | 1614 Crackers Rd, Bangalore – India, Kar | http://www.group1auto.com | 2300 |
| 105 | Henry Schein | 1615 Crackers Crt, Bangalore – India, Kar | http://www.henryschein.com | 5000 |
| 106 | Norfolk Southern | 1618 Footloose St, Bangalore – India, Kar | http://www.nscorp.com | 900 |
| 107 | Reinsurance Group of America | 1619 Footloose Rd, Bangalore – India, Kar | http://www.rgare.com | 900 |
| 108 | Public Service Enterprise Group | 1621 Gargon! Blvd, Bangalore – India, Kar | http://www.pseg.com | 600 |
| 110 | Assurant | 101 N Falahee Rd, Jackson, MI | http://www.assurant.com | 650 |
| 111 | Assurano | 102 N Falahee Rd, Miami, FL | http://www.assurano.com | 800 |

Let's look at another example where we will select the data from the customer's data table whose names do not have `'y'` in between.

```sql
SELECT * FROM OT.CUSTOMERS_DATA WHERE NAME NOT LIKE '%y%';
```

| CUS_ID | NAME | ADDRESS | WEBSITE | CRDT_LMT |
| --- | --- | --- | --- | --- |
| 102 | Unum Group | 1608 Amadeus St, Bangalore, Kar | http://www.unum.com | 3500 |
| 104 | Group 1 Automotive | 1614 Crackers Rd, Bangalore – India, Kar | http://www.group1auto.com | 2300 |
| 106 | Norfolk Southern | 1618 Footloose St, Bangalore – India, Kar | http://www.nscorp.com | 900 |
| 107 | Reinsurance Group of America | 1619 Footloose Rd, Bangalore – India, Kar | http://www.rgare.com | 900 |
| 108 | Public Service Enterprise Group | 1621 Gargon! Blvd, Bangalore – India, Kar | http://www.pseg.com | 600 |
| 110 | Assurant | 101 N Falahee Rd, Jackson, MI | http://www.assurant.com | 650 |
| 111 | Assurano | 102 N Falahee Rd, Miami, FL | http://www.assurano.com | 800 |

As we see from the above query, we are getting results from customers' data tables whose name columns do not have `y` in between.

## Using Underscore(_) wildcard

Let's see how the underscore `_` wildcard works in the Oracle LIKE condition. In this example, we are only trying to match the last character in the column name.

```sql
SELECT * FROM OT.CUSTOMERS_DATA WHERE NAME LIKE 'Assuran_';
```

| CUS_ID | NAME | ADDRESS | WEBSITE | CRDT_LMT |
| --- | --- | --- | --- | --- |
| 110 | Assurant | 101 N Falahee Rd, Jackson, MI | http://www.assurant.com | 650 |
| 111 | Assurano | 102 N Falahee Rd, Miami, FL | http://www.assurano.com | 800 |

When we use the underscore wildcard, we need to make sure that the length of the column to be compared is of the same length. Otherwise, Oracle won't give us any results from the query.

Now, let's take a look at another example where we will use an underscore wildcard to filter columns at the start and end of the string.

```sql
SELECT * FROM OT.CUSTOMERS_DATA WHERE NAME LIKE '_ssuran_';
```

| CUS_ID | NAME | ADDRESS | WEBSITE | CRDT_LMT |
| --- | --- | --- | --- | --- |
| 110 | Assurant | 101 N Falahee Rd, Jackson, MI | http://www.assurant.com | 650 |
| 111 | Assurano | 102 N Falahee Rd, Miami, FL | http://www.assurano.com | 800 |

## Escaping Wildcards with the ESCAPE Clause

Wildcard characters sometimes appear as literal data. A discount column may contain values such as `50%`, and a product code may contain a literal underscore. A plain pattern cannot distinguish those characters from wildcards, so SQL provides the `ESCAPE` clause. The clause names one character that marks the following wildcard as a literal.

```sql
SELECT * FROM products WHERE discount_label LIKE '50!%' ESCAPE '!';
```

This query matches the literal value `50%` and nothing longer, because the exclamation mark escapes the percent sign. The same technique matches a literal underscore, as in `LIKE 'A!_1' ESCAPE '!'`. Some databases treat the backslash as a default escape character, so portable SQL should state the `ESCAPE` clause explicitly.

## Case Sensitivity Depends on the Database

LIKE does not behave identically across database platforms. In PostgreSQL, LIKE is case-sensitive, and the separate `ILIKE` operator performs case-insensitive matching. In MySQL, case sensitivity follows the collation of the column; a case-insensitive collation makes LIKE case-insensitive, while a binary collation makes it case-sensitive. In SQL Server, the collation of the database or column decides the behavior in the same way. Oracle LIKE is case-sensitive.

## LIKE, Indexes, and the Leading Percent Problem

A B-tree index stores values in sorted order, so a prefix pattern such as `LIKE 'As%'` defines a contiguous range that the database can seek directly. Most optimizers convert that pattern into a range condition and use the index, which keeps prefix searches fast on large tables.

A pattern with a leading percent sign, such as `LIKE '%y%'`, defines no starting point, so the database must scan and test every value. On a large table, a leading-percent search in a frequent query becomes a costly full scan. Remedies include trigram or full-text indexes for substring search, at added storage and maintenance cost, or restricting the pattern to a prefix where the business question allows it.

## NULL Behavior with LIKE and NOT LIKE

LIKE follows three-valued logic. When the column value is NULL, both `name LIKE 'A%'` and `name NOT LIKE 'A%'` evaluate to UNKNOWN rather than TRUE or FALSE. A `WHERE` clause keeps only rows where the condition is TRUE, so NULL rows disappear from both queries. Developers who expect `NOT LIKE` to return every row that LIKE rejected will silently lose the NULL rows.

## LIKE Versus Regular Expressions and ILIKE

LIKE patterns express only two ideas: any sequence of characters, and exactly one character. Regular expression operators, such as `SIMILAR TO` and the PostgreSQL `~` operator or the MySQL `REGEXP` operator, express character classes, repetition counts, and alternation. That power suits validation rules such as checking that a code contains digits in specific positions.

## Common Pitfalls

- **Trailing spaces matter.** Fixed-length columns may pad values with spaces, so `LIKE '%y'` can fail when padding follows the final character.
- **Implicit type conversion hides cost.** Applying LIKE to a numeric or date column converts every value to text and prevents index usage.
- **User input needs escaping.** Literal percent and underscore characters in user input act as wildcards unless the application escapes them with an `ESCAPE` clause.
- **NOT LIKE is not the complement.** Because of NULL handling, `LIKE` and `NOT LIKE` together do not necessarily cover the whole table.

## Related Reading

- [SQL IN Operator](/blog/sql-in-operator/) — How the SQL IN operator works — its syntax, examples with text and numeric values, using it with a subquery, and the NOT IN operator for negative…
- [SQL SELECT Operator](/blog/select-operator-sql/) — The SQL SELECT statement explained: basic syntax, column selection, expressions, aliases, and how WHERE, GROUP BY, HAVING, and ORDER BY shape the…
- [SQL WHERE clause](/blog/sql-where-clause/) — The SQL WHERE clause explained with examples — basic syntax, single and multiple conditions using AND and OR, text vs.
- [SQL ORDER BY Clause](/blog/sql-order-by-clause/) — How to use the SQL ORDER BY clause in a SELECT statement to sort results in ascending or descending order — syntax plus single-column,…
- [Scala Case Classes And Pattern Matching](/blog/scala-case-classes-pattern-matching/) — What Scala case classes are and their key properties, and how pattern matching works in Scala — with match examples for colors, arithmetic…

## Key Takeaways

- The percent wildcard matches any sequence of characters, including zero characters, and the underscore matches exactly one character.
- The `ESCAPE` clause matches literal percent and underscore characters in data.
- Case sensitivity depends on the database and collation; PostgreSQL provides `ILIKE` for case-insensitive matching.
- Prefix patterns can use a B-tree index as a range seek, while a leading percent sign forces a scan.
- NULL values satisfy neither `LIKE` nor `NOT LIKE`, so NULL handling must be stated explicitly.
- Regular expressions handle complex patterns, but LIKE remains the clearer and faster choice for simple matching.

## Resources

- PostgreSQL Pattern Matching — https://www.postgresql.org/docs/current/functions-matching.html
- MySQL String Comparison Functions — https://dev.mysql.com/doc/refman/8.0/en/string-comparison-functions.html
- Oracle LIKE Condition — https://docs.oracle.com/en/database/oracle/oracle-database/23/sqlrf/LIKE-Condition.html
- SQL Server LIKE — https://learn.microsoft.com/en-us/sql/t-sql/language-elements/like-transact-sql

---

*Originally published on nitendratech.com on 2023-07-03, updated 2024-02-18.*
