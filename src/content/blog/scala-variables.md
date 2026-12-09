---
title: "Scala Variables"
description: "What Scala variables are, the difference between mutable variables declared with var and immutable variables declared with val, and how Scala's type inference works."
pubDate: 2017-11-10
author: "nitendratech"
updatedDate: 2026-12-08
category: "Core Tech & Programming"
subcategory: "Scala"
draft: false
tags: ["scala", "programming", "tutorials"]
image: "/images/featured/scala-variables.jpg"
imageAlt: "Scala Variables"
---

A variable in Scala is a named memory location reserved to store a value. When a variable is created, memory is reserved for the space it will use. That sounds abstract, but the practical question is simple: once you have given a name to a value, can you change what that name points to later? Scala answers that question with two keywords, and the choice between them shapes how your code behaves. This post covers both kinds of variable, the third kind that is computed only when needed, and how Scala figures out types for you.

## Mutable Variable (var)

Mutable variables are defined using the `var` keyword. Their value can be changed after it is assigned.

```scala
scala> var x=30
x: Int = 30

scala> x = 20
x: Int = 20 // Value of Var can be changed
```

A `var` is the right tool when the value genuinely changes over time: a counter in a loop, an accumulator that adds up a running total, or a flag that flips from false to true. In Spark code, you will see `var` used for things like a running count or a retry counter. It is also what you reach for when translating an algorithm from another language that uses assignment heavily. The cost is that any part of the program can change a `var`, which makes it harder to reason about what a piece of code does just by reading it.

## Immutable Variable (val)

Immutable variables are defined using the `val` keyword. Their value cannot be changed after it is assigned.

```scala
scala> val y = 20
y: Int = 20

//Compiler will throw an error as value of val cannot be reassigned
scala> y=10
<console>:12: error: reassignment to val
       y=10
```

Trying to reassign a `val` is a compile error, not a runtime surprise — the compiler stops you before the program ever runs. That is the point. When you read code that uses only `val`, you know that every name means the same thing from the line where it is defined to the end of its scope. There is nothing to track and nothing that changes underneath you.

## When to Prefer val Over var

The default in Scala is `val`, and for good reason. Prefer `val` unless you have a specific reason to need reassignment. Most data processing code does not need it: instead of updating a variable in a loop, you transform a collection with `map`, `filter`, and `foldLeft`, and each step produces a new `val`. The result is code that is easier to test, because a function that only uses `val` depends on nothing but its inputs, and easier to run in parallel, because two threads cannot fight over a value that never changes.

That matters in Spark especially. Spark distributes work across many machines, and mutable shared state is a source of bugs that only show up at scale. The functional style that Scala encourages — immutable values, transformations on collections — is the same style that makes Spark programs reliable. Use `var` when you need it, for example a local counter inside a single function, but treat it as the exception. A useful rule of thumb: if you find yourself reaching for `var`, first check whether a `foldLeft`, a `map`, or a simple expression would do the job.

## Lazy val: Compute Only When Needed

Scala has a third kind of variable, `lazy val`. It is defined like a `val`, but the value is not computed until the first time it is used:

```scala
scala> lazy val expensive = { println("computing..."); 42 }
expensive: Int = <lazy>

scala> expensive
computing...
res0: Int = 42

scala> expensive
res1: Int = 42
```

Notice that "computing..." prints only once, on the first access. After that, the value is cached and later accesses return it immediately. A `lazy val` is useful when a value is expensive to compute and might never be needed — for example, a large lookup table that only some code paths use, or a configuration value that is only read when a particular feature runs. It is also used to break initialization cycles, where two values depend on each other and neither can be computed first. The trade-off is a small amount of overhead on the first access and the fact that the computation happens at an unpredictable time, which can surprise you if the computation has side effects such as logging or network calls. Keep `lazy val` for expensive, side-effect-free values that may not be needed.

## Type Inference in Scala Variable

