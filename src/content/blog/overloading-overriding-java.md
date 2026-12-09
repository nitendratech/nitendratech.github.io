---
title: "Difference between Overloading Vs Overriding in Java"
description: "The difference between method overloading and method overriding in Java — same method name with different parameters within one class, versus a child class providing its own implementation of a parent class method — with code examples."
pubDate: 2019-10-20
author: "nitendratech"
updatedDate: 2026-12-08
category: "Core Tech & Programming"
subcategory: "Java"
draft: false
tags: ["java", "programming", "tutorials"]
image: "/images/featured/overloading-overriding-java.jpg"
imageAlt: "Difference between Overloading Vs Overriding in Java"
---

This is one of the most common interview questions when applying for a [Java](/blog/java-programming-language/) developer position. Two methods can share the same name in Java, and the difference between the two ways that happens — overloading and overriding — is a question almost every Java interviewer asks. They sound similar, but they are different mechanisms with different rules, and mixing them up can cost marks in an interview. This post explains each one with a working example.

## Overloading

Overloading occurs when two or more methods in the same class have the same name but different parameters. The parameters can differ in number, in type, or in both. The return type alone is not enough to distinguish two methods — the parameter list must differ.

```java
public class Shape {

    public void drawCircle() {
        System.out.println("Drawing Circle");
    }

    // Overloaded method with a parameter
    public void drawCircle(int radius) {
        System.out.println("Drawing Circle With radius " + radius);
    }

    // Overloaded again: two parameters
    public void drawCircle(int radius, String color) {
        System.out.println("Drawing a " + color + " Circle With radius " + radius);
    }
}
```

The compiler decides which version to call based on the arguments you pass. `drawCircle()` calls the first version, `drawCircle(5)` calls the second, and `drawCircle(5, "red")` calls the third. This is decided at compile time, which is why overloading is sometimes called compile-time polymorphism. Overloading appears throughout the standard library: `System.out.println` has a version for `int`, one for `String`, one for `boolean`, and several more, all sharing the same name.

A few rules are worth remembering. Overloaded methods must differ in their parameter lists; changing only the return type is a compile error. Overloaded methods can also have different access modifiers and can declare different exceptions. And overloading applies to constructors too — a class can have several constructors with different parameters, which is how you get both `new ArrayList()` and `new ArrayList(100)`.

## Overriding

Overriding means that two methods have the same name and the same parameters, where one method is in a parent class and the other is in a child class. The child class provides its own implementation of a method that the parent class already provides. When you call the method on a child-class object, the child's version runs.

```java
class Shape {
    public void drawCircle() {
        System.out.println("Drawing Circle from Shape Class");
    }
}

class Circle extends Shape {

    @Override
    public void drawCircle() {
        System.out.println("Drawing Circle from Circle Class");
    }
}

public class OverridingTest {

    public static void main(String[] args) {
        Shape shape = new Circle();
        shape.drawCircle();
    }
}
```

The example above prints "Drawing Circle from Circle Class". That is the key point: the variable is declared as `Shape`, but the object is a `Circle`, and Java calls the method of the actual object at runtime. This is why overriding is sometimes called runtime polymorphism — the decision about which version runs is made while the program is executing, not when it is compiled.

The `@Override` annotation is not required, but you should always write it. It tells the compiler that you intend to override a parent method, and if you make a mistake — for example, misspelling the method name or getting a parameter type wrong — the compiler reports an error instead of silently creating a new, unrelated method. Without the annotation, a typo turns an override into an accidental overload, and the program compiles but behaves wrongly.

## Overloading vs Overriding at a Glance

| | Overloading | Overriding |
|---|---|---|
| Where | Same class | Parent class and child class |
| Method signature | Same name, different parameters | Same name, same parameters |
| Decided at | Compile time | Runtime |
| Return type | May differ | Must be the same, or a subtype (covariant return) |
| Access modifier | May differ | Cannot be more restrictive than the parent's |
| Inheritance needed | No | Yes |

A few more rules apply to overriding specifically. A `static` method cannot be overridden — a child class can only hide it. A `private` method cannot be overridden either, because the child class cannot see it. A `final` method cannot be overridden at all; the parent has declared that its implementation is the final word. And a child method cannot throw a broader checked exception than the parent method declares. These rules exist so that a child class can always be used wherever the parent is expected, which is the promise that makes polymorphism safe.

## Why This Matters in Real Code

Both mechanisms show up constantly in data engineering code, even if you do not think about them by name. Overloading is how a utility class offers one method name with several convenient forms — for example, a method that reads a file by path, by input stream, or by URL. Overriding is how frameworks work: Spark, Kafka, and Hadoop define base classes and interfaces with methods that you override to supply your own behavior, such as a custom partitioner or a deserializer. When a framework calls your method through a parent-class reference, overriding is what makes your code run.

In an interview, the short answer is usually enough: overloading is the same name with different parameters in the same class, decided at compile time; overriding is the same name with the same parameters in a child class, decided at runtime. Then give one example of each, as above, and mention the `@Override` annotation. That covers the question completely.

One overriding example worth knowing by name is `equals` and `hashCode`. Every Java class inherits them from `Object`, and the default `equals` only checks whether two references point to the same object. When you write a class that represents a value — an order, a customer, a configuration — you override `equals` so that two objects with the same field values count as equal, and you override `hashCode` to match, because collections such as `HashMap` rely on the two methods agreeing. Forgetting `hashCode` while overriding `equals` is a classic bug: the object works in a list but vanishes in a map.

## Related Reading

- [Difference between Abstract Class and Interfaces in Java](/blog/abstract-class-interfaces-java/) — The differences between abstract classes and interfaces in Java — method types, final and static variables, access modifiers, extends vs…
- [What are Java Variables?](/blog/java-variables/) — What Java variables are, their three properties — memory location, data type, and name — how to declare and initialize them, and the class-level…
- [Scala Class and Objects](/blog/scala-class-objects/) — What Scala classes and objects are — defining a class with constructors and members, the Scala object hierarchy (Any, AnyVal, AnyRef), and…
- [What are Object-Oriented Programming concepts? OOP Explained](/blog/object-oriented-programming/) — What object-oriented programming is, its building blocks — class, object, field, and method — and its four pillars of abstraction, polymorphism,…
- [Most asked  Java Interview Questions](/blog/java-interview-questions/) — Core Java interview questions and answers covering what Java is, its features and platforms, primitive data types, OOP concepts including classes,…

## Key Takeaways

- Overloading: same method name, different parameters, in the same class. The compiler picks the version based on the arguments. This is compile-time polymorphism.
- Overriding: same method name and parameters in a child class, replacing the parent's version. The version that runs is decided by the actual object at runtime. This is runtime polymorphism.
- Always write `@Override` when you override a method. It turns typos into compile errors instead of silent bugs.
- Overriding cannot make access more restrictive, cannot override `static`, `private`, or `final` methods, and cannot throw broader checked exceptions.
- Overloading needs no inheritance; overriding needs a parent-child relationship.

## Resources

- Oracle Java Tutorials: Polymorphism — https://docs.oracle.com/javase/tutorial/java/IandI/polymorphism.html
- Oracle Java Tutorials: Overriding and Hiding Methods — https://docs.oracle.com/javase/tutorial/java/IandI/override.html
- Java Language Specification: Method Overloading and Overriding — https://docs.oracle.com/javase/specs/

---

*Originally published on nitendratech.com on 2019-10-20, updated 2022-06-05.*
