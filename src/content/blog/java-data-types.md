---
title: "Java Data Types"
description: "The data types in Java — the eight primitive types (byte, short, int, long, float, double, boolean, and char) with their sizes and ranges, and the non-primitive reference types such as Strings, Arrays, Classes, and Interfaces."
pubDate: 2017-11-01
author: "nitendratech"
updatedDate: 2026-12-08
category: "Core Tech & Programming"
subcategory: "Java"
draft: false
tags: ["java", "programming", "tutorials"]
image: "/images/featured/java-data-types.jpg"
imageAlt: "Java Data Types"
---

Java is a statically typed and strongly typed language, which means that every variable and expression has a type that the compiler knows and checks. The compiler verifies that assignments, method arguments, and operations use compatible types before the program runs.

Java divides types into primitive types and reference types. Primitive types hold simple values directly. Reference types refer to objects, arrays, or other values that the runtime manages through a reference. Choosing the correct type affects memory use, numeric range, precision, and the operations that the compiler allows.

## Primitive Data Types

Primitive data types are predefined by the language and named by reserved keywords. Java has eight primitive types: byte, short, int, long, float, double, boolean, and char. The first four store signed integers, float and double store floating-point numbers, boolean stores a logical value, and char stores a UTF-16 code unit.

| Primitive Type | Size | Description |
| --- | --- | --- |
| byte | 8 bits | Signed integer from -128 to 127 |
| short | 16 bits | Signed integer from -32,768 to 32,767 |
| int | 32 bits | Signed integer from -2,147,483,648 to 2,147,483,647 |
| long | 64 bits | Signed integer from -9,223,372,036,854,775,808 to 9,223,372,036,854,775,807 |
| float | 32 bits | Single-precision IEEE 754 floating-point number |
| double | 64 bits | Double-precision IEEE 754 floating-point number |
| boolean | Not specified | Logical value that is either true or false |
| char | 16 bits | Unsigned UTF-16 code unit from 0 to 65,535 |

The Java Language Specification does not define a storage size for boolean values in the same way that it defines the numeric types. A runtime may represent a boolean field or array element with more than one bit. Developers should therefore avoid design decisions that depend on a boolean occupying exactly one bit.

## Integer Data Types

Java defines four signed integer types: byte, short, int, and long. Each type uses two's complement representation and stores positive values, negative values, and zero. Developers select a type that covers the expected range with room for intermediate calculations, because overflow wraps silently instead of throwing an exception.

### byte

The byte type is the smallest integer type. It is an 8-bit signed type with a range from -128 to 127. Developers use byte arrays for binary data from files and network streams, where each element represents one octet of data. A byte variable can also document that a value has a narrow range, although arithmetic on byte values promotes them to int before the operation.

```java
byte newNum = 100;
System.out.println(newNum); // Prints 100
```

### short

The short type is a 16-bit signed integer with a range from -32,768 to 32,767. It can save memory in large arrays when the value range is known and the saving matters. In ordinary application code, int usually provides a better balance of range and convenience because integer literals and arithmetic default to int.

```java
short shortNum = 200;
System.out.println(shortNum); // Prints 200
```

### int

The int type is the most widely used integer type in Java. It is a 32-bit signed integer, and developers commonly use it for counters, array indexes, loop variables, and general whole-number calculations. An integer literal without a suffix has type int, so code that assigns a literal outside the int range fails to compile.

```java
int num1 = 30;
int num2 = 40;
int total = num1 + num2;
System.out.println(total); // Prints 70
```

### long

The long type is a 64-bit signed integer for values that exceed the int range. Developers use it for large identifiers, file sizes, timestamps in milliseconds, and counts that can grow beyond two billion. A long literal ends with the letter L, and the uppercase form is clearer because a lowercase l resembles the digit one.

```java
long longNum = 990000000000000L;
System.out.println("Long Num: " + longNum); // Prints Long Num: 990000000000000
```

Overflow deserves explicit attention in data engineering code. Adding record counts, byte sizes, or monetary minor units in an int can exceed the range on a large data set even when tests pass on small samples. Using long for accumulators costs little and removes a failure mode that appears only at production scale.

## Floating-Point Data Types

Floating-point types store numbers with fractional parts, such as 1.23 or 3.14. Java provides float for single precision and double for double precision. Both types follow the IEEE 754 standard, which represents values in binary and therefore cannot represent many decimal fractions exactly.

### float

The float type uses 32 bits and provides roughly six to seven significant decimal digits of precision. It can reduce memory in large arrays of measurements when that precision is sufficient. A floating-point literal needs the suffix f to have type float, because an unsuffixed decimal literal has type double.

