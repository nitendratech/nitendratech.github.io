---
title: "What is Apache Maven ?"
description: "What Apache Maven is, why to use it for Java project builds and dependency management, its build lifecycle phases, and the POM concept with a sample pom.xml file."
pubDate: 2022-06-04
author: "nitendratech"
updatedDate: 2026-12-08
category: "Core Tech & Programming"
subcategory: "Build Tools"
draft: false
tags: ["java", "devops", "software-engineering"]
image: "/images/featured/apache-maven.jpg"
imageAlt: "What is Apache Maven ?"
---

Apache Maven is a build automation and project management tool used mainly for Java-based projects. It standardizes two jobs that every team otherwise reinvents: building the project and managing its dependencies. Instead of a hand-written build script that lists every compile and packaging step, the project declares what it is and what it needs in an XML file called `pom.xml`, and Maven works out how to build it. That declaration covers the project's identity, its external dependencies, its build configuration, and the plugins that perform the actual work.

## How Dependency Management Works

Maven identifies every library, and every project it builds, by coordinates: a `groupId`, an `artifactId`, and a `version`. When a project needs a library such as Jackson or Spring, it declares that artifact as a dependency in `pom.xml`. Maven then resolves the full dependency graph, because each declared dependency brings its own transitive dependencies, and downloads the required JAR files from a remote repository into a local repository cache, by default the `.m2` directory in the user's home folder. Later builds reuse the cache, so the same artifact is not downloaded repeatedly.

By default, Maven downloads from Maven Central, the public repository for open-source Java artifacts. Organizations commonly run a private repository manager in front of Central. The private repository caches public artifacts, hosts internal libraries that must never be published publicly, and gives the organization a control point for approving which libraries and versions may enter a build.

Dependencies also carry a scope, which controls when the dependency is available. The most common scopes are compile, the default, which is needed to compile and run the code; test, which is available only for test compilation and execution; provided, which the runtime environment supplies, such as a servlet container or a Spark installation that already ships its own libraries; and runtime, which is not needed to compile but is needed to execute. Scope mistakes are a frequent source of production failures in data platforms. Marking a library as compile when the cluster already provides a different version can produce classpath conflicts, while marking it provided when the runtime does not supply it produces a missing-class failure at execution time.

When two paths in the dependency graph require different versions of the same artifact, Maven applies its nearest-definition rule: the version closest to the project in the dependency tree wins, and if two versions are equally near, the first declaration wins. This rule is deterministic, but it is not always the version the team intended. A transitive upgrade deep in the graph can silently change behavior, which is why mature teams inspect the resolved tree rather than assuming the declared versions are the ones in use.

## Why Teams Use Maven

The practical advantages follow from standardization. Project setup is fast because the layout and lifecycle are already defined. The source distribution stays small because JAR files are pulled from a repository instead of being committed to source control. Maven places resolved dependencies on the compile, test, and runtime classpaths automatically, so developers do not maintain classpath entries by hand. A single command packages the project, and every developer and build server resolves the same declared dependencies from the same POM, which removes the class of failures caused by one machine having a different library version from another.

## The Build Lifecycle

Maven defines three built-in lifecycles: clean, which removes build output; default, which builds and deploys the project; and site, which generates project documentation. Each lifecycle is an ordered sequence of phases, and invoking a phase runs every phase before it in that sequence. The main phases of the default lifecycle, in execution order, include the following.

| Phase | Purpose |
| --- | --- |
| validate | Check that the project structure and configuration are correct |
| compile | Compile the main source code |
| test-compile | Compile the test source code |
| test | Run the unit tests |
| package | Package the compiled code into its distributable format, such as a JAR |
| verify | Run checks that confirm the package is valid and meets quality criteria |
| install | Install the package into the local repository for use by other local projects |
| deploy | Copy the final package to a remote repository for sharing |

Phases themselves do no work. Plugins bind goals to phases, and the goals perform the tasks: the compiler plugin compiles, the surefire plugin runs tests, and the jar plugin packages. This separation explains a common point of confusion. Running a later phase automatically runs the earlier ones, so packaging a project also compiles it and runs its tests unless tests are explicitly skipped.

## The Project Object Model

The Project Object Model, or POM, is the XML document that contains the project's configuration. It records the project's coordinates and descriptive information, its dependencies, the plugins and plugin configuration that define the build, properties that parameterize versions, and profiles that adjust the build for different environments. A compiler plugin entry, for example, specifies the Java language level used for compilation.

