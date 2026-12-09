---
title: "Scala Case Classes And Pattern Matching"
description: "What Scala case classes are and their key properties, and how pattern matching works in Scala — with match examples for colors, arithmetic operators, and list patterns."
pubDate: 2019-03-29
author: "nitendratech"
updatedDate: 2026-12-08
category: "Core Tech & Programming"
subcategory: "Scala"
draft: false
tags: ["scala", "programming", "tutorials"]
image: "/images/featured/scala-case-classes-pattern-matching.jpg"
imageAlt: "Scala Case Classes And Pattern Matching"
---

A case class in Scala [programming language](/blog/programming-langauge/) is a class with a `case` modifier. It stores data conveniently and supports pattern matching, which makes it the default choice for modeling records, messages, and events in Scala programs.

```scala
case class Person (name: String, address: String)

// Create Instance of Case Class
val person = Person("Nitendra Gautam","Dallas")
```

A `Person` carries two fields and nothing else. That simplicity is the point. In a data pipeline, most types are records: a row, an event, a configuration entry, a validation result. A case class models a record with the least ceremony the language allows, and the compiler generates the boilerplate that a plain class leaves to the programmer.

## Case Classes Properties

- Case classes can be constructed without using the `new` keyword.
- All input parameters specified in the definition of a case class implicitly get a `val` prefix.
- Scala adds four methods such as `toString`, `hashCode`, `equals`, and `copy` to a case class.
- Scala case classes can be used for pattern matching as they create non-mutable objects.

Each property solves a concrete problem. Construction without `new` keeps construction calls short when a pipeline builds thousands of records. The implicit `val` makes every parameter a public, immutable field, so a record cannot change after creation. The generated `equals` and `hashCode` compare records by their contents, not by their memory address, so two `Person` values with the same name and address are equal. The `copy` method creates a modified twin with named arguments, so `person.copy(address = "Austin")` produces a new record and leaves the original untouched.

Immutability is the property that matters most at scale. A case class instance never changes, so it can cross thread boundaries, travel to Spark executors, and sit in a cache without synchronization. A mutable record shared between threads produces results that depend on timing, and a pipeline whose output depends on timing fails intermittently.

## Pattern Matching in Scala

Pattern matching destructures a value and branches on its shape. One simple use of pattern matching is as a replacement for a multi-level if-else statement. An if-else statement with more than two branches becomes harder to read, because each branch repeats the comparison and the nesting grows with every condition.

Consider a simple function that takes a string representing a color and returns 1 if the input string is "Red", 2 for "Blue", 3 for "Green", 4 for "Yellow", and 0 for any other color.

```scala
def matchColorToNumber(color:String) :Int = {
     val num = color match {
      case "Red" => 1
      case "Blue" =>2
      case "Green" =>3
      case "Yellow" =>4
      case _ => 0
    }
     num
  }
```

Instead of the keyword `switch`, Scala uses the keyword `match`. Each possible match is preceded by the keyword `case`. If a case matches, the code on the right-hand side of the arrow executes. The underscore represents the default case. If none of the prior cases match, the code for the default case executes.

The match expression returns a value, so the whole construct assigns directly to `num`. That is the structural difference from a switch statement: matching is an expression, not a statement, and the compiler checks that the result type is consistent across branches.

## Matching on Case Classes

Matching becomes powerful when the patterns are case classes instead of literal strings. The compiler generates an extractor for every case class, so a pattern can bind the fields of a record in one line.

```scala
sealed trait Shape
case class Circle(radius: Double) extends Shape
case class Rectangle(width: Double, height: Double) extends Shape

def area(shape: Shape): Double = shape match {
  case Circle(r) => math.Pi * r * r
  case Rectangle(w, h) => w * h
}
```

The `sealed` trait restricts the subtypes to the same file, so the compiler knows every possible shape. When a new subtype appears, the compiler warns that the match is no longer exhaustive. That warning is the feature: a pipeline that handles every event type at compile time cannot meet an unhandled event at runtime. Add a new event type, and the compiler lists every match expression that needs a new branch. Without sealed traits, the same change fails silently at 2 AM with a `MatchError`.

## Operators and Guards

Another example of a case class is given below. The final results are based upon the given operator like addition, subtraction, multiplication, and division.

```scala
def executeOperation(x:Int ,y: Int ,operator: String) :Double = {
    operator match {
      case "+" => x+y
      case "-" => x-y
      case "*" => x*y
      case "/" => x.toDouble / y
      case _ => 0 //returns 0 if empty operator
    }
  }
```

