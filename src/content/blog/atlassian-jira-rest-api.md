---
title: "Atlassian Jira REST API"
description: "The important Jira REST APIs and JQL for finding project and issue metadata — getting issue details, project details, project metadata, and custom field values, with sample JSON responses."
pubDate: 2017-08-10
author: "nitendratech"
updatedDate: 2026-12-08
category: "Core Tech & Programming"
subcategory: "REST APIs"
draft: false
tags: ["rest-api", "software-engineering", "web-development"]
image: "/images/featured/atlassian-jira-rest-api.jpg"
imageAlt: "Atlassian Jira REST API"
---

Atlassian Jira is a proprietary issue tracking software developed by Atlassian which provides bug tracking, issue tracking, and project management functions. According to Atlassian, Jira is used for issue tracking and project management by over 25,000 customers in 122 countries around the globe. Jira is written in Java and uses the Pico inversion control container, Apache OFBiz entity engine, and WebWork 1 technology stack. The main features of Jira for agile software development are the functionality to plan development iterations, the iteration reports, and the bug tracking functionality.

In this post, we will focus on the important REST API and JQL (Jira Query Language) provided by Jira. These REST APIs are popular APIs that help to find metadata related to Jira Project. For simplicity, I will be taking a base Jira URL for all the APIs. All the APIs will give a JSON response when using a tool like Postman or curl, or when called from code. But make sure that you log in to the Jira instance first before making these calls.

```bash
BASE_URL="https://jira.atlassian.com"
```

The base URL is the root of the Jira instance, with no trailing path. The variable assignment above is valid shell syntax. The original draft wrote it as a pseudo-assignment, which no shell accepts, so the corrected form uses the standard `NAME="value"` syntax with no spaces around the equals sign and no `Let` keyword.

## How the Jira REST API Works

The Jira REST API exposes issues, projects, users, and configuration as resources addressed by URLs. A GET request reads a resource and returns a JSON document. Authentication travels in the request headers, not in the URL, and every response carries a status code that says whether the call succeeded. A 200 means the request succeeded. A 401 means the credentials were rejected.

## Authentication

Authentication differs between Jira Cloud and Jira Server or Data Center, and using the wrong method is the most common reason a first API call fails. Jira Cloud accepts API tokens. The user creates a token in their Atlassian account settings, then sends it with their email address as HTTP basic authentication. Jira Server and Data Center accept basic authentication with a username and password, and personal access tokens, known as PATs, for newer versions. A PAT is created in the user's profile settings and sent as a bearer token in the `Authorization` header.

## API Version: v2 vs v3

Jira Cloud uses REST API version 3. Jira Server and Data Center use version 2. The endpoints in this post use `/rest/api/2/`, which matches the Server and Data Center API and matches the public Jira instance at jira.atlassian.com used in the examples. The two versions share the same resource structure, but v3 changes some field formats, notably in how user objects and custom field values are represented. Calling `/rest/api/3/` against a Server instance returns an error, and calling `/rest/api/2/` against a Cloud instance works today but may lag behind newer features that exist only in v3.

## A curl Example

The examples below show endpoint URLs. A working call needs the base URL, the endpoint, and an authentication header. The following curl command fetches one issue from Jira Cloud with an API token read from an environment variable.

```bash
curl -s -u "user@example.com:${JIRA_API_TOKEN}" \
  -H "Accept: application/json" \
  "${BASE_URL}/rest/api/3/issue/JRASERVER-65722"
```

The `-u` flag sends the email address and token as basic authentication. The `Accept` header asks for JSON.

## Get Issue Details

This is a GET request which will give details of all the issues in JSON format.

```bash
<Base URL>/rest/api/2/issue/<Issue Number>

Example :
https://jira.atlassian.com/rest/api/2/issue/JRASERVER-65722
```

Below is the shortened version JSON Response of this call

```json
{
  "expand": "renderedFields,names,schema,operations,editmeta,changelog,versionedRepresentations",
  "id": "825975",
  "self": "https://jira.atlassian.com/rest/api/2/issue/825975",
  "key": "JRASERVER-65722",
  "fields": {
    "customfield_16730": {
      "self": "https://jira.atlassian.com/rest/api/2/customFieldOption/13930",
      "value": "Other",
      "id": "13930"
    },
    "fixVersions": [],
    "resolution": null,
    "versions": [],
    "issuelinks": [],
    "assignee": null,
    "status": {
      "self": "https://jira.atlassian.com/rest/api/2/status/1",
      "description": "Issue is open and has not yet been accepted by Atlassian.",
      "iconUrl": "https://jira.atlassian.com/images/icons/statuses/open.png",
      "name": "Open",
      "id": "1",
      "statusCategory": {
        "self": "https://jira.atlassian.com/rest/api/2/statuscategory/2",
        "id": 2,
        "key": "new",
        "colorName": "blue-gray",
        "name": "To Do"
      }
    },
    "customfield_16030": null,
    "components": [
      {
        "self": "https://jira.atlassian.com/rest/api/2/component/43417",
        "id": "43417",
        "name": "System Administration - General Configuration"
      }
    ]
  }
}
```

The response is a full issue document. The `key` identifies the issue, the `id` is the internal numeric identifier, and the `fields` parameter narrows the response to the fields a caller needs.

## Get all Project Details of a Jira

```bash
<Base URL>/rest/api/2/issue/createmeta?expand=projects.issuetypes.fields
Example :
https://jira.atlassian.com/rest/api/2/issue/createmeta?expand=projects.issuetypes.fields
```