Scala is a statically typed language. Every value has a type, and the compiler checks it. But Scala's compiler infers the type of a variable whenever possible, without forcing the developer to declare it.

Below, two statements mean the same thing.

```scala
val y =20
val y1: Int = 20

// Below two means the same thing
val x = 'c'
val x1:Char= 'c'
```

In `val y = 20`, the compiler sees an integer literal and infers `Int`. In `val x = 'c'`, it sees a character literal and infers `Char`. You can write the type explicitly, as in `val y1: Int = 20`, and the two forms are interchangeable. Most Scala code leaves the type out for local variables, because the inferred type is obvious from the value on the right-hand side, and the code is clearer without it.

## Where Type Inference Reaches Its Limits

Type inference is not unlimited, and knowing where it stops helps you avoid confusing compiler errors. First, the compiler cannot infer the type of a variable that has no initial value — `var x` without an assignment is an error, because there is nothing to infer from. Second, method return types are not inferred for public methods in the same way; it is good practice to write them explicitly, because the declared return type is part of the method's contract and the compiler will check that the body matches it. Third, inference can go wrong in a subtle way with collections: `val items = List(1, 2, 3)` is inferred as `List[Int]`, but `val empty = List()` is inferred as `List[Nothing]`, which is rarely what you want — write `val empty: List[Int] = List()` instead. Finally, when the inferred type is not obvious to a reader, writing it out helps the next person who reads your code. `val result = process(data)` hides what `result` is; `val result: Map[String, Int] = process(data)` says it plainly.

## Variables and Scope

One final point trips up beginners: a variable defined inside a block only exists inside that block. A `val` declared in an `if` branch or a loop body is gone when the block ends, and trying to use it outside is a compile error. This is true of all three kinds — `val`, `var`, and `lazy val`. When you need a value outside a block, define it before the block and assign the block's result to it. Combined with the preference for `val`, this leads to a style where values are computed by expressions and given names at the point where they are needed, rather than declared at the top of a function and filled in later.

## Related Reading

- [Understanding Scala Collections](/blog/understanding-scala-collections/) — The Scala collections framework — its base classes, the immutable and mutable collection types, List vs Array, tuples, and core operations like…
- [What are Java Variables?](/blog/java-variables/) — What Java variables are, their three properties — memory location, data type, and name — how to declare and initialize them, and the class-level…
- [Scala Tutorials](/blog/scala-tutorials/) — An index of Scala tutorials — basics like the Scala programming language, variables, functions and methods, and classes and objects, plus advanced…
- [What are Bash Variables?](/blog/bash-variables/) — Bash variables explained — the rules for creating them, and the three types: local variables, environment variables, and positional parameters,…
- [Data Types and Variables in R](/blog/data-types-variables-r/) — An introduction to data types and variables in R, covering numeric, character, factor, and logical types, data structures, vectors, variable…
- [Options in Scala](/blog/options-scala/) — What the Option data type is in Scala — Some and None — and how to use it with flatMap, pattern matching, and Map lookups to avoid…

## Key Takeaways

- `var` is mutable and can be reassigned; `val` is immutable and reassignment is a compile error.
- Prefer `val` by default. Immutable values make code easier to test, easier to read, and safer to run in parallel, which matters in Spark.
- `lazy val` defers computation until first use and caches the result. Use it for expensive values that might never be needed.
- Scala infers types from the assigned value, so `val y = 20` and `val y1: Int = 20` mean the same thing.
- Inference has limits: always declare a type for empty collections, for public method return types, and whenever the inferred type would not be obvious to a reader.

## Resources

- Scala Documentation: Variables — https://docs.scala-lang.org/tour/variables.html
- Scala Language Specification — https://docs.scala-lang.org/
- Programming in Scala (Odersky, Spoon, Venners) — https://www.artima.com/pins1ed/

---

*Originally published on nitendratech.com on 2017-11-10, updated 2022-06-06.*
