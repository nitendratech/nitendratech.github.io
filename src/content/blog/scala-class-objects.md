---
title: "Scala Class and Objects"
description: "What Scala classes and objects are — defining a class with constructors and members, the Scala object hierarchy (Any, AnyVal, AnyRef), and singleton companion objects with a Hello World example."
pubDate: 2019-01-21
author: "nitendratech"
updatedDate: 2026-12-08
category: "Core Tech & Programming"
subcategory: "Scala"
draft: false
tags: ["scala", "programming", "tutorials"]
image: "/images/featured/scala-class-objects.jpg"
imageAlt: "Scala Class and Objects"
---

A Scala class is a blueprint for creating objects. A class defines the state an object carries and the behavior it exposes, and every object created from the class follows that blueprint. Classes can contain methods, values, variables, types, objects, traits, and nested classes, collectively called members.

Classes matter in data engineering because Spark, Kafka, and most JVM data platforms are written in Scala or Java. A Spark job is a set of classes and objects, and a data engineer who reads Scala fluently debugs pipeline failures faster.

## Minimal Class Definition

The minimal class definition in Scala is the `class` keyword followed by an identifier. Class names start with a capital letter by convention.

```scala
class Person
val person1 = new Person
```

The `new` keyword creates an instance of the class. `Person` has a default constructor that takes no arguments, because no constructor is defined. The instance `person1` holds no state yet.

## Constructors and Members

A constructor runs when an instance is created. It initializes state and enforces invariants before the object is used anywhere.

```scala
//Defines a new MyClass with a Constructor
class NewClass(x:Int ,y: Int) {
  require(y > 0, "y must be positive") //precondition triggering an IllegalArgument if not Met

  def nb1 = x               //public method which is computed every time it is called
  def nb2 = y
  private def test(a:Int):Int= { a} //Private Method
  val nb3 = x+y   //Computed Only Once

  override def toString =
    x+","+y
}
val newClass = new NewClass(2,2)
println(newClass.nb1)
```

Three member kinds appear in this example, and the distinction between them decides how the class behaves at runtime. A `val` computes once and stores the result, so `nb3` evaluates `x + y` at construction time. A `def` computes on every call, so `nb1` re-evaluates its body each time it is read. A `var` allows reassignment after construction, which makes the object mutable.

Choose `val` for state that never changes after construction. Immutable state is the safer default in distributed systems: a `val` cannot be mutated by another thread, and an object built from `val` fields serializes predictably when Spark ships it to executors. Choose `def` for values derived from other state. Reserve `var` for state that genuinely changes, such as a counter inside a single-threaded accumulator, and keep it private.

The `require` call enforces a precondition. It throws an `IllegalArgumentException` when `y` is zero or negative, so an invalid object cannot exist. Fail fast at construction time: a pipeline that accepts bad configuration and fails three stages later wastes compute and produces a confusing stack trace.

The `private` modifier restricts access to the enclosing class. The `test` method is visible only inside `NewClass`. Encapsulation keeps the public surface small.

The `toString` method overrides the one inherited from `AnyRef`. It takes no arguments and returns a string value. The `override` keyword is mandatory in Scala when a method replaces an inherited implementation, and the compiler rejects the code when the parent method does not exist.

## Object Hierarchy in Scala

Every Scala type sits in a single hierarchy rooted at `Any`.

- `scala.Any` is the base type of all types. It defines methods such as `hashCode` and `toString` that subclasses can override.
- `scala.AnyVal` is the base type of all value types, such as `scala.Double`, `scala.Float`, and `scala.Int`. Value types hold their data directly and avoid object allocation in most cases.
- `scala.AnyRef` is the base type of all reference types. It is an alias of `java.lang.Object` and the supertype of `java.lang.String`, `scala.List`, and every user-defined class.
- `scala.Null` is a subtype of every `AnyRef`. `null` is the only instance of type `Null`, and it exists for Java interoperability.
- `scala.Nothing` is a subtype of every other type and has no instances. It is the return type of expressions that never return normally, such as a method that always throws an exception.

Avoid `null` in Scala code. `null` sits under every reference type, so the compiler cannot prove a value is non-null. Prefer `Option` instead: `Some(value)` states that a value exists, and `None` states that it does not, and the compiler forces every caller to handle both cases.

