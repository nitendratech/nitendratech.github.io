---
title: "Atlassian JIRA REST Java Client(JRJC) Library"
description: "How to use the Atlassian JIRA REST Java Client (JRJC) library in Java — adding the Maven dependencies, authenticating with basic HTTP authentication, and working with issues, comments, and attachments."
pubDate: 2020-03-25
author: "nitendratech"
updatedDate: 2026-12-08
category: "Core Tech & Programming"
subcategory: "Java"
draft: false
tags: ["java", "rest-api", "software-engineering", "web-development"]
image: "/images/featured/atlassian-jira-rest-jrjc-library.jpg"
imageAlt: "Atlassian JIRA REST Java Client(JRJC) Library"
---

Atlassian Jira is a proprietary issue-tracking product developed by Atlassian that provides bug tracking, issue tracking, and project management functions. According to Atlassian, Jira is used for issue tracking and project management by over 25,000 customers in 122 countries around the globe. Jira is written in Java and uses the Pico inversion of control container, Apache OFBiz entity engine, and WebWork 1 technology stack. Its main features for agile software development are planning development iterations, iteration reports, and bug tracking.

Most teams interact with Jira through the browser, but data pipelines and automation need a programmatic interface. The Jira REST API exposes issues, comments, attachments, and project metadata over HTTP. The Jira REST Java Client (JRJC) library wraps that API in a typed Java client, so Java code works with `Issue`, `Comment`, and `Attachment` objects instead of raw JSON. A pipeline that files a Jira ticket when a data quality check fails, or attaches a validation report to an incident ticket, uses a client like this one.

## Adding the JRJC Dependencies

This tutorial uses a Maven-based Java project. Add the following dependencies to download the required jars.

```xml
<!-- Atlassian Dependencies -->
        <dependency>
        <groupId>com.atlassian.jira</groupId>
        <artifactId>jira-rest-java-client-api</artifactId>
        <version>4.0.0</version>
    </dependency>

    <dependency>
        <groupId>com.atlassian.jira</groupId>
        <artifactId>jira-rest-java-client-core</artifactId>
       <version>4.0.0</version>
</dependency>
```

Two artifacts are required. The `jira-rest-java-client-api` artifact defines the interfaces, including `JiraRestClient` and `IssueRestClient`. The `jira-rest-java-client-core` artifact provides the implementation. Both must use the same version, or the client fails at runtime with class-loading errors. Pin the version in a Maven property and reference it from both dependencies.

Assume the Jira URL for this tutorial is below. Replace it with the URL of your own Jira instance.

```java
String JIRA_URL="https://jira.atlassian.com/";
```

## Authentication

JRJC first needs to authenticate with a given username and password to obtain a `JiraRestClient` object.

```java
public JiraRestClient getJiraRestClient(String jiraUserName, String jiraPassword) {
		JiraRestClient jiraRestClient = null;
		try {
			URI baseUri = new URI(JIRA_URL);
JiraRestClientFactory restClientFactory = new AsynchronousJiraRestClientFactory();
			//  Basic Http Authentication to connect to Jira
jiraRestClient = restClientFactory.createWithBasicHttpAuthentication(baseUri, jiraUserName, jiraPassword);
		} catch (URISyntaxException e) {
			e.printStackTrace();
		} catch (NullPointerException e) {
			e.printStackTrace();
		}
		return jiraRestClient;
	}
```

The factory creates an asynchronous client, which means API calls return `Promise` objects instead of blocking. A `Promise` resolves when the server responds, and the caller waits with `.get()` or `.claim()` when the result is needed. The asynchronous design keeps a calling thread free while the HTTP request is in flight.

Basic HTTP authentication sends the username and password on every request. For a self-hosted Jira Server or Data Center instance, that is the standard approach. For Jira Cloud, Atlassian deprecated password-based basic authentication: use an API token as the password instead. Never hardcode credentials in source code. Read them from environment variables or a secrets manager, and scope the service account to the minimum Jira permissions the job needs.

The `JiraRestClient` is expensive to create and thread-safe to share. Create one instance at startup and pass it to every function that needs Jira access. Close it when the application shuts down, because it holds an HTTP connection pool and background threads.

## Get the Issue Rest Client from Jira Rest Client

The `JiraRestClient` is a facade over several sub-clients. The issue client handles everything related to issues: fetching, creating, updating, commenting, and attaching files.