```java
float floatNum = 3.1415f;
System.out.println("Float Number: " + floatNum);
```

### double

The double type uses 64 bits and provides roughly fifteen significant decimal digits of precision. It is the default choice for scientific calculations, statistical work, and iterative computations that need more precision. Developers should still compare floating-point results with a tolerance rather than exact equality, because rounding can produce small differences.

```java
double doubleNum = 19.9863836399839412d;
System.out.println("Double Number: " + doubleNum); // Prints 19.98638363998394
```

Neither float nor double is suitable for exact decimal money calculations. Financial code should use an integer count of minor units or a decimal type such as BigDecimal with an explicit rounding policy. That choice prevents small binary rounding errors from accumulating into reconciliation differences.

## boolean

The boolean type stores a logical value with exactly two possible states: true and false. Java does not convert integers to boolean values, so a condition must produce a boolean result. This rule prevents a common class of mistakes in which an assignment or a numeric test silently acts as a condition.

```java
boolean isThisTrue = true;
boolean isThisFalse = false;

System.out.println(isThisTrue);
System.out.println(isThisFalse);
```

## char

The char type stores a single 16-bit UTF-16 code unit. A character literal uses single quotes, while a string literal uses double quotes. Many common characters fit in one char value, but characters outside the Basic Multilingual Plane require a surrogate pair of two char values. Code that processes international text should therefore handle Unicode code points rather than assuming that one char always equals one visible character.

```java
char nChar = 'n';
System.out.println("Char: " + nChar); // Prints n

char b = 66;
char g = 71;
System.out.println(b); // Prints B
System.out.println(g); // Prints G
```

## Non-Primitive Reference Types

Reference types are not primitive types. They include class types, interface types, and array types. A variable of a reference type holds a reference to an object or array, or it holds null when it refers to no object. Strings, arrays, classes, and interfaces fall into this category.

The String class represents a sequence of characters and receives special support from the language, including string literals and the concatenation operator. Strings are immutable, so operations that appear to modify a string create a new String object. That immutability makes strings safe to share between threads and suitable for use as map keys.

```java
String myName = "Nitendra Gautam";
System.out.println("My Name is: " + myName);
```

Wrapper classes such as Integer, Long, Double, Boolean, and Character represent primitive values as objects. They allow primitive values to appear in collections and generic types, but they add object overhead and can hold null. Autoboxing converts between a primitive and its wrapper automatically, and unboxing a null wrapper throws a NullPointerException. Performance-sensitive code should prefer primitive types in large arrays and tight loops.

## Related Reading

- [Most asked  Java Interview Questions](/blog/java-interview-questions/) — Core Java interview questions and answers covering what Java is, its features and platforms, primitive data types, OOP concepts including classes,…
- [Java Tutorials](/blog/java-tutorials/) — An index of Java tutorials — basics like the Java programming language, variables, and data types, plus advanced topics like JVM monitoring tools,…
- [Difference between Abstract Class and Interfaces in Java](/blog/abstract-class-interfaces-java/) — The differences between abstract classes and interfaces in Java — method types, final and static variables, access modifiers, extends vs…
- [What are Java Variables?](/blog/java-variables/) — What Java variables are, their three properties — memory location, data type, and name — how to declare and initialize them, and the class-level…
- [Difference between Overloading Vs Overriding in Java](/blog/overloading-overriding-java/) — The difference between method overloading and method overriding in Java — same method name with different parameters within one class, versus a…
- [Data Types and Variables in R](/blog/data-types-variables-r/) — An introduction to data types and variables in R, covering numeric, character, factor, and logical types, data structures, vectors, variable…

## Key Takeaways

- Java is statically and strongly typed, so the compiler checks type compatibility before the program runs.
- The eight primitive types are byte, short, int, long, float, double, boolean, and char.
- Integer selection must account for overflow, and long is the safer accumulator for large production data volumes.
- Float and double follow IEEE 754 and cannot represent many decimal fractions exactly, so exact money calculations need a decimal approach.
- The char type stores a UTF-16 code unit, and some Unicode characters require a surrogate pair.
- Reference types include classes, interfaces, and arrays, and their variables can hold null.

## Resources

- Oracle Java Tutorials, Primitive Data Types — https://docs.oracle.com/javase/tutorial/java/nutsandbolts/datatypes.html
- Java Language Specification, Chapter 4: Types, Values, and Variables — https://docs.oracle.com/javase/specs/jls/se25/html/jls-4.html
