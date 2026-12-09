---
title: "How to Set Up Proxy in JVM-based Applications?"
description: "How to set up a proxy in Java and Scala applications using system properties, and how to exclude single or multiple URLs from the proxy with the http.nonProxyHosts property."
pubDate: 2021-04-25
author: "nitendratech"
updatedDate: 2026-12-08
category: "Core Tech & Programming"
subcategory: "Java"
draft: false
tags: ["java", "programming", "tutorials"]
image: "/images/featured/proxy-jvm-based-applications.jpg"
imageAlt: "How to Set Up Proxy in JVM-based Applications?"
---

A proxy server, also called an application-level gateway, sits between a local network and a larger network such as the internet. Instead of connecting directly to an external host, an application sends its request to the proxy, and the proxy makes the connection on its behalf. Organizations use proxies to control outbound traffic, enforce security policy, cache content, and monitor access to outside resources.

This setup matters for JVM-based applications because production networks rarely allow unrestricted outbound access. A [Java](/blog/java-programming-language/) or Scala service running behind a corporate firewall often reaches external APIs, package repositories, and cloud endpoints only through an approved proxy. At the same time, internal services on the same network usually must bypass that proxy and connect directly. Configuring both paths correctly is a routine but important part of deploying data pipelines, ingestion jobs, and microservices in enterprise environments.

## How Proxy Configuration Works in the JVM

The JVM reads proxy settings from system properties. The standard networking classes, including the URL connection classes and the default proxy selector, consult these properties when they open a connection. You can pass the properties as command-line flags when the JVM starts, or you can set them in code before the application makes its first network call.

Setting the properties on the command line is the cleaner option for production. It keeps environment-specific values such as host names and ports out of the compiled artifact, so the same build can run in development, test, and production with different network rules. Operations teams can change the proxy without a code change or a rebuild.

```bash
java -Dhttps.proxyHost=proxy1.example.com \
     -Dhttps.proxyPort=8080 \
     -Dhttp.proxyHost=proxy1.example.com \
     -Dhttp.proxyPort=8080 \
     -Dhttp.nonProxyHosts="localhost|*.internal.example.com" \
     -jar application.jar
```

The host and port values in this example are placeholders. Replace them with the proxy address your network team provides for your environment. Note that the port must be a number, and the host must be a host name or address, not a full URL with a scheme or a path.

## The System Properties That Matter

The JVM defines separate properties for HTTP and HTTPS traffic. Setting only one set leaves the other protocol connecting directly, which is a common reason a configuration appears to work in one test and fail in another.

| Property | Purpose |
| --- | --- |
| `http.proxyHost` | Proxy host for HTTP requests |
| `http.proxyPort` | Proxy port for HTTP requests |
| `https.proxyHost` | Proxy host for HTTPS requests |
| `https.proxyPort` | Proxy port for HTTPS requests |
| `http.nonProxyHosts` | Hosts that bypass the proxy |
| `socksProxyHost` | Host for a SOCKS proxy, if used |
| `socksProxyPort` | Port for a SOCKS proxy, if used |

For HTTPS, the client normally asks the proxy to open a tunnel to the target host using the HTTP CONNECT method, and then runs TLS through that tunnel. The proxy forwards encrypted traffic without reading the request body. If your organization inspects TLS traffic at the proxy, the JVM trust store must also contain the inspection certificate authority, or connections will fail certificate validation even though the proxy settings are correct.

## Setting the Proxy in Code

Sometimes an application must set the proxy itself, for example when a framework launches the JVM and you cannot control the command line. In that case, set the system properties once, early in startup, before any HTTP client is created.

```java
import java.util.Properties;

public class ProxyUtility {

    public static void configureProxy() {
        Properties properties = System.getProperties();
        properties.setProperty("https.proxyHost", "proxy1.example.com");
        properties.setProperty("https.proxyPort", "8080");
        properties.setProperty("http.proxyHost", "proxy1.example.com");
        properties.setProperty("http.proxyPort", "8080");
        properties.setProperty(
            "http.nonProxyHosts", "localhost|*.internal.example.com");
    }
}
```

Call this method once when the application starts. Changing system properties after clients have already opened connections or cached a proxy selector produces inconsistent behavior, because some components read the values once and keep them. Treat proxy configuration as startup configuration, not as a runtime switch.

The same approach works in Scala, because Scala runs on the JVM and uses the same system properties.

```scala
object ProxyUtility {

  def configureProxy(): Unit = {
    val properties = System.getProperties
    properties.setProperty("https.proxyHost", "proxy1.example.com")
    properties.setProperty("https.proxyPort", "8080")
    properties.setProperty("http.proxyHost", "proxy1.example.com")
    properties.setProperty("http.proxyPort", "8080")
    properties.setProperty(
      "http.nonProxyHosts", "localhost|*.internal.example.com")
  }
}
```

## Excluding Hosts with nonProxyHosts

Not every destination should go through the proxy. Internal services, metadata endpoints, and hosts on the local network normally require a direct connection. The `http.nonProxyHosts` property lists the hosts that bypass the proxy. Separate multiple entries with the pipe character, and use an asterisk as a wildcard at the start or end of a pattern.

```java
properties.setProperty(
    "http.nonProxyHosts", "localhost|*.internal.example.com|10.*");
```

