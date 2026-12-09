---
title: "Data Types and Variables in R"
description: "An introduction to data types and variables in R, covering numeric, character, factor, and logical types, data structures, vectors, variable assignment, and order of operations."
pubDate: 2018-08-09
author: "nitendratech"
updatedDate: 2026-12-08
category: "Core Tech & Programming"
subcategory: "R Programming"
draft: false
tags: ["software-engineering", "programming", "tutorials"]
image: "/images/featured/data-types-variables-r.jpg"
imageAlt: "Data Types and Variables in R"
---
R is a free software environment for statistical computing and graphics. It runs on Windows, macOS, and Unix-like systems, and everything in R is an object. That single idea explains most of the language: numbers, strings, functions, and even missing values are objects with a type, a length, and attributes. This post covers the atomic data types, the main data structures built from them, variable assignment, and the details that matter in practice, including coercion, factors, and missing-value handling.

## Atomic Data Types

R has six atomic types. An atomic vector holds values of exactly one of these types, and most other structures are built from atomic vectors.

| Type | Holds | Example |
| --- | --- | --- |
| Logical | Boolean values | `TRUE`, `FALSE`, `NA` |
| Integer | Whole numbers | `3L`, `-17L` |
| Double (numeric) | Floating-point numbers | `3`, `2.5`, `1e6` |
| Complex | Complex numbers | `2 + 3i` |
| Character | Strings | `"Nitendra Gautam"` |
| Raw | Raw bytes | `charToRaw("a")` |

Two points surprise newcomers. First, a plain number such as `3` is a double, not an integer. The `L` suffix creates an integer, so `3L` and `3` have different types even though they print the same way. Second, there is no separate scalar type. A single number is a vector of length one, and operations apply element-wise by default.

Note the distinction between type and class. `typeof()` reports the low-level storage type, while `class()` reports the object's class, which controls how functions dispatch on it. A factor, for example, is stored as integers but has class `factor`. Checking both resolves most confusion about what an object is.

## Data Structures

Four structures cover the majority of everyday work.

- **Atomic vectors** hold values of one type. They are created with `c()`, the combine function.
- **Lists** hold elements of different types and lengths. A list can contain vectors, data frames, and other lists, which makes it the general-purpose container.
- **Matrices and arrays** are atomic vectors with a dimension attribute. A matrix is two-dimensional; an array generalizes to more dimensions. All elements share one type.
- **Data frames** are lists of equal-length vectors, where each column can have a different type. This is the structure for tabular [data](/blog/data-explained/), and it is what most statistical functions expect.

R is case-sensitive. A variable named `a` is not the same as `A`, and function names follow the same rule.

Useful inspection functions include `class()` for the class, `typeof()` for the storage type, `length()` for the number of elements, `str()` for a compact structural summary, and `attributes()` for metadata such as names and dimensions. `str()` is the one to reach for first when an object does not behave as expected.

## Variables and Assignment

Variables are assigned with the arrow operator `<-`, which is the idiomatic form in R code. The equals sign `=` also works for assignment at the top level, and the rightward arrow `->` assigns in the opposite direction. Prefer `<-` for consistency, and reserve `=` for function arguments, where it has a different meaning.

```r
# Create a variable and assign a value
x <- 139 + 121
x

# Overwrite the variable
x <- x / 60
x

# Assign a character value
myName <- "Nitendra Gautam"
typeof(myName)

# Rightward assignment also works
"Nitendra Gautam" -> newName

# Remove a variable from memory
rm(x)
```

Order of operations follows standard arithmetic precedence: exponentiation before multiplication and division, which come before addition and subtraction. Use parentheses to make intent explicit rather than relying on precedence rules, as in `totalHours <- (139 + 121) / 60`. One R-specific trap is the sequence operator: `1:10 - 1` evaluates as `1:(10 - 1)` in effect producing 1 through 9, because `:` binds more tightly than `-`. Write `(1:10) - 1` when you mean to subtract from each element.

## Numeric, Integer, and Character Values

Numeric (double) is the default for numbers, including whole numbers written without the `L` suffix. Convert explicitly when the type matters, for example before passing data to code that expects integers.

```r
a <- 3
class(a)          # "numeric"
typeof(a)         # "double"

b <- as.integer(a)
class(b)          # "integer"
```

Character values use single or double quotes interchangeably. A quoted number is still a string, and arithmetic on it fails until it is converted.

```r
d <- "Nitendra Gautam"
class(d)          # "character"

e <- "12345"
class(e)          # "character", not numeric
as.numeric(e)     # 12345
```

## Coercion and the Recycling Rule

When values of different types are combined into one atomic vector, R coerces them to a common type following a fixed hierarchy: logical becomes integer, integer becomes double, double becomes complex, and everything becomes character. This is why `c(1, "two")` produces a character vector, and why a single stray string in a numeric column silently converts the whole column. Check types after importing data; coercion bugs are quiet.

Arithmetic between vectors of different lengths follows the recycling rule: the shorter vector is repeated until it matches the longer one. `c(1, 2, 3) + 10` adds 10 to each element. Recycling is convenient but dangerous when lengths are not multiples of each other, in which case R warns but still computes. In production code, assert lengths explicitly instead of relying on recycling.

