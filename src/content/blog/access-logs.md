---
title: "What are Access Logs?"
description: "What access logs are, how the Apache Combined Log Format is configured, what each field in a log entry means, and how access logs are used in clickstream analysis."
pubDate: 2021-05-10
author: "nitendratech"
updatedDate: 2026-12-08
category: "Core Tech & Programming"
subcategory: "Logging"
draft: false
tags: ["logging", "programming", "tutorials"]
image: "/images/featured/access-logs.jpg"
imageAlt: "What are Access Logs?"
---

Every request that reaches a web server leaves a record. As online applications have grown, those records have become one of the largest and most useful data sources in the industry, and modern distributed applications can produce [log files](/blog/log-files/) at a rate of terabytes to petabytes per day. Among the log types a server writes, the access log holds the request history. It records who requested what, when they requested it, and what the server returned, which makes it the raw material for traffic analysis, clickstream analysis, capacity planning, and security investigation alike.

This post explains what access logs contain, how the widely used Apache Combined Log Format is configured, what each field means, and how analysts turn those entries into behavioral insight.

## What Access Logs Record

An access log is the server log that records the HTTP and HTTPS requests a web server processes, normally one line per request. Each entry captures the client address, the time of the request, the request itself, the status code returned, and the size of the response. Richer formats add the referring page and the client's browser identification. Together, those fields reconstruct the sequence of pages and resources a visitor touched, how long activity continued, and where requests failed.

Access logs differ from error logs in purpose. The error log records server-side problems and diagnostics in free-form text, while the access log records every request in a structured, parseable line, including successful ones. Analysts use access logs to count visitors and page views, measure response sizes, find broken links and error spikes, and detect abnormal patterns such as scanning or credential-stuffing traffic. Security teams use the same entries as evidence, because the log shows exactly which addresses requested which resources and what the server answered.

One limitation shapes all analysis built on these logs. An access log records requests, not people. A single visitor generates many entries, several visitors can share one address through a proxy, and one visitor can appear from several addresses. Sound analysis derives sessions and users through explicit rules rather than assuming one address equals one person.

## Common and Combined Log Formats

The World Wide Web Consortium era produced the Common Log Format, often abbreviated CLF, as the standard access log layout. Apache HTTP Server extends it with two additional fields, the Referer and User-Agent request headers, and calls the result the Combined Log Format. The distinction matters when parsing data, because a parser written for one format misreads the other. Engineers should confirm which format a given server actually writes before building a pipeline on its output.

Apache configures the format through the LogFormat directive, which defines a pattern of percent directives, and the CustomLog directive, which names the file and the format to write. The combined pattern looks like this.

```bash
LogFormat "%h %l %u %t \"%r\" %>s %b \"%{Referer}i\" \"%{User-agent}i\"" combined
CustomLog "logs/access_log" combined
```

Each percent directive expands to one field per request, literal characters such as spaces and quotes appear as written, and a hyphen marks a field with no value. That hyphen convention is easy to overlook in parsers, because numeric fields such as response size can contain a hyphen instead of digits.

## Reading a Combined Log Entry

A single combined entry contains nine fields. The example below follows the format exactly, and the table after it explains each field in order.

```bash
203.0.113.73 - - [03/May/2017:18:16:33 -0500] "DELETE /apps/cart.jsp?appID=7978 HTTP/1.0" 200 4902 "http://example.com/home/" "Mozilla/5.0 (Windows NT 5.1) AppleWebKit/5320 (KHTML, like Gecko) Chrome/13.0.817.0 Safari/5320"
```

| Field | Directive | Meaning |
| --- | --- | --- |
| Client host | %h | The client's IP address, or its hostname if hostname lookups are enabled |
| Remote logname | %l | The identd login name, almost always a hyphen in modern deployments |
| Authenticated user | %u | The user name from HTTP authentication, or a hyphen when no authentication occurred |
| Request time | %t | The time the request was received, with the offset from UTC |
| Request line | %r | The method, requested path with query string, and protocol, in double quotes |
| Status code | %>s | The final three-digit status code sent to the client |
| Response size | %b | Response body size in bytes, excluding headers, or a hyphen for zero bytes |
| Referer | %{Referer}i | The page that linked to the requested resource, when the client sends it |
| User-Agent | %{User-agent}i | The browser or client identification string the client sends |