Large systems are divided into modules, each with its own POM, under a parent POM that aggregates them and shares configuration. A child POM inherits dependency versions, plugin versions, and properties from its parent, which keeps versions consistent across modules. Two sections support this. The dependency management section declares the versions that child modules will use when they declare a dependency, without adding the dependency itself. The plugin management section does the same for plugin versions and configuration. Centralizing versions in the parent is the standard defense against modules drifting onto incompatible library versions.

The following sample shows a small POM for a Java 8 project with one dependency and an explicit compiler plugin configuration.

```xml
<project xmlns="http://maven.apache.org/POM/4.0.0" xmlns:xsi="http://www.w3.org/2001/XMLSchema-instance" xsi:schemaLocation="http://maven.apache.org/POM/4.0.0 http://maven.apache.org/xsd/maven-4.0.0.xsd">
  <modelVersion>4.0.0</modelVersion>
  <groupId>com.nitendratech</groupId>
  <artifactId>sample-pom-project</artifactId>
  <version>0.0.1-SNAPSHOT</version>
  <dependencies>
		<dependency>
			<groupId>com.fasterxml.jackson.core</groupId>
			<artifactId>jackson-databind</artifactId>
			<version>2.4.0</version>
		</dependency>
	</dependencies>
  <build>
    <plugins>
      <plugin>
        <artifactId>maven-compiler-plugin</artifactId>
        <version>3.5.1</version>
        <configuration>
          <source>1.8</source>
          <target>1.8</target>
        </configuration>
      </plugin>
    </plugins>
  </build>
</project>
```

The version suffix in this sample carries meaning. A version ending in SNAPSHOT is a development version that Maven treats as mutable and may re-resolve from a repository, while a release version is treated as immutable once published. Production builds should depend on release versions, because a mutable dependency means the same source code can produce a different artifact on different days.

## Common Pitfalls in Practice

Several failure modes recur across teams. The first is unpinned plugin versions: if a plugin version is not declared, Maven resolves one from its defaults, and the build can change when Maven itself is upgraded. Pinning plugin versions, ideally in the parent POM, makes the build reproducible. The second is ignoring the dependency tree until a conflict appears in production; inspecting the resolved tree and excluding unwanted transitive dependencies is routine maintenance, not an emergency activity. The third is committing credentials or repository URLs that belong in the user-level settings file into the project POM, which leaks configuration across environments. The fourth is relying on a developer's local repository state, so that a build passes on one machine and fails on a clean build server; the Maven wrapper, which pins the Maven version for the project, and clean builds in continuous integration address this directly.

## Related Reading

- [Running Spring Boot Application from a Command Line](/blog/spring-boot-app-command-line/) — How to run a Spring Boot application from the command line with Maven — packaging it as a jar to launch with java -jar, or running it directly…
- [Atlassian Jira REST API](/blog/atlassian-jira-rest-api/) — The important Jira REST APIs and JQL for finding project and issue metadata — getting issue details, project details, project metadata, and custom…
- [What are Object-Oriented Programming concepts? OOP Explained](/blog/object-oriented-programming/) — What object-oriented programming is, its building blocks — class, object, field, and method — and its four pillars of abstraction, polymorphism,…
- [What is Retrieval-Augmented Generation (RAG)?](/blog/what-is-retrieval-augmented-generation/) — Retrieval-Augmented Generation connects a large language model to your own data, so it answers from current, trusted documents instead of only its…
- [What is Apache Pig? Architecture and Components](/blog/apache-pig/) — Apache Pig explained as legacy Hadoop technology — Pig Latin, its architecture and execution phases, why it declined, its current dormant status,…
- [Essential DevOps Interview Questions](/blog/dev-ops-interview-questions/) — Essential DevOps interview questions and answers — DevOps principles, CI/CD, cloud platforms, tools like Maven, Jenkins, and Puppet, configuration…

## Key Takeaways

- Maven standardizes Java builds through a declarative POM, a fixed lifecycle, and coordinate-based dependency resolution.
- Dependency scopes and the nearest-definition rule decide what actually reaches the classpath, so the resolved dependency tree deserves regular inspection.
- Parent POMs with dependency and plugin management keep versions consistent across modules.
- Reproducible builds require pinned plugin versions, release dependency versions, and clean builds outside a developer's local cache.

## Resources

- Apache Maven — https://maven.apache.org/
- Maven Introduction to the Build Lifecycle — https://maven.apache.org/guides/introduction/introduction-to-the-lifecycle.html
- Maven POM Reference — https://maven.apache.org/pom.html
- Maven Central Repository — https://central.sonatype.com/

---

