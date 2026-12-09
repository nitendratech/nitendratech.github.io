---
title: "JVM Monitoring tools"
description: "The tools JDK 8 provides for monitoring and diagnosing running JVM and Java applications — Java Mission Control, jcmd, Java VisualVM, JConsole, and utilities such as jps, jmap, jstat, jstack, visualgc, and jstatd."
pubDate: 2020-03-22
author: "nitendratech"
updatedDate: 2026-12-08
category: "Core Tech & Programming"
subcategory: "Java"
draft: false
tags: ["java", "programming", "tutorials"]
image: "/images/featured/jvm-monitoring-tools.jpg"
imageAlt: "JVM Monitoring tools"
---

Every production [Java](/blog/java-programming-language/) system eventually raises the same questions. Why is the heap growing? Which threads are blocked? Is garbage collection pausing the application, or is the application simply waiting on a database? The Java Development Kit answers those questions with a set of monitoring and diagnostic tools that attach to a running Java Virtual Machine and report what it is doing internally.

This post describes the toolset as documented for JDK 8, which is the release that brought Java Mission Control, Java Flight Recorder, and the jcmd utility into the standard Oracle JDK distribution. Some of these tools have since changed status in later releases, and those changes are noted where they affect a decision today. The underlying diagnostic workflow, however, has remained stable: identify the process, observe its memory and garbage collection behavior, inspect its threads, and capture a recording or dump when the problem needs deeper analysis.

## Start With the Process: jps

Before diagnosing anything, confirm which Java processes are running and what their process identifiers are. The jps utility lists the instrumented HotSpot virtual machines on the target system. It is especially useful when the virtual machine was started through the JNI Invocation API rather than the java launcher, because such processes may not be obvious from a plain process listing. In container and service environments, jps also confirms quickly whether the application that should be running is the application that is actually running, and whether an unexpected second process is competing for memory on the same host.

## The Unified Diagnostic Interface: jcmd

The jcmd utility sends diagnostic commands to a running JVM. A single tool can request thread dumps, heap information, garbage collection details, system properties, and virtual machine flags, and it controls Java Flight Recorder sessions. Oracle's JDK 8 documentation recommends jcmd in place of the older single-purpose tools such as jstack, jinfo, and jmap, because jcmd routes requests through the JVM's diagnostic command framework with lower overhead and a consistent interface.

```bash
jps -l
jcmd <pid> help
jcmd <pid> Thread.print
jcmd <pid> GC.heap_info
jcmd <pid> VM.flags
```

## Recording What Happened: Java Flight Recorder and Mission Control

Java Flight Recorder, or JFR, is a low-overhead event recording framework built into the HotSpot JVM. It captures events such as garbage collections, thread activity, lock contention, file and network I/O, and method profiling samples into a recording file. Because the overhead is designed to be small enough for production use, teams can run recordings continuously or start one when a problem appears, then analyze the result afterward instead of trying to reproduce the fault under a debugger.

Java Mission Control, or JMC, is the graphical analysis suite for those recordings. It presents the recorded events as timelines, tables, and charts so an engineer can correlate a latency spike with a garbage collection pause, a burst of allocations, or threads waiting on the same monitor. JMC also provides live monitoring of a running JVM through Java Management Extensions. The pairing is the important idea: JFR collects trustworthy evidence in production, and JMC turns that evidence into a diagnosis.

## Live Visual Monitoring: VisualVM and JConsole

Java VisualVM provides a visual interface for viewing detailed information about applications running on a JVM. It displays heap and CPU usage over time, lists threads and their states, and supports heap dump analysis and profiling of local applications. For a developer reproducing a memory leak on a workstation, VisualVM's ability to compare heap snapshots and trace which objects retain the most memory is often the fastest route to the leaking collection or cache.

JConsole is the older, simpler monitoring tool built on Java Management Extensions, or JMX. It uses the JVM's built-in JMX instrumentation to show memory pools, thread counts, class loading, and garbage collection activity, and it exposes MBeans so operators can inspect and adjust manageable attributes of the application itself. JConsole remains useful when an application deliberately publishes operational data through JMX and the team needs a generic client to read it.

## Memory and Garbage Collection: jstat, jmap, and visualgc