Division needs care. The original code wrote `(x / y).toDouble`, which divides two integers first and converts the truncated result afterward, so 3 divided by 2 returns 1.0 instead of 1.5. The fix converts `x` to `Double` before dividing, so the division itself runs in floating point. Integer division inside a numeric pipeline is a silent data corruption bug: the code compiles, the tests pass on divisible numbers, and production data loses its fractions.

A guard adds a condition to a case. The pattern matches only when the guard holds, which keeps the logic in the match instead of nested inside the branch.

```scala
def describe(n: Int): String = n match {
  case x if x < 0 => "negative"
  case 0 => "zero"
  case x if x % 2 == 0 => "positive even"
  case _ => "positive odd"
}
```

## Matching on Lists and Options

Lists destructure by shape, which makes recursive processing natural.

```scala
(someList: List[T]) match {
 case Nil => ...   //Empty List
 case x:: Nil => //List with only one Element
 case List(x) => //Same as above
 case x :: xs => ... // a List with at least one element .x is bound to the head
 //xs is bound to the tail .xs could be Nil of Some other List.

 case 1 :: 2 :: cs => ... lists that start with 1 and then 2
 case (x, y) :: ps => //a list where head element is a pair
 case _ => ...  //Default case if none of the above matches
}
```

The `::` operator splits a list into its head and tail, and the pattern binds both. The literal patterns `1 :: 2 :: cs` match lists that start with 1 and then 2, binding the rest to `cs`. The tuple pattern `(x, y) :: ps` matches a list whose first element is a pair. Pattern order matters: the compiler tries cases top to bottom and takes the first match, so a broad pattern placed above a narrow one shadows it. The compiler warns about unreachable cases, and that warning deserves attention rather than suppression.

`Option` is the most common match target in production Scala. A value that may be absent arrives as `Some(value)` or `None`, and the match forces both branches to exist.

```scala
def displayName(user: Option[String]): String = user match {
  case Some(name) => name
  case None => "anonymous"
}
```

A match on `Option` replaces a null check with a compiler-enforced branch. The `None` case cannot be forgotten, because the match is exhaustive only when it is present. That is the same guarantee that sealed traits provide for event types: the compiler, not the on-call engineer, finds the missing case.

## Related Reading

- [Scala Tutorials](/blog/scala-tutorials/) — An index of Scala tutorials — basics like the Scala programming language, variables, functions and methods, and classes and objects, plus advanced…
- [Options in Scala](/blog/options-scala/) — What the Option data type is in Scala — Some and None — and how to use it with flatMap, pattern matching, and Map lookups to avoid…
- [Arithmetic Operators in Bash](/blog/arithmetic-operators-bash/) — The operators available in Bash scripts — arithmetic, assignment, bitwise, logical, and relational operators — with their descriptions and…
- [Understanding Scala Collections](/blog/understanding-scala-collections/) — The Scala collections framework — its base classes, the immutable and mutable collection types, List vs Array, tuples, and core operations like…
- [SQL LIKE Operator](/blog/sql-like/) — How the SQL LIKE operator works in the WHERE clause: pattern matching with the percent (%) and underscore (_) wildcards, the ESCAPE clause, case…

## Key Takeaways

- A case class models an immutable record with minimal ceremony. The compiler generates `equals`, `hashCode`, `toString`, and `copy`, and construction needs no `new`.
- Equality by value makes case classes safe in sets, maps, and Spark distinct operations, where identity-based equality would silently duplicate records.
- Pattern matching destructures values and branches on shape. It replaces multi-level if-else chains with a single expression that returns a value.
- A `sealed` trait lets the compiler check exhaustiveness, so adding a new event type produces a compile error at every match that needs a new branch.
- Convert operands to `Double` before dividing. Integer division truncates first and corrupts results silently.
- Match on `Option` instead of null-checking, so the compiler forces the missing-value case to be handled.

## Resources

- Scala Documentation — Case Classes — https://docs.scala-lang.org/tour/case-classes.html
- Scala Documentation — Pattern Matching — https://docs.scala-lang.org/tour/pattern-matching.html
- Scala Documentation — Sealed Classes — https://docs.scala-lang.org/tour/pattern-matching.html
- Programming in Scala by Martin Odersky, Lex Spoon, and Bill Venners — https://www.artima.com/pins1ed/
- Scala 3 Book — Pattern Matching — https://docs.scala-lang.org/scala3/book/control-structures.html

---

*Originally published on nitendratech.com on 2019-03-29, updated 2024-08-03.*