Keep the sub-clients separate in code. The issue client, the search client, and the project client each own a distinct part of the API. Mixing them into one helper class produces a utility that every caller depends on and nobody can test.

```java
IssueRestClient issueRestClient = jiraRestClient.getIssueClient();
```

Keep the sub-clients separate in code. The issue client, the search client, and the project client each own a distinct part of the API. Mixing them into one helper class produces a utility that every caller depends on and nobody can test.

## Add Comment in Jira

Comments record what happened on a ticket. A pipeline that adds a comment with the failed check name, the table, and the row count gives the on-call engineer the context to act without opening three other tools.
		Issue issue = null;
		URI issueURI = null;
		Comment jiraComment = null;
		try {
			issue = (Issue) issueRestClient.getIssue(jiraIssueKey).get();
			issueURI = new URI(issue.getSelf().toString() + "/comment/");
			jiraComment = Comment.valueOf(comment);
			issueRestClient.addComment(issueURI, jiraComment).claim();
		} catch (InterruptedException e) {
		} catch (ExecutionException e) {
		} catch (URISyntaxException e) {

		}

	}
```

The method fetches the issue first, then builds the comment URI from the issue's own URI. The `.claim()` call blocks until the server confirms the comment was added. Empty catch blocks hide failures: when the issue key is wrong or the network drops, the method returns silently. Log every exception, and let the caller decide whether a failed comment should fail the job or only warn.

### Attaching Files in Jira Ticket

Attachments carry evidence: a validation report, a sample of bad rows, or a log excerpt. Attaching the file to the ticket keeps the evidence next to the issue instead of in a chat thread that scrolls away.

```java
public void attachLogsJiraAsStream(ByteArrayInputStream bin, String fileName, String jiraIssueKey,
			IssueRestClient issueRestClient) {

		// Calls the getIssue Client and adds Attachment

Issue issue = (Issue) issueRestClient.getIssue(jiraIssueKey).claim();

issueRestClient.addAttachment(issue.getAttachmentsUri(), bin, fileName);

	}
```

The stream is uploaded directly without writing a temporary file. That design suits pipeline code, where the report exists in memory as bytes. Keep attachments small: Jira instances cap attachment sizes, and a 500 MB extract attached to a ticket slows every page load for that issue. Attach a summary and link the full file from object storage instead.

## To Download Files, we need the attachment URL

Downloading an attachment reverses the flow. A common use case is a job that reads a configuration file or a mapping spreadsheet attached to a ticket, then processes it.

```java
//Example URL
String jiraAttachmentUr="http://www.example.com/jira/attachments/10000"
public ByteArrayOutputStream downloadAttachmentsAsStream(IssueRestClient issueRestClient, String jiraAttachmentUri,
	String attachmentName) {
		InputStream in = null;
		ByteArrayOutputStream bout = new ByteArrayOutputStream();

		try {

in = (InputStream) issueRestClient.getAttachment(new URI(jiraAttachmentUri)).get();
			byte[] buffer = new byte[49152];
			int bytesRead;
			while ((bytesRead = in.read(buffer)) != -1) {
				bout.write(buffer, 0, bytesRead);
			}
		} catch (InterruptedException e) {

			e.printStackTrace();
		} catch (ExecutionException e) {

			e.printStackTrace();
		} catch (URISyntaxException e) {

			e.printStackTrace();
		} catch (IOException e) {

			e.printStackTrace();
		}

		return bout;
	}
```

The method reads the attachment in 48 KB chunks into a byte array output stream. Streaming in chunks bounds memory usage: the whole file never sits in memory twice. For large attachments, write the chunks straight to disk instead of accumulating them in a byte array.

## Get Jira Ticket Attachment Name List

Before downloading, list what the ticket holds. Filenames are the stable identifier: attachment IDs are internal, but names are what humans recognize.

```java
public ArrayList<String> getJiraAttachmentName(IssueRestClient issueRestClient, String jiraIssueKey){
		ArrayList<String> jiraAttachmentNameList = new ArrayList<String>();
		Issue issue = (Issue) issueRestClient.getIssue(jiraIssueKey).claim();
		Iterable<Attachment> issueAttachments = issue.getAttachments();
		issueAttachments.forEach(attachment -> {
			if (null != attachment.getFilename()) {
				jiraAttachmentNameList.add(attachment.getFilename());
			}
		});
		return jiraAttachmentNameList;
	}
