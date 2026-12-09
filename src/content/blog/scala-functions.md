---
title: "Scala Functions and Methods"
description: "What Scala functions and methods are — defining a function, methods as members of an object, local functions, higher-order functions, and function literals, with code examples."
pubDate: 2018-05-16
author: "nitendratech"
updatedDate: 2026-12-08
category: "Core Tech & Programming"
subcategory: "Scala"
draft: false
tags: ["scala", "programming", "tutorials"]
image: "/images/featured/scala-functions.jpg"
imageAlt: "Scala Functions and Methods"
---

A [Scala](/blog/scala-programming-language/) function is a block of executable code that returns a value, which may itself be a function. In Scala, functions are first-class values: you can pass them as arguments, return them from other functions, and assign them to variables, just like numbers or strings. That single idea makes Scala's functional style possible.

```scala
// Add function in Scala which takes two parameters of type Int and returns Int
def add(value1: Int ,value2: Int ): Int = {
    val sum = value1 +value2;
    sum
}
```

We can write a concise form of the above code using Scala: when a function body is a single expression, the braces and the explicit return type can be dropped, and Scala infers the return type from the expression.

```scala
def add(value1: Int ,value2: Int) = value1 + value2
```

Scala functions do not use a `return` keyword in normal code: the value of the last expression in the body is the result. You can still write `return`, but idiomatic Scala leaves it out.

## Methods in Scala

Methods in Scala are functions that are members of an object, class, or trait, with access to all the fields of the object they belong to. Most code you write in Scala consists of methods: the `def` declarations inside an `object` or a `class`. A standalone function value, such as `(x: Int) => x + 1`, has a function type like `Int => Int`. The two are closely related but not the same: a method belongs to a type, while a function value can be stored in a variable and passed around.

```scala
object Calculator {
  def multiply(a: Int, b: Int): Int = a * b   // a method of Calculator

  val triple: Int => Int = (x: Int) => x * 3  // a function value stored in a val
}
```

## Local Functions

Local functions are defined inside another function. They can access the variables of the enclosing function, which makes them useful for helper logic that only matters in one place and needs the enclosing function's data.

```scala
def processOrders(prices: List[Double], taxRate: Double): Double = {
  def withTax(price: Double): Double = price * (1 + taxRate)

  prices.map(withTax).sum
}
```

## Named Arguments and Default Arguments

When calling a function, you can name the arguments, which makes calls with several parameters of the same type much easier to read. You can also give parameters default values, so callers pass only the ones they care about changing.

```scala
def greet(name: String, greeting: String = "Hello", punctuation: String = "!"): String = {
  s"$greeting, $name$punctuation"
}

greet("Nitendra")                              // Hello, Nitendra!
greet("Nitendra", punctuation = "?")           // Hello, Nitendra?
greet(name = "Nitendra", greeting = "Namaste") // Namaste, Nitendra!
```

Named arguments are especially valuable when a function takes several boolean or string parameters, where a bare call like `connect("localhost", 5432, true, false)` tells the reader nothing.

## Varargs: A Variable Number of Arguments

A parameter written as `Type*` accepts any number of arguments, which arrive inside the function as a `Seq`. This is how you write a `sum` that works with two numbers or twenty.

```scala
def sumAll(numbers: Int*): Int = numbers.sum

sumAll(1, 2, 3)          // 6
sumAll(10, 20)           // 30
sumAll()                 // 0

val values = List(4, 5, 6)
sumAll(values: _*)       // 15 — the ': _*' syntax expands a sequence into varargs
```

The `values: _*` syntax expands a sequence into varargs, and a varargs parameter must be the last parameter.

## Higher-order Functions

A Higher-order function takes another function as input, or returns one as its result. Higher-order functions are the backbone of Scala's collection library: `map`, `filter`, and `foldLeft` are all higher-order, and most day-to-day Scala code is built from them.