The createmeta endpoint describes what can be created in the instance: every project, every issue type in each project, and every field available on each issue type, including which fields are required.

## Get all the metadata of a particular project in Jira

```bash
<Base URL>/rest/api/2/issue/createmeta?projectKeys=<Project Key>&expand=projects.issuetypes.fields
Example :
https://jira.atlassian.com/rest/api/2/issue/createmeta?projectKeys=JRASERVER&expand=projects.issuetypes.fields
```

Adding `projectKeys` narrows the same metadata to one project, so a script that creates issues in a single project needs only this call.

## Get the value of a Particular Jira Custom Field using REST API

```bash
<Base url>/rest/api/2/issue/<Jira Issue>?fields=<Custom Field ID>
https://jira.atlassian.com/rest/api/2/issue/BSERV-9413/?fields=customfield_17130
```

It gives a JSON File as below, which needs to be parsed to extract the custom fields value.

Custom fields carry opaque identifiers such as `customfield_17130` that differ between instances, and the `value` property of the response carries the human-readable label.

```json
{
  "expand": "renderedFields,names,schema,operations,editmeta,changelog,versionedRepresentations",
  "id": "655478",
  "self": "https://jira.atlassian.com/rest/api/2/issue/655478",
  "key": "BSERV-9413",
  "fields": {
    "customfield_17130": {
      "self": "https://jira.atlassian.com/rest/api/2/customFieldOption/14432",
      "value": "Minor",
      "id": "14432"
    }
  }
}
```

## Searching with JQL

JQL, the Jira Query Language, finds issues that match a set of conditions. The search endpoint accepts a JQL string and returns the matching issues.

```bash
curl -s -u "user@example.com:${JIRA_API_TOKEN}" \
  -H "Accept: application/json" \
  -H "Content-Type: application/json" \
  -X POST --data '{"jql": "project = JRASERVER AND status = Open ORDER BY created DESC", "maxResults": 50, "fields": ["key", "summary", "status"]}' \
  "${BASE_URL}/rest/api/3/search/jql"
```

## Pagination

Search results are paginated. A search that matches thousands of issues does not return them all in one response. The response carries `total`, `startAt`, and `maxResults`, and the caller advances through the result set by increasing `startAt` by the page size on each request. The loop ends when `startAt` plus the number of returned issues reaches `total`. A caller that reads only the first page and stops silently drops most of the results, which is the most common bug in Jira integrations that report counts or export data.

## Related Reading

- [Atlassian JIRA REST Java Client(JRJC) Library](/blog/atlassian-jira-rest-jrjc-library/) — How to use the Atlassian JIRA REST Java Client (JRJC) library in Java — adding the Maven dependencies, authenticating with basic HTTP…
- [Submit Apache Spark Job with REST API](/blog/apache-spark-job-rest-api/) — How to submit an Apache Spark job from outside the cluster using the Spark REST API — a curl-based shell script, the submission response, and…
- [Rest API HTTP Response and Request Codes](/blog/rest-api-http-response-codes/) — Commonly used HTTP status codes in REST APIs — from 200 OK to 500 Internal Server Error — plus the components of an HTTP request and an HTTP response.
- [Understanding HTTP methods in REST](/blog/http-methods-rest/) — An overview of the six HTTP methods used in REST — GET, PUT, DELETE, POST, OPTIONS, and PATCH — and what each one does to a resource.
- [Restful Web service URI](/blog/restful-webservice-uri/) — A URI identifies each resource in a REST API.
- [How to List Running Processes in Linux?](/blog/list-running-processes-linux/) — How to list running processes in Linux with the ps command and the top utility — viewing all processes with ps -ef and ps aux, and reading details…

## Key Takeaways

- Jira exposes issues, projects, and metadata as REST resources that return JSON, with authentication in the request headers.
- The base URL is a single shell variable, written as `BASE_URL="https://jira.atlassian.com"`, and every endpoint appends to it.
- Jira Cloud uses REST API v3 with API tokens, while Jira Server and Data Center use v2 with basic authentication or personal access tokens.
- The issue endpoint returns a full issue document, and the `fields` parameter narrows the response to the fields a caller needs.
- The createmeta endpoint describes which fields can be set when creating an issue, for the whole instance or for one project.
- Custom field values are addressed by opaque identifiers such as `customfield_17130`, and the `value` property carries the human-readable label.
- JQL searches issues by filter expression through the search endpoint, and results are paginated with `startAt` and `maxResults`, so a caller must loop through every page to get the complete set.

## Reference:

[1] https://en.wikipedia.org/wiki/Jira_(software)

[2] https://jira.atlassian.com/

[3] https://docs.atlassian.com/jira/REST/server/

## Resources

- Atlassian Developer Documentation, Jira Cloud Platform REST API — https://developer.atlassian.com/cloud/jira/platform/rest/v3/
- Atlassian Developer Documentation, Jira Cloud REST API Authentication — https://developer.atlassian.com/cloud/jira/platform/basic-auth-for-rest-apis/
- Atlassian Developer Documentation, JQL Reference — https://support.atlassian.com/jira-service-management/docs/use-advanced-search-with-jira-query-language-jql/
- Atlassian Developer Documentation, Jira Server REST API Reference — https://docs.atlassian.com/software/jira/docs/api/REST/latest/

---

*Originally published on nitendratech.com on 2017-08-10, updated 2022-06-06.*