```

## Get the Jira Attachment URL List for download

The content URI of each attachment is the download link. Collect the URIs first, then download only the files the job needs.

```java
/*
	 * Gets the attachment  Url List
	 */

public ArrayList<String> getJiraAttachmentsURLList(IssueRestClient issueRestClient, String jiraIssueKey) {

ArrayList<String> jiraAttachmentURLList = new ArrayList<String>();
Issue issue = (Issue) issueRestClient.getIssue(jiraIssueKey).claim();
Iterable<Attachment> issueAttachments = issue.getAttachments();
		issueAttachments.forEach(attachment -> {
			if (null != attachment.getFilename()) {
				jiraAttachmentURLList.add((attachment.getContentUri().toString()));
			}
		});
		return jiraAttachmentURLList;
	}
```

## Production Notes

Three failure modes dominate JRJC integrations. The first is authentication expiry: an API token revoked during a credential rotation breaks every call at once, so the pipeline should fail loudly on a 401 instead of retrying forever. The second is rate limiting: Jira Cloud throttles aggressive clients, so a job that files hundreds of tickets needs backoff and batching. The third is a missing issue key: a ticket moved or deleted between the fetch and the comment turns a routine update into an exception, so validate the key exists before doing expensive work.

Search is the missing piece in this tutorial. The `SearchRestClient` runs JQL queries and returns matching issues, which is how a pipeline finds the open ticket for a failing table instead of creating a duplicate every run. Query by a label or a custom field that identifies the pipeline, and create a ticket only when the search returns nothing.

## Reference

[JRJC Home](https://bitbucket.org/atlassian/jira-rest-java-client)

[Jira Wiki](https://en.wikipedia.org/wiki/Jira_(software))

## Related Reading

- [Atlassian Jira REST API](/blog/atlassian-jira-rest-api/) — The important Jira REST APIs and JQL for finding project and issue metadata — getting issue details, project details, project metadata, and custom…
- [Java Tutorials](/blog/java-tutorials/) — An index of Java tutorials — basics like the Java programming language, variables, and data types, plus advanced topics like JVM monitoring tools,…
- [Understanding HTTP methods in REST](/blog/http-methods-rest/) — An overview of the six HTTP methods used in REST — GET, PUT, DELETE, POST, OPTIONS, and PATCH — and what each one does to a resource.
- [Restful (REST) Web Services](/blog/restful-web-services/) — What REST (Representational State Transfer) is, how RESTful web services work, the constraints of REST architecture — stateless, client-server,…
- [Rest API HTTP Response and Request Codes](/blog/rest-api-http-response-codes/) — Commonly used HTTP status codes in REST APIs — from 200 OK to 500 Internal Server Error — plus the components of an HTTP request and an HTTP response.
- [Running Spring Boot Application from a Command Line](/blog/spring-boot-app-command-line/) — How to run a Spring Boot application from the command line with Maven — packaging it as a jar to launch with java -jar, or running it directly…

## Key Takeaways

- JRJC wraps the Jira REST API in a typed Java client, so pipeline code works with `Issue`, `Comment`, and `Attachment` objects instead of raw JSON.
- Add both the API and core artifacts at the same version, create one shared `JiraRestClient` at startup, and close it at shutdown.
- Authenticate with basic HTTP authentication on Jira Server or Data Center, and with an API token as the password on Jira Cloud. Never hardcode credentials.
- Comments and attachments keep evidence next to the ticket, but empty catch blocks hide failures, so log every exception and let the caller decide the severity.
- Stream attachments in chunks instead of loading whole files into memory, and search by JQL before creating a ticket to avoid duplicates.

## Resources

- Atlassian Jira REST Java Client — https://bitbucket.org/atlassian/jira-rest-java-client
- Jira REST API Documentation — https://developer.atlassian.com/server/jira/platform/rest-apis/
- Atlassian API Tokens — https://support.atlassian.com/atlassian-account/docs/manage-api-tokens-for-your-atlassian-account/
- Maven Central — jira-rest-java-client — https://central.sonatype.com/artifact/com.atlassian.jira/jira-rest-java-client-core

---

*Originally published on nitendratech.com on 2020-03-25, updated 2024-02-19.*