```scala
def encode(n: Int, f: (Int) => Long): Long = {
  val x = n * 10;
  f(x)
}


// sum() returns a function that takes two Integers and returns an Integer
  def sum(f: Int => Int): (Int, Int) => Int = {
    def sumF(a: Int, b: Int): Int = {
      f(a) + f(b)
    }
    sumF
  }

// Same as above.
// Its type is (Int => Int) => (Int, Int) => Int
  def sum(f: Int => Int)(a: Int, b: Int): Int = f(a) + f(b)

// Called like this
sum(x => x * x * x) // Anonymous function which does not have a name

sum(x => x * x * x)    // Same anonymous function with type inferred


def cube(x: Int) = x * x * x
sum(x => x * x * x)(1, 10) //Sum of cubes from 1 to 10

sum(cube)(1, 10) //Same as above
```

Note the two forms of `sum` above: the first takes `f` and returns a function of two integers; the second takes `f` and the integers in separate parameter lists and computes the result directly. The second form is the curried form, which enables partial application, covered below. The inner `sumF` applies `f` to both `a` and `b` before adding — that is what makes `sum(cube)(1, 10)` the sum of the cubes.

## Function Literal

A function literal is an unnamed or anonymous function in Scala code. It can be used in an application just like a string literal, passed as an input to a higher-order method or function, or assigned to a variable.

```scala
(x: Int) => {
              x + 100
             }
```

We can use a single line for a single statement.

```scala
 (x: Int) => x + 200
```

When the expected type is known, Scala infers the parameter types, so `x => x + 200` works wherever the context tells the compiler that `x` is an `Int`. For a single parameter, the parentheses can be dropped. The underscore is a further shorthand: `List(1, 2, 3).map(_ * 2)` means the same as `List(1, 2, 3).map(x => x * 2)`. Use it only for short, obvious expressions — for anything longer, a named parameter reads better.

## Recursion and Tail Recursion

A recursive function calls itself — the natural way to express repetition in functional code instead of a loop. The classic example is factorial:

```scala
def factorial(n: Int): Int = {
  if (n <= 1) 1
  else n * factorial(n - 1)
}
```

Plain recursion builds up a stack frame for every call, so `factorial(100000)` overflows the stack. Tail recursion fixes that: if the recursive call is the very last thing the function does, the compiler can rewrite it into a loop, reusing a single stack frame. The `@tailrec` annotation asks the compiler to verify the function really is tail-recursive, and compilation fails if it is not.

```scala
import scala.annotation.tailrec

@tailrec
def factorialTail(n: Int, acc: Int = 1): Int = {
  if (n <= 1) acc
  else factorialTail(n - 1, n * acc)
}
```

The accumulator parameter `acc` carries the running result along instead of leaving multiplication until after the recursive call returns. Rewriting a recursive function with an accumulator is the standard way to make it tail-recursive, and it works for list processing, tree traversal, and most recursive patterns.

## Partial Application and Currying

Currying means writing a function with multiple parameter lists, so you can supply the arguments one list at a time. Calling a curried function with only the first list returns a new function waiting for the rest. This is partial application, and it is how you specialize a general function.

```scala
def sumCurried(f: Int => Int)(a: Int, b: Int): Int = f(a) + f(b)

val sumOfCubes = sumCurried(x => x * x * x) _   // partially applied: waits for (a, b)
sumOfCubes(1, 10)   // sum of cubes from 1 to 10

val sumOfSquares = sumCurried(x => x * x) _
sumOfSquares(1, 5)  // 1 + 4 + 9 + 16 + 25 = 55
```

The underscore after `sumCurried(x => x * x * x)` tells the compiler to keep the partially applied function as a value instead of reporting missing arguments. Currying is also how Scala's own APIs work: `foldLeft` takes the initial value in one parameter list and the combining function in another.

## A Complete Runnable Example

Everything in this post comes together in one object you can compile and run: save it as `FunctionsDemo.scala`, compile with `scalac FunctionsDemo.scala`, and run with `scala FunctionsDemo`.