## Companion Objects in Scala

Scala has no `static` methods or variables. The same role belongs to a singleton object, called a companion object when it shares a name with a class. A companion object holds factory methods, constants, and implicit conversions for its class.

```scala
object HelloWorld {

def main(args:Array[String]){
println("Hello World")
}
}
```

An `object` declaration creates exactly one instance, initialized lazily on first access. The `HelloWorld` object above defines the `main` entry point, which is how a Scala application starts. The same pattern serves production code: an `object` holds the entry point of a Spark job, a set of constants, or a factory method that builds a configured client.

Place a companion object in the same file as its class. The object can access the private members of the class, and the class can access the private members of the object. That mutual access supports the factory pattern: the class constructor stays private, and the companion object exposes an `apply` method that validates arguments before constructing the instance.

A standalone `object` with no companion class works as a module: a namespace for related functions and values. Spark jobs use this pattern constantly, with one object per job holding the `main` method, the Spark session setup, and the transformation logic.

## Common Mistakes

Three mistakes recur in Scala classes written for data pipelines. The first is mutable shared state: a `var` in a companion object is visible to every thread in the JVM, and a Spark driver that mutates it while executors read it produces results that change between runs. Keep shared state immutable, or confine mutation to a single thread.

The second is a non-serializable field in a class used inside a Spark closure. Spark ships the enclosing object to executors, and a field that holds a database connection or a non-serializable client fails the job with a `NotSerializableException`. Mark such fields `@transient` and reconstruct them on the executor, or move them out of the closure entirely.

The third is a constructor that does too much work. A constructor that opens a network connection or reads a file makes the class hard to test and slow to instantiate. A constructor should validate arguments and assign fields. Move I/O into an explicit method that the caller invokes.

## Related Reading

- [Scala Tutorials](/blog/scala-tutorials/) — An index of Scala tutorials — basics like the Scala programming language, variables, functions and methods, and classes and objects, plus advanced…
- [Scala Functions and Methods](/blog/scala-functions/) — What Scala functions and methods are — defining a function, methods as members of an object, local functions, higher-order functions, and function…
- [Difference between Abstract Class and Interfaces in Java](/blog/abstract-class-interfaces-java/) — The differences between abstract classes and interfaces in Java — method types, final and static variables, access modifiers, extends vs…
- [Options in Scala](/blog/options-scala/) — What the Option data type is in Scala — Some and None — and how to use it with flatMap, pattern matching, and Map lookups to avoid…
- [What are Object-Oriented Programming concepts? OOP Explained](/blog/object-oriented-programming/) — What object-oriented programming is, its building blocks — class, object, field, and method — and its four pillars of abstraction, polymorphism,…
- [Difference between Overloading Vs Overriding in Java](/blog/overloading-overriding-java/) — The difference between method overloading and method overriding in Java — same method name with different parameters within one class, versus a…

## Key Takeaways

- A class is a blueprint for objects, and its constructor initializes state and enforces invariants before the object is used.
- A `val` computes once, a `def` computes on every call, and a `var` allows reassignment.
- `require` rejects invalid arguments at construction time, so bad configuration fails immediately instead of three pipeline stages later.
- Every Scala type descends from `Any`, split into `AnyVal` for primitives and `AnyRef` for heap objects, with `Null` and `Nothing` at the edges.
- A companion object replaces `static` members, holds factories and constants, and can access the private members of its class.
- Avoid `null` in Scala code and use `Option` so the compiler forces every caller to handle the missing-value case.

## Resources

- Scala Documentation — Classes — https://docs.scala-lang.org/tour/classes.html
- Scala Documentation — Singleton Objects — https://docs.scala-lang.org/tour/singleton-objects.html
- Scala Documentation — Unified Types — https://docs.scala-lang.org/tour/unified-types.html
- Scala Documentation — Pattern Matching — https://docs.scala-lang.org/tour/pattern-matching.html
- Programming in Scala by Martin Odersky, Lex Spoon, and Bill Venners — https://www.artima.com/pins1ed/

---

*Originally published on nitendratech.com on 2019-01-21, updated 2022-06-06.*