Several fields repay closer attention. The request time uses the pattern day, month, year, hour, minute, second, and zone offset, and pipelines must parse the offset rather than assuming the server's local time, because servers in different regions write different offsets for the same moment. The request line packs three values into one quoted field, so parsing splits it into method, path, and protocol, and the path still contains the query string, which analysts usually separate before grouping by page. The status code's first digit classifies the outcome, with 2 for success, 3 for redirection, 4 for client error, and 5 for server error, and the greater-than sign in the directive selects the final status after any internal redirect.

The client host field also carries a deployment caveat. Behind a load balancer, reverse proxy, or content delivery network, the address the server sees belongs to that intermediary unless the server is configured to record the forwarded client address. Pipelines that geolocate or count visitors from the raw field without checking the topology produce confident, wrong results. The User-Agent field needs similar care, because it is client-supplied text that bots routinely forge, and it identifies a claimed browser rather than a verified one.

## Access Logs in Clickstream Analysis

Clickstream analysis studies user behavior from the sequence of requests recorded in access logs. Each page view, search, product view, and checkout step appears as entries that analysts order by time and group into sessions, typically by client address and User-Agent with an inactivity gap that ends one session and starts the next. The resulting clickstream shows the paths visitors actually take through a site, including the pages where they abandon a flow.

From sessionized logs, teams derive the measures that drive product and marketing decisions. Visit duration and page view frequency show engagement. The types of items viewed show interest and merchandising performance. Geographic distribution, derived from client addresses, shows where demand originates. Browser and device mix from the User-Agent field guides compatibility testing. Referer analysis shows which campaigns, search engines, and partner sites send traffic, and status code analysis shows where visitors meet errors instead of content.

The engineering work behind those measures is mostly data cleaning. Pipelines filter static asset requests when the analysis concerns pages, remove known crawler traffic when it concerns people, and normalize paths by stripping session identifiers and tracking parameters. Raw logs also contain sensitive material, including query strings that may carry tokens, so retention limits, access control, and field masking belong in the pipeline design from the start.

At scale, servers or agents ship log lines to a streaming platform or object storage, a parser converts each line into structured fields, and the results land in partitioned tables that analysts query by date, path, status, and referrer. Newer systems often log structured JSON instead, but the analytical questions and cleaning rules remain the same.

## Related Reading

- [Log Levels in Application](/blog/log-levels/) — Log levels categorize the severity of application log messages — from OFF and FATAL down to TRACE and ALL — and the popular logging libraries that…
- [Hadoop Yarn and Its Commands](/blog/hadoop-yarn/) — What Hadoop YARN (Yet Another Resource Negotiator) is, how it manages cluster resources in Hadoop 2, and the yarn logs CLI commands for viewing,…
- [Hadoop YARN and Its Commands](/blog/hadoop-yarn-commands/) — YARN — Yet Another Resource Negotiator — manages cluster resources and job scheduling in Hadoop, and its CLI commands list applications, nodes,…
- [Apache Kafka Important Components](/blog/apache-kafka-important-components/) — The important components of Apache Kafka — KRaft metadata, brokers, topics and logs, partitions, offsets, leaders and followers, producers,…
- [What is Database View?](/blog/database-view/) — A database view is a virtual table defined by a query.

## Key Takeaways

- An access log records one structured line per HTTP or HTTPS request, covering the client, time, request, status, and response size, and it differs from the free-form error log.
- The Combined Log Format extends the Common Log Format with Referer and User-Agent fields, and Apache configures it through LogFormat and CustomLog directives.
- A hyphen marks an empty field, the request line contains method, path, and protocol together, and proxy topology determines whether the client address field identifies the real visitor.
- Clickstream analysis sessionizes log entries to measure engagement, paths, referrers, geography, and errors, after filtering assets and crawlers and protecting sensitive fields.

## Resources

- Apache HTTP Server mod_log_config — https://httpd.apache.org/docs/2.4/mod/mod_log_config.html
- Apache HTTP Server Log Files — https://httpd.apache.org/docs/2.4/logs.html
- Log File Types Supported by Clickstream Intelligence — https://docs.oracle.com/cd/A97329_03/bi.902/a90500/admin-05.htm
