---
title: "Difference between Abstract Class and Interfaces in Java"
description: "The differences between abstract classes and interfaces in Java — method types, final and static variables, access modifiers, extends vs implements keywords, implementation, and multiple inheritance."
pubDate: 2019-10-13
author: "nitendratech"
updatedDate: 2026-12-08
category: "Core Tech & Programming"
subcategory: "Java"
draft: false
tags: ["java", "programming", "tutorials"]
image: "/images/featured/abstract-class-interfaces-java.jpg"
imageAlt: "Difference between Abstract Class and Interfaces in Java"
---

An abstract class is a [Java](/blog/java-programming-language/) class that has one or more abstract methods — methods declared without a body. It cannot be instantiated on its own, and it defines a contract that all of its subclasses must follow. An interface, by contrast, is a pure contract: it declares what a class can do without saying how it does it.

Every Java developer meets this question in interviews and in real design work. The two look similar — both declare methods without implementing them — but they solve different problems, and the wrong choice produces class hierarchies that are painful to change. This post explains what each one is, how they differ, and how to decide.

## What Is an Abstract Class?

An abstract class is declared with the `abstract` keyword. It can contain abstract methods (no body), concrete methods, fields, constructors, and static methods — everything a normal class can, except that it cannot be instantiated directly. You create objects only from its concrete subclasses.

```java
abstract class Vehicle {
    protected String model;

    Vehicle(String model) {
        this.model = model;
    }

    // Abstract method: every vehicle must define how it starts.
    abstract void start();

    // Concrete method: shared by all vehicles.
    void stop() {
        System.out.println(model + " has stopped.");
    }
}

class Car extends Vehicle {
    Car(String model) {
        super(model);
    }

    @Override
    void start() {
        System.out.println(model + " engine started.");
    }
}
```

Abstract classes are useful when several related classes share code and state. The shared fields and concrete methods live in one place, and each subclass fills in only the parts that differ. A subclass uses the `extends` keyword, and a class can extend exactly one abstract class — Java does not allow multiple inheritance of classes.

A subclass must implement all abstract methods unless it is itself abstract. The compiler enforces this, so the contract is checked at compile time, not discovered at runtime.

## What Is an Interface?

An interface is a reference type that defines a set of methods a class promises to implement. A class uses the `implements` keyword, and unlike `extends`, a class can implement as many interfaces as it needs. That is how Java gets the benefits of multiple inheritance of type without the ambiguity of multiple inheritance of implementation.

```java
interface Drivable {
    void drive();
    default void honk() {
        System.out.println("Beep!");
    }
}

class Car implements Drivable {
    @Override
    public void drive() {
        System.out.println("Driving the car.");
    }
}
```

Historically, interfaces could only declare abstract methods and constants. Java 8 added default methods (with a body, so existing implementations do not break when a method is added) and static methods, and Java 9 added private methods for sharing code between default methods. Their purpose has not changed: they describe a capability, not an implementation. An interface with exactly one abstract method is a functional interface, implementable with a lambda expression — `Runnable`, `Comparator`, and `Function` are all examples.

## Abstract classes vs. Interfaces

The table compares the two on every dimension that affects a design decision.

| Field | Abstract Class | Interface |
| --- | --- | --- |
| Method Type | Abstract, non-abstract, default, and static methods | Abstract, default, static, and (since Java 9) private methods |
| Final Variable | Final and non-final variables | Variables are final by default |
| Variable Type | Final, non-final, static, and non-static variables | Only static and final variables (constants) |
| Access Modifiers | Class members can be private, protected, or public | All members are public by default |
| Keywords | An abstract class is extended using the keyword `extends` | An interface is implemented using the keyword `implements` |
| Implementation | An abstract class can provide the implementation of an interface | An interface cannot provide the implementation of an abstract class |
| Multiple Implementation | An abstract class can extend one class and implement multiple interfaces | An interface can extend multiple interfaces |
| Instantiation | Cannot be instantiated | Cannot be instantiated |
| Constructor | Can have constructors | Cannot have constructors |
| State | Can hold instance state (fields) | Cannot hold instance state |

