---
title: "What are Java Variables?"
description: "What Java variables are, their three properties — memory location, data type, and name — how to declare and initialize them, and the class-level and method-level scopes, with a complete example."
pubDate: 2021-03-02
author: "nitendratech"
updatedDate: 2026-12-08
category: "Core Tech & Programming"
subcategory: "Java"
draft: false
tags: ["java", "programming", "tutorials"]
image: "/images/featured/java-variables.jpg"
imageAlt: "What are Java Variables?"
---

Variables in Java are a basic unit of storage that defines the type and scope of the variable. A variable has three properties.

- It occupies a memory location that stores the value.
- It has a data type that determines what kind of data the memory location holds.
- It has a name that refers to the memory location.

Variables in Java must be declared before they can be used. Use the following syntax to declare a variable.

```java
Data_Type Identifier [ =value] [,identifier [=value ] ...];
```

Here, a Data Type is one of Java's atomic [data types](/blog/data-types-variables-r/), a Class, or an interface. The identifier is the variable name. Variables are initialized with the equal sign and a value.

Declaring and initializing are two steps: you can declare `int count;` and assign later with `count = 0;`, or do both at once with `int count = 0;`. Java is statically typed, so an `int` variable can only ever hold integers — many mistakes that would only appear at runtime in a dynamically typed language are caught by the compiler instead.

## Primitive vs Reference Types

Java variables fall into two groups: primitive types hold a value directly — `byte`, `short`, `int`, `long`, `float`, `double`, `char`, and `boolean` — while reference types hold a pointer to an object stored elsewhere: `String`, arrays, and any class you define or import.

```java
int age = 30;              // primitive: the value 30 is stored in the variable
String name = "Nitendra";  // reference: the variable points to a String object
int[] scores = {90, 85, 92}; // reference: the variable points to an array object
```

This matters when you assign one variable to another: copying a primitive copies the value, so the two variables are independent afterwards, while copying a reference copies the pointer, so both point to the same object and a change through one is visible through the other.

```java
int a = 10;
int b = a;      // b gets its own copy of 10
b = 20;         // a is still 10

int[] first = {1, 2, 3};
int[] second = first;   // second points to the same array
second[0] = 99;         // first[0] is now 99 as well
```

Strings are reference types, but immutable: `toUpperCase()` does not change the original string, it returns a new one, so you need `name = name.toUpperCase();` to keep the result.

## Local, Instance, and Static (Class) Variables

Java has three kinds of variables, distinguished by where they are declared and how long they live.

**Local variables** are declared inside a method, constructor, or block. They exist only while that block runs, and only inside it, and must be assigned before use — the compiler refuses code that reads one first. They are the most common kind, and preferring them keeps code easy to reason about.

**Instance variables** (fields) are declared inside a class but outside any method. Each object gets its own copy, living as long as the object lives, with a default value if you do not initialize it: `0` for numbers, `false` for booleans, `null` for references.

**Static variables** (class variables) are declared with the `static` keyword. There is exactly one copy, shared by all objects of the class and belonging to the class itself — the right place for values shared across the class, such as a counter of created objects or a configuration value.

```java
public class Employee {
    String name;              // instance variable: each employee has their own
    int employeeId;           // instance variable
    static int totalEmployees = 0;  // static variable: shared by all employees

    public Employee(String name, int employeeId) {
        this.name = name;
        this.employeeId = employeeId;
        totalEmployees++;
    }
}
```

In the example below, `globalVariable` is a static variable shared by the whole class, `myName` is local to `methodScopeForVariable`, and the variables in `main` are local to `main`.

## Scope and Lifetime of Variable

In Java, variables have two scopes, defined by the levels below.

- Class
- Method

A variable defined in a method has no scope outside that method. One declared inside a block, such as an `if` body or a `for` loop, has an even narrower scope: it exists only within that block. That is why a loop variable declared in a `for` header cannot be used after the loop.

Consider the variables defined in the following example.

```java
package com.nitendratech.tutorials;
public class Variables {
  public static String globalVariable ="Hello World"; //Globally Defined Variable

  public static void methodScopeForVariable(){
    String myName="Nitendra Gautam"; //Variable defined Within the method
    System.out.println(myName);
    System.out.println(globalVariable);
  }
  public static void main(String[] args){
    int var1, var2, var3; // Declaring three variables var1,var2 and var3
    int variable1 = 22; // Declaring and Initializing one Variable
    int var4 = 3, var5, var6 = 5; // Declare var5 but initialize var4 and var6
    byte z = 22;
    double shoppingBill = 120.29;
    char characterValue = 'x'; // Variable characterValue has value of X
    String myWebsite ="nitendratech.com";

    methodScopeForVariable();
    System.out.println(globalVariable);
  }
}
```

Running this prints `Nitendra Gautam`, then `Hello World` from inside the method, then `Hello World` again from `main`. The method can see the static variable because static variables are visible throughout the class, while `myName` is invisible outside its method — printing it from `main` would not compile.