The jstat utility reports performance and resource consumption statistics from the JVM's built-in instrumentation, with particular strength in heap sizing and garbage collection behavior. Sampling jstat at intervals shows how the young and old generations fill, how often collections run, and how much time they consume. That time series distinguishes a healthy heap that collects and recovers from a leaking heap whose occupancy after each full collection keeps rising. Few diagnostic signals are as decisive, and jstat obtains it without stopping the application.

The jmap utility provides memory map information, including a heap histogram that counts instances and bytes by class, and it can produce a heap dump for offline analysis. A histogram answers the question of what is filling the heap; a full dump, examined in a tool such as VisualVM or Eclipse Memory Analyzer, answers why those objects are still reachable. Heap dumps can be large and capturing one can pause the application, so on a production system the decision to take a dump should weigh the value of the evidence against the disruption, and the dump file itself must be handled as sensitive data because it contains whatever the application held in memory.

## Threads and Deadlocks: jstack

The jstack utility obtains Java and native stack traces from a Java process, and on Linux and Solaris it can also read them from a core file or a remote debug server. A single thread dump shows where every thread is at one instant. Several dumps taken seconds apart show whether threads are progressing or stuck in the same place, which separates a slow dependency from a true deadlock. When threads wait on monitors, the dump names the lock and its owner, turning a vague report that the application has hung into a specific contention point in the code.

## Remote Monitoring: jstatd and JMX

The jstatd daemon is a Remote Method Invocation server that lets remote tools attach to instrumented JVMs on a host; it belongs to the experimental jvmstat family. Monitoring interfaces reveal internal details, and JMX can permit management operations, so neither should be exposed on an untrusted network. Prefer exported metrics, on-demand flight recordings, and controlled shell access.

## A Practical Diagnostic Sequence

During an incident, work from the cheapest evidence to the most disruptive. Confirm the process with jps. Sample garbage collection with jstat to see whether memory behavior is abnormal. Take thread dumps with jcmd or jstack, spaced a few seconds apart, to see whether work is progressing. Start or retrieve a flight recording for timeline evidence. Reserve heap dumps for cases where the histogram or recording shows genuine retention, and record the exact JDK version and flags alongside every artifact. That sequence resolves most JVM incidents without attaching a profiler to a production process that is already under stress.

## Related Reading

- [Java Tutorials](/blog/java-tutorials/) — An index of Java tutorials — basics like the Java programming language, variables, and data types, plus advanced topics like JVM monitoring tools,…
- [How to Set Up Proxy in JVM-based Applications?](/blog/proxy-jvm-based-applications/) — How to set up a proxy in Java and Scala applications using system properties, and how to exclude single or multiple URLs from the proxy with the…
- [Linux Admin Commands](/blog/linux-admin-commands/) — Important Linux admin commands for monitoring processes and memory — listing processes with ps, checking uptime, killing processes, monitoring…
- [HashTable vs HashMap in Java](/blog/hashtable-hashmap-java/) — The key differences between Hashtable and HashMap in Java — synchronization, null keys and values, and insertion order — and why ConcurrentHashMap…
- [Difference between Abstract Class and Interfaces in Java](/blog/abstract-class-interfaces-java/) — The differences between abstract classes and interfaces in Java — method types, final and static variables, access modifiers, extends vs…

## Key Takeaways

- jcmd is the preferred entry point for diagnostics on a running JVM, covering thread dumps, heap information, flags, and flight recordings with low overhead.
- Java Flight Recorder collects production evidence at low cost, and Java Mission Control analyzes it; both are available in modern OpenJDK builds.
- jstat distinguishes a healthy heap from a leaking one, jmap identifies what fills the heap, and jstack shows whether threads are progressing or stuck.
- VisualVM is now a standalone tool rather than part of the JDK, and visualgc and jstatd are experimental utilities, not core production tooling.
- Capture evidence before restarting a misbehaving process, and treat heap dumps as sensitive data.

## Resources

- Oracle JDK 8 Troubleshooting Guide: Monitoring Tools — https://docs.oracle.com/javase/8/docs/technotes/guides/troubleshoot/tooldescr025.html
- Oracle JDK 8 Tools Reference — https://docs.oracle.com/javase/8/docs/technotes/tools/
- OpenJDK Java Flight Recorder — https://openjdk.org/projects/jdk/jfr/
- VisualVM — https://visualvm.github.io/
- Eclipse Memory Analyzer — https://eclipse.dev/mat/

---