Two details in the table reflect how Java has changed. First, interfaces are no longer limited to abstract methods: since Java 8 they can carry default and static methods, and since Java 9 private methods too. Second, an interface can extend more than one interface.

## When to Use an Abstract Class

Choose an abstract class when the classes you are modelling are genuinely related and share code or state. A classic example is a data pipeline framework where every job needs the same logging, retry, and metrics setup but a different `run` step: the shared setup lives in the abstract base class, and each job implements `run`. Other good fits are template-method designs, where the base class defines the skeleton of an algorithm and subclasses fill in the steps, and any situation where you need non-static fields or constructors shared across subclasses.

Abstract classes also make an API easier to evolve: adding a concrete method does not break existing subclasses, while adding an abstract method does.

## When to Use an Interface

Choose an interface when you are describing a capability that unrelated classes can share. A `Serializable`, `Comparable`, or `Closeable` type says nothing about what the class is — it says what the class can do. Unrelated classes such as a file writer and a network socket can both be `Closeable`, and client code can treat them uniformly.

Interfaces are also the right choice when a class must play more than one role, since a class can implement several interfaces but extend only one class, and when you are designing a public API that other teams will implement — implementers depend only on the methods they must provide, not on your internal state. A practical guideline is to start with an interface when defining a contract, and to reach for an abstract class when code is duplicated across implementations. You can combine the two — define the interface, then provide an abstract class with the common behaviour, as the Java Collections Framework does with `List` and `AbstractList`.

## Common Mistakes

One common mistake is trying to instantiate an abstract class or an interface directly, which the compiler rejects. Another is putting constants in an interface to share them across classes — the constant interface anti-pattern — which pollutes the public API of every implementing class; prefer a final utility class or an enum for shared constants. An abstract class can implement an interface without implementing all of its methods — its subclasses inherit the rest — but an interface can never provide the implementation of a class.

## Related Reading

- [Java Tutorials](/blog/java-tutorials/) — An index of Java tutorials — basics like the Java programming language, variables, and data types, plus advanced topics like JVM monitoring tools,…
- [Difference between Overloading Vs Overriding in Java](/blog/overloading-overriding-java/) — The difference between method overloading and method overriding in Java — same method name with different parameters within one class, versus a…
- [What are Java Variables?](/blog/java-variables/) — What Java variables are, their three properties — memory location, data type, and name — how to declare and initialize them, and the class-level…
- [Scala Class and Objects](/blog/scala-class-objects/) — What Scala classes and objects are — defining a class with constructors and members, the Scala object hierarchy (Any, AnyVal, AnyRef), and…
- [Most asked  Java Interview Questions](/blog/java-interview-questions/) — Core Java interview questions and answers covering what Java is, its features and platforms, primitive data types, OOP concepts including classes,…

## Key Takeaways

- An abstract class can hold state, constructors, and concrete methods; an interface defines a contract and cannot hold instance state.
- A class extends exactly one class but can implement many interfaces.
- Since Java 8, interfaces can have default and static methods, and since Java 9 they can also have private methods.
- Use an abstract class when related classes share code and state; use an interface when unrelated classes share a capability.
- Both approaches can be combined by defining an interface for the contract and an abstract class for the shared implementation.
- Never use an interface just to share constants — use a final class or an enum instead.

## Resources

- Oracle Java Tutorials — Abstract Methods and Classes — https://docs.oracle.com/javase/tutorial/java/IandI/abstract.html
- Oracle Java Tutorials — Interfaces — https://docs.oracle.com/javase/tutorial/java/IandI/createinterface.html
- Java Language Specification, Classes and Interfaces — https://docs.oracle.com/javase/specs/jls/se17/html/jls-8.html
- Effective Java, 3rd Edition, by Joshua Bloch — Items 20–22 (prefer interfaces to abstract classes, design interfaces for posterity)

---

*Originally published on nitendratech.com on 2019-10-13, updated 2022-06-05.*