## Factors for Categorical Data

A factor represents a categorical variable. Internally it is an integer vector with a `levels` attribute holding the category labels, which makes it memory-efficient and lets statistical functions treat it correctly in models. Factors are not an atomic type; they are a class built on top of integers.

```r
factorVariable <- factor(c("male", "female", "female", "male"))
factorVariable
levels(factorVariable)   # the category labels
nlevels(factorVariable)  # number of levels
class(factorVariable)    # "factor"
typeof(factorVariable)   # "integer"
```

Use ordered factors when categories have a ranking, such as `factor(c("good", "bad", "ugly"), ordered = TRUE)` with levels set in the correct order. One historical note matters when reading older code: before R 4.0, `data.frame()` converted strings to factors by default through `stringsAsFactors = TRUE`. Since R 4.0 the default is `FALSE`, so character columns stay character. Code written against the old default can behave differently on current R versions.

## Logical Values and Missing Data

Logical values are `TRUE` and `FALSE`, written without quotes. Quoting them produces character strings, which is a common beginner error: `k <- "TRUE"` creates a string, while `k <- TRUE` creates a logical value. Comparisons return logical vectors, and logical vectors are how subsetting works in R.

Missing data is represented by `NA`, which exists for every atomic type. `NA` is not zero and not an empty string; it means the value is unknown. Arithmetic involving `NA` returns `NA`, and comparisons with `NA` return `NA` rather than `TRUE` or `FALSE`. Test for it with `is.na()`, never with `==`. Related special values are `NaN` for undefined numeric results such as `0 / 0`, `Inf` and `-Inf` for overflow and division by zero, and `NULL` for the absence of an object entirely, which has length zero. Most summary functions accept an `na.rm = TRUE` argument to exclude missing values; decide deliberately whether excluding them is statistically defensible for the analysis at hand.

## Working with Vectors

Vectors are created with `c()` and indexed from 1, not 0. Subsetting uses square brackets with positions, ranges, or logical conditions.

```r
v1 <- c(1, 2, 5.3, 6, -2, 4, 5)              # numeric vector
v2 <- c("one", "two", "three", "four", "five") # character vector
v3 <- c(TRUE, FALSE, TRUE, FALSE)             # logical vector

v1[4]        # fourth element
v1[c(3, 4)]  # third and fourth elements
v1[2:6]      # elements 2 through 6
v1[v1 > 0]   # elements satisfying a condition
```

Appending uses `c()` again, which creates a new vector each time. That is fine for small data and slow in a loop over large data; preallocate with `numeric(n)` and fill by index when performance matters.

```r
z <- c("Sam", "Ram", "Hari")
z <- c(z, "Mike")    # add one element
z <- c(z, "Shyam")   # add another element
```

For a large vector, the first element is at index 1 and the last at index `length(ab)`:

```r
ab <- 1:50
ab[1]            # first element
ab[length(ab)]   # last element
```

Note that `1:50` already produces the sequence; wrapping it in `c()` is unnecessary.

## Related Reading

- [What are Bash Variables?](/blog/bash-variables/) — Bash variables explained — the rules for creating them, and the three types: local variables, environment variables, and positional parameters,…
- [What are Java Variables?](/blog/java-variables/) — What Java variables are, their three properties — memory location, data type, and name — how to declare and initialize them, and the class-level…
- [Scala Variables](/blog/scala-variables/) — What Scala variables are, the difference between mutable variables declared with var and immutable variables declared with val, and how Scala's…
- [Arithmetic Operators in Bash](/blog/arithmetic-operators-bash/) — The operators available in Bash scripts — arithmetic, assignment, bitwise, logical, and relational operators — with their descriptions and…
- [SQL WHERE clause](/blog/sql-where-clause/) — The SQL WHERE clause explained with examples — basic syntax, single and multiple conditions using AND and OR, text vs.

## Key Takeaways

- R has six atomic types: logical, integer, double, complex, character, and raw. Plain numbers are doubles; the `L` suffix makes integers.
- There are no scalars. A single value is a vector of length one, and operations are vectorized.
- `typeof()` reports storage type and `class()` reports class; factors are integers with a levels attribute, not an atomic type.
- Combining mixed types triggers coercion up the hierarchy toward character, so verify column types after importing data.
- The recycling rule repeats shorter vectors in arithmetic; assert lengths in production code.
- `NA` means unknown, propagates through arithmetic, and must be tested with `is.na()`, never with `==`.
- Since R 4.0, strings in data frames stay character by default instead of becoming factors.

## Resources

- R Language Definition — https://cran.r-project.org/doc/manuals/r-release/R-lang.html
- An Introduction to R — https://cran.r-project.org/doc/manuals/r-release/R-intro.html
- Advanced R, Data structures — https://adv-r.hadley.nz/vectors-chap.html
- The R Project — https://www.r-project.org/

---

*Originally published on nitendratech.com on 2018-08-09, updated 2024-08-03.*