Entries are host patterns, not URLs. Do not include the scheme, the port, or a path. A value such as `https://www.example.com/path` will never match a host name, so the exclusion silently does nothing. Wildcards deserve care as well. A pattern that is too broad can send external traffic around the proxy and violate network policy, while a pattern that is too narrow sends internal traffic to the proxy, where it usually fails because the proxy cannot resolve internal names.

In data engineering workloads, the bypass list typically covers the services the job talks to inside the network. That list can include the cluster manager, the metastore, internal object storage endpoints, and database hosts reached over HTTP-based interfaces. Review the list whenever the job moves to a new environment, because internal domain names differ between networks.

## When System Properties Are Not Enough

System properties only help components that read them. The JDK networking classes and the default proxy selector honor them, and the Java HTTP client uses the system default proxy selector unless you configure a different one. Third-party HTTP libraries vary. Some read system properties only when you explicitly enable that behavior in their builder, and others require you to pass a proxy object directly. Always check the documentation of the library your code actually uses instead of assuming the JVM properties apply everywhere.

The Java HTTP client also lets you set a proxy per client instance, which is useful when one part of an application needs different routing from the rest.

```java
import java.net.InetSocketAddress;
import java.net.ProxySelector;
import java.net.http.HttpClient;

HttpClient client = HttpClient.newBuilder()
    .proxy(ProxySelector.of(
        new InetSocketAddress("proxy1.example.com", 8080)))
    .build();
```

Environment variables are another frequent source of confusion. Many command-line tools honor `HTTP_PROXY` and `HTTPS_PROXY`, but the JVM does not read those variables automatically. A shell test with a tool that honors them can succeed while the Java application still connects directly. If your platform injects proxy settings as environment variables, your startup code or launch script must translate them into JVM system properties.

## Proxy Settings in Distributed Data Jobs

Distributed frameworks complicate proxy configuration because the driver and the executors are separate JVMs. Setting properties in driver code does not automatically propagate them to executor processes. In Apache Spark, for example, executor JVM options are supplied through the executor extra Java options configuration, while the driver has its own setting. A job that downloads reference data on the driver may work, while the same call inside a task fails on every executor.

Also remember the boundary of what a proxy covers. HTTP and HTTPS proxies handle web traffic. They do not carry JDBC connections, native database protocols, or arbitrary TCP traffic. If a pipeline cannot reach a database, a proxy property will not fix it. That problem belongs to routing, firewall rules, or a SOCKS proxy where the network team supports one.

## Common Pitfalls

- Setting the HTTPS properties but forgetting the HTTP properties, or the reverse.
- Writing a full URL, including the scheme or a path, in `http.nonProxyHosts` instead of a host pattern.
- Setting properties after HTTP clients have already been created, so the change never takes effect.
- Assuming a third-party HTTP library reads system properties without checking its documentation.
- Assuming the JVM reads `HTTP_PROXY` environment variables. It does not.
- Hard-coding proxy hosts or credentials in code instead of environment configuration.
- Configuring the driver in a distributed job and forgetting the executors.
- Debugging a TLS failure as a proxy failure when the real cause is a missing certificate authority in the JVM trust store.

## Related Reading

- [Java Tutorials](/blog/java-tutorials/) — An index of Java tutorials — basics like the Java programming language, variables, and data types, plus advanced topics like JVM monitoring tools,…
- [JVM Monitoring tools](/blog/jvm-monitoring-tools/) — The tools JDK 8 provides for monitoring and diagnosing running JVM and Java applications — Java Mission Control, jcmd, Java VisualVM, JConsole,…
- [Scala Case Classes And Pattern Matching](/blog/scala-case-classes-pattern-matching/) — What Scala case classes are and their key properties, and how pattern matching works in Scala — with match examples for colors, arithmetic…
- [What are SQL Transactions?](/blog/sql-transactions/) — What SQL transactions are — a logical atomic unit of database operations satisfying the ACID properties — and the transaction controls: BEGIN…
- [Difference between Overloading Vs Overriding in Java](/blog/overloading-overriding-java/) — The difference between method overloading and method overriding in Java — same method name with different parameters within one class, versus a…

## Key Takeaways

- A proxy mediates outbound connections from a local network, and enterprise JVM applications usually need one to reach external hosts.
- The JVM reads proxy settings from system properties, with separate properties for HTTP and HTTPS.
- Command-line properties keep environment values out of the artifact and are preferable in production.
- The `http.nonProxyHosts` property lists host patterns that bypass the proxy, separated by pipes, with asterisks as wildcards.
- Entries in the bypass list are host patterns, never full URLs.
- Third-party HTTP libraries may ignore system properties, and the JVM does not read proxy environment variables automatically.
- In distributed jobs, driver and executor JVMs need separate configuration, and proxy access should stay as narrow as the workload allows.

## Resources

- Oracle Java Networking Proxies — https://docs.oracle.com/javase/8/docs/technotes/guides/net/proxies.html
- Oracle Java Networking Properties — https://docs.oracle.com/javase/8/docs/api/java/net/doc-files/net-properties.html
- Oracle Java HTTP Client Documentation — https://docs.oracle.com/en/java/javase/17/docs/api/java.net.http/java/net/http/HttpClient.html