```scala
import scala.annotation.tailrec

object FunctionsDemo {

  def add(a: Int, b: Int): Int = a + b

  def greet(name: String, greeting: String = "Hello"): String = s"$greeting, $name!"

  def sumAll(numbers: Int*): Int = numbers.sum

  def sumCurried(f: Int => Int)(a: Int, b: Int): Int = f(a) + f(b)

  def cube(x: Int): Int = x * x * x

  @tailrec
  def factorial(n: Int, acc: Int = 1): Int = {
    if (n <= 1) acc
    else factorial(n - 1, n * acc)
  }

  def main(args: Array[String]): Unit = {
    println(add(3, 4))                        // 7
    println(greet("Nitendra"))                // Hello, Nitendra!
    println(greet("Nitendra", "Namaste"))     // Namaste, Nitendra!
    println(sumAll(1, 2, 3, 4))               // 10
    println(sumCurried(cube)(1, 10))          // 3025
    println(List(1, 2, 3).map(x => x * 2))    // List(2, 4, 6)
    println(List(1, 2, 3, 4).filter(_ % 2 == 0)) // List(2, 4)
    println(factorial(5))                     // 120
  }
}
```

The sum of the cubes from 1 to 10 is 3025, and `factorial(5)` is 120. Run the example to verify these results.

## Common Mistakes

**Writing recursion without an accumulator.** A recursive function whose recursive call is not in tail position overflows the stack on large inputs. Add `@tailrec` and an accumulator parameter, and let the compiler prove the function safe.

**Mixing up the two `sum` forms.** `sum(f)` returns a function of two integers; `sum(f)(a, b)` computes the result. Calling the first form and expecting a number is a type error the compiler catches, but it is confusing until you see the difference.

## Related Reading

- [Scala Tutorials](/blog/scala-tutorials/) — An index of Scala tutorials — basics like the Scala programming language, variables, functions and methods, and classes and objects, plus advanced…
- [Scala Class and Objects](/blog/scala-class-objects/) — What Scala classes and objects are — defining a class with constructors and members, the Scala object hierarchy (Any, AnyVal, AnyRef), and…
- [Functions in Bash Script](/blog/functions-bash-script/) — How to create and use functions in a Bash script — the two definition syntax forms, a simple helloWorld function, and functions that take parameters.
- [User-Defined Aggregate Functions(UDAF) Using Apache Spark](/blog/udaf-apache-spark/) — How to implement a User-Defined Aggregate Function (UDAF) in Apache Spark with Scala — the methods to override, supported data types, and a food…
- [Aggregate and Scalar Functions in Database](/blog/aggregate-scalar-functions-database/) — Aggregate functions operate on a set of values and return a single aggregated value, while scalar functions return a single value based on the…

## Key Takeaways

- A Scala function is a first-class value: pass it as an argument, return it from another function, or assign it to a variable.
- Methods belong to an object, class, or trait; function literals are anonymous values, and the last expression is the result.
- Named and default arguments make multi-parameter calls readable; varargs (`Type*`) accept any number of arguments.
- Higher-order functions take or return other functions; `map`, `filter`, and `foldLeft` are the ones you will use most.
- Currying with multiple parameter lists enables partial application, and `@tailrec` with an accumulator turns recursion into a safe loop.

## Resources

- [Scala Documentation — Tour of Scala: Functions](https://docs.scala-lang.org/tour/tour-of-scala.html)
- [Scala Documentation — Higher-Order Functions](https://docs.scala-lang.org/tour/higher-order-functions.html)
- [Scala Documentation — Multiple Parameter Lists (Currying)](https://docs.scala-lang.org/tour/multiple-parameter-lists.html)
- [Programming in Scala, 5th Edition (Odersky, Spoon, Venners)](https://www.artima.com/pins1ed/)

---

*Originally published on nitendratech.com on 2018-05-16, updated 2024-02-19.*