## Final Variables and Constants

`final` makes a variable assignable only once: a `final` local must be assigned exactly once before use, and a `final` field must be assigned in its declaration or in every constructor. Combined with `static`, `final` is how Java defines constants:

```java
public static final double PI = 3.14159;
public static final int MAX_RETRY_ATTEMPTS = 3;
```

By convention, constants use `UPPER_SNAKE_CASE`. Note that `final` on a reference only prevents reassigning the reference — it does not make the object immutable: a `final int[] scores = {1, 2, 3};` cannot point at a different array, but `scores[0] = 99;` is still legal.

## Default Values

Instance and static variables get default values if you do not initialize them. Local variables do not — the compiler forces you to initialize them first, which removes a class of bugs where code reads a variable that never got a value.

```java
public class Defaults {
    int count;          // 0
    boolean active;     // false
    double price;       // 0.0
    String label;       // null
    char grade;         // '\u0000' (the null character)
}
```

## Naming Conventions

Java naming conventions are not enforced by the compiler, but virtually every Java codebase follows them, so following them makes your code instantly readable.

- **Variables and methods:** `camelCase`, starting with a lowercase letter — `shoppingBill`, `totalEmployees`, `calculateTotal()`.
- **Classes and interfaces:** `PascalCase` — `Employee`, `ArrayList`, `Variables`.
- **Constants:** `UPPER_SNAKE_CASE` — `MAX_RETRY_ATTEMPTS`.
- **Packages:** all lowercase — `com.nitendratech.tutorials`.

## Variable Shadowing

Shadowing happens when a local variable or parameter has the same name as a field: the local name wins inside its scope, and the field becomes hidden. This is legal Java, but a common source of confusion.

```java
public class ShadowDemo {
    String name = "class field";

    public void setName(String name) {
        name = name;          // assigns the parameter to itself — the field is untouched!
        this.name = name;     // 'this' refers to the field; this is the correct version
    }
}
```

The line `name = name;` looks like it sets the field, but both sides refer to the parameter. Using `this.name` makes it explicit that you mean the field. Many teams avoid the problem by giving parameters and fields different names, or by relying on the IDE warning for self-assignment.

## Common Mistakes

**Using a variable before initialization.** Local variables have no default value, so this does not compile:

```java
int total;
System.out.println(total);  // compile error: variable total might not have been initialized
```

**Scope errors.** A variable declared inside a method, loop, or `if` block cannot be used outside it. If you need the value afterwards, declare it before the block and assign to it inside.

**Confusing `=` with `==`.** One equals sign assigns a value; two compare. Writing `if (active = true)` assigns `true` to `active`, so the condition is always true. The compiler catches this for booleans in some cases, but `if (count = 5)` is a compile error.

**Forgetting that references are shared.** Assigning one array or object variable to another does not copy the object. If you need an independent copy, make one with `Arrays.copyOf()` or a copy constructor.

## Related Reading

- [Difference between Abstract Class and Interfaces in Java](/blog/abstract-class-interfaces-java/) — The differences between abstract classes and interfaces in Java — method types, final and static variables, access modifiers, extends vs…
- [Difference between Overloading Vs Overriding in Java](/blog/overloading-overriding-java/) — The difference between method overloading and method overriding in Java — same method name with different parameters within one class, versus a…
- [What are Bash Variables?](/blog/bash-variables/) — Bash variables explained — the rules for creating them, and the three types: local variables, environment variables, and positional parameters,…
- [Scala Variables](/blog/scala-variables/) — What Scala variables are, the difference between mutable variables declared with var and immutable variables declared with val, and how Scala's…
- [Java Data Types](/blog/java-data-types/) — The data types in Java — the eight primitive types (byte, short, int, long, float, double, boolean, and char) with their sizes and ranges, and the…

## Key Takeaways

- A Java variable has a type, a name, and a memory location, and it must be declared before use.
- Primitive types store values directly; reference types store a pointer, so assigning one copies the reference, not the object.
- Local variables live inside a method or block and must be initialized before use; instance variables belong to each object; static variables are shared.
- `static final` defines a constant, written in `UPPER_SNAKE_CASE`; `final` on a reference prevents reassignment, not mutation.
- Watch out for shadowing — use `this.` for a field — and for reading an uninitialized local, using `=` instead of `==`, and assuming an assignment copies an object.

## Resources

- [Oracle Java Tutorials — Variables](https://docs.oracle.com/javase/tutorial/java/nutsandbolts/variables.html)
- [Java Language Specification — Chapter 4: Types, Values, and Variables](https://docs.oracle.com/javase/specs/jls/se21/html/jls-4.html)
- [Oracle Java Tutorials — Primitive Data Types](https://docs.oracle.com/javase/tutorial/java/nutsandbolts/datatypes.html)

---

*Originally published on nitendratech.com on 2021-03-02, updated 2022-06-05.*
