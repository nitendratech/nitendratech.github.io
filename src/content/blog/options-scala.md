---
title: "Options in Scala"
description: "What the Option data type is in Scala — Some and None — and how to use it with flatMap, pattern matching, and Map lookups to avoid NullPointerException."
pubDate: 2019-05-08
author: "nitendratech"
updatedDate: 2026-12-08
category: "Core Tech & Programming"
subcategory: "Scala"
draft: false
tags: ["scala", "programming", "tutorials"]
image: "/images/featured/options-scala.jpg"
imageAlt: "Options in Scala"
---

An `Option` is a data type in Scala that indicates the presence or absence of a value. It can be an instance of either a case class called `Some` or a singleton object called `None`. An instance of `Some` can store data of any type. An instance of `None` represents the absence of data.

The problem `Option` solves is one every Java developer knows well: the `NullPointerException`. In Java, a method that has no answer to give often returns `null`, and the caller has to remember to check for it. Forgetting the check crashes the program at runtime, sometimes far from the place where the `null` was produced. In Scala, the same method returns an `Option` instead. The type itself says "this value may be missing", and the compiler forces the caller to handle both cases. A missing value becomes something you deal with at compile time, not a crash in production.

## Option with flatMap

One of the common uses of `Option` is to prevent getting a `NullPointerException` in Scala. When mapping an `Option` without a value (`None`), the mapping function will just return another `None` — the absence flows through instead of throwing an error.

```scala
//Assign cost as Option which means it can be either None when empty
scala> val cost: Option[Double] =None
cost: Option[Double] = None

scala> val fee = 1.25
fee: Double = 1.25

scala> cost.flatMap { x => if( x> 1.00) None else Some(x+fee) }
res18: Option[Double] = None

//Assigning value to cost after which its value will be 0.5
scala> val cost = Some(0.5)
cost: Some[Double] = Some(0.5)

scala> cost.flatMap { x => if( x> 1.00) None else Some(x+fee) }
res19: Option[Double] = Some(1.75)
```

In the first call, `cost` is `None`, so `flatMap` never runs the function at all and the result is `None`. In the second call, `cost` holds `0.5`, which is not greater than `1.00`, so the function returns `Some(0.5 + 1.25)`, which is `Some(1.75)`. The key point is that the same code handles both cases without any `null` check. That is the core idea of `Option`: the possibility of a missing value is part of the type, and operations on the value compose cleanly either way.

## Option with Pattern Matching

[Pattern matching](/blog/scala-case-classes-pattern-matching/) is the most direct way to handle an `Option`: you write one case for `Some` and one for `None`, and the compiler will warn you if you forget one.

```scala
def matchColorCode(color: String): Option[Int] = {
  color match {
    case "red" => Some(1)
    case "blue" => Some(2)
    case "green" => Some(3)
    case _ => None
  }
}

// color "orange" is not defined
val code = matchColorCode("orange")

code match {
  case Some(c) => println("code for orange is: " + c)
  case None => println("Code not defined for orange")
}
```

Because "orange" has no entry, `matchColorCode` returns `None`, and the match prints "Code not defined for orange". Try `matchColorCode("red")` and the same code prints "code for red is: 1". Pattern matching is the right tool when each case needs different handling — for example, logging a warning for `None` but processing the value for `Some`.

## Option with Map Lookups

The most common place you meet `Option` in real code is `Map`. Looking up a key in a `Map` returns an `Option`, because the key may not be there:

```scala
val cMap = Map("a" -> 42, "b" -> 43)

def getMapValues(keyValue: String): String = {
  cMap get keyValue match {  // Gets the value for the key passed to the function
    case Some(mb) => "value found: " + mb
    case None => "No Value Found"
  }
}

getMapValues("b") // Value Found 43
getMapValues("c") // No Value Found
```

Another way to get map values is with the combinator methods of the `Option` class. `map` transforms the value inside a `Some` and leaves `None` alone, and `getOrElse` supplies a fallback for the `None` case:

```scala
def getMapValuesC(s: String) = cMap.get(s).map("Value Found: " + _)
  .getOrElse("No Value Found")

getMapValuesC("a")  // Gets the Value 42
```

The two versions do the same thing. The pattern-matching version spells out both cases; the combinator version chains small operations. As you become comfortable with `Option`, the combinator version is usually clearer, because the shape of the code matches the shape of the idea: get the value, transform it if present, and fall back if absent.

## getOrElse: Providing a Default

`getOrElse` is the simplest way out of an `Option`. It unwraps a `Some` and returns the value, or returns the default you supply when the `Option` is `None`:

```scala
val price: Option[Double] = Some(9.99)
price.getOrElse(0.0)   // 9.99

val missing: Option[Double] = None
missing.getOrElse(0.0) // 0.0
```

The default is evaluated lazily, so `getOrElse(expensiveComputation())` only runs the computation when the value is actually missing. Use `getOrElse` when a sensible default exists. In data pipelines, a common default is an empty string or zero for a missing field, but be careful: silently replacing a missing value with a default can hide data quality problems. Sometimes the honest answer is to keep the `None` and let the caller decide.

## orElse: Trying Another Option

`orElse` chains two `Option` values: it returns the first one if it holds a value, and tries the second one if the first is `None`:

```scala
val primary: Option[String] = None
val fallback: Option[String] = Some("backup-value")

primary.orElse(fallback)  // Some("backup-value")

val present: Option[String] = Some("main-value")
present.orElse(fallback)  // Some("main-value")
```

This is useful when a value can come from more than one source. For example, a configuration value can come from an environment variable first and a default configuration file second: `envValue.orElse(configValue)`. You can chain several `orElse` calls to express a priority order, and the result stays an `Option` until you decide how to handle the case where every source is empty.

## For-Comprehensions: Combining Options

When a result depends on several values that may each be missing, a `for`-comprehension keeps the code readable. Inside the comprehension, each generator unwraps an `Option`; if any of them is `None`, the whole result is `None`:

```scala
val firstName: Option[String] = Some("Ada")
val lastName: Option[String] = Some("Lovelace")
val middleName: Option[String] = None

val fullName = for {
  first <- firstName
  last <- lastName
} yield s"$first $last"
// fullName: Option[String] = Some("Ada Lovelace")

val withMiddle = for {
  first <- firstName
  middle <- middleName
  last <- lastName
} yield s"$first $middle $last"
// withMiddle: Option[String] = None
```

Without the `for`-comprehension, the same logic needs nested `flatMap` and `map` calls, which get hard to read once there are more than two values. The comprehension is a clearer way of writing that chain. The compiler turns it into `flatMap` and `map` calls for you. This pattern shows up constantly in data work: look up a record, then look up a related record, then compute something from both, and get `None` if any step is missing.

## When to Use Option

Use `Option` for any value that can legitimately be absent: a lookup that may miss, a field that may be empty, a configuration value that may not be set. Do not use it as a substitute for validation — a negative age is not a missing age, and an empty string is not the same as no string at all. And avoid calling `.get` on an `Option` to force the value out: `.get` throws an exception on `None`, which brings back exactly the crash `Option` was designed to prevent. If you find yourself writing `.get`, reach for `getOrElse`, pattern matching, or a `for`-comprehension instead.

## Related Reading

- [Scala Tutorials](/blog/scala-tutorials/) — An index of Scala tutorials — basics like the Scala programming language, variables, functions and methods, and classes and objects, plus advanced…
- [Understanding Scala Collections](/blog/understanding-scala-collections/) — The Scala collections framework — its base classes, the immutable and mutable collection types, List vs Array, tuples, and core operations like…
- [Running Spring Boot Application from a Command Line](/blog/spring-boot-app-command-line/) — How to run a Spring Boot application from the command line with Maven — packaging it as a jar to launch with java -jar, or running it directly…
- [Scala Variables](/blog/scala-variables/) — What Scala variables are, the difference between mutable variables declared with var and immutable variables declared with val, and how Scala's…
- [Scala Programming Language](/blog/scala-programming-language/) — An introduction to the Scala programming language — what it is, its functional programming concepts, and two ways to create a runnable Scala…

## Key Takeaways

- `Option` is either `Some(value)` or `None`. It makes a missing value part of the type, so the compiler forces you to handle it.
- `flatMap` and `map` transform the value inside a `Some` and pass `None` through untouched.
- Pattern matching handles each case explicitly and is the clearest choice when the two cases need different handling.
- `getOrElse` supplies a default for the missing case; `orElse` tries another `Option` as a fallback.
- `for`-comprehensions combine several `Option` values cleanly — if any one is `None`, the result is `None`.
- Never call `.get` on an `Option`. It throws on `None` and defeats the purpose of using `Option` at all.

## Resources

- Scala Documentation: Option — https://docs.scala-lang.org/tour/options.html
- Scala API: scala.Option — https://www.scala-lang.org/api/current/scala/Option.html
- Programming in Scala (Odersky, Spoon, Venners) — https://www.artima.com/pins1ed/

---

*Originally published on nitendratech.com on 2019-05-08, updated 2022-06-06.*
