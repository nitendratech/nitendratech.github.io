---
title: "Rest API HTTP Response and Request Codes"
description: "Commonly used HTTP status codes in REST APIs — from 200 OK to 500 Internal Server Error — plus the components of an HTTP request and an HTTP response."
pubDate: 2019-11-03
author: "nitendratech"
updatedDate: 2026-12-08
category: "Core Tech & Programming"
subcategory: "REST APIs"
draft: false
tags: ["rest-api", "software-engineering", "web-development"]
image: "/images/featured/rest-api-http-response-codes.jpg"
imageAlt: "Rest API HTTP Response and Request Codes"
---

An HTTP status code is the server's standardized summary of what happened to a request. In a REST API, the status code is part of the contract between client and server, just like the request method, the resource URI, and the response format. A client program should be able to decide its next step from the status code alone, without parsing a free-text message. A 404 response means the requested resource was not found, a 401 response means authentication is required, and a 503 response means the service is temporarily unavailable and a later retry may succeed.

Choosing the correct code is an API design decision, not a cosmetic detail. When an API returns 200 for every outcome and hides failures in the body, monitoring cannot distinguish success from failure and retry logic becomes guesswork. Precise codes let standard clients, load balancers, caches, and observability tools behave correctly.

## The Five Status Code Classes

Every status code is a three-digit number, and the first digit defines its class. The class matters more than memorizing every code, because it tells the client who is responsible for the outcome and whether retrying the same request can help.

| Class | Meaning | Typical client action |
| --- | --- | --- |
| 1xx Informational | The request was received and processing is continuing. | Wait for the final response. |
| 2xx Successful | The request was received, understood, and accepted. | Use the response body, if present. |
| 3xx Redirection | Further action is needed to complete the request. | Follow the location header or reuse a cached copy. |
| 4xx Client error | The request contains an error or cannot be fulfilled as sent. | Fix the request before sending it again. |
| 5xx Server error | The server failed to fulfill an apparently valid request. | Retry later for transient failures, or escalate. |

A client that receives an unrecognized code should treat it as the generic code for its class, such as handling an unknown 4xx code like a 400. This lets servers add specific codes without breaking older clients.

## Commonly Used Status Codes in REST APIs

The table below covers the codes that appear most often in production REST APIs. It also corrects a common confusion in older references, where 401 and 403 were described as the same condition. They are not: 401 means the client has not authenticated, while 403 means the server understood the request but refuses to authorize it.

| Status Code | Message | When to use it |
| --- | --- | --- |
| **200** | OK | The request succeeded and the body contains the result, as in a successful GET. |
| **201** | Created | A new resource was created, typically by POST. Include a Location header for the new resource. |
| **202** | Accepted | The request was accepted for asynchronous processing that is not finished yet. |
| **204** | No Content | The request succeeded and there is no body to return, as after a successful DELETE. |
| **304** | Not Modified | The client's cached copy is still valid, so the server sends no body. |
| **400** | Bad Request | The request is invalid, for example malformed JSON or a missing required field. |
| **401** | Unauthorized | Authentication is missing, invalid, or expired, despite the historical name. |
| **403** | Forbidden | The server refuses to authorize the request, often because of insufficient permission. |
| **404** | Not Found | The requested resource does not exist, or the server will not reveal that it does. |
| **405** | Method Not Allowed | The resource exists but does not support the method used. Return an Allow header. |
| **409** | Conflict | The request conflicts with current state, such as creating a record that already exists. |
| **422** | Unprocessable Content | The request is syntactically valid but fails semantic validation. |
| **429** | Too Many Requests | The client exceeded a rate limit. A Retry-After header can state the wait. |
| **500** | Internal Server Error | The server hit an unexpected condition, such as an unhandled exception. |
| **503** | Service Unavailable | The server is temporarily unable to handle the request, such as during overload. |

## Components of an HTTP Request

An HTTP request consists of a method, a target URI, headers, and an optional body. Each component has a distinct role, and REST design depends on keeping those roles separate. The method states the intended operation, the URI identifies the resource, the headers carry metadata, and the body carries the representation being sent.

| Component | Description | Examples |
| --- | --- | --- |
| **Method (verb)** | The operation to perform on the resource. | GET, POST, PUT, PATCH, DELETE |
| **Uniform Resource Identifier (URI)** | Identifies the resource, including path and query parameters. | An orders collection, or one order within it |
| **HTTP version** | The protocol version the client is using. | HTTP/1.1, HTTP/2, HTTP/3 |
| **Request headers** | Metadata as name and value pairs, such as accepted format and credentials. | Accept, Content-Type, Authorization |
| **Request body** | The resource representation for methods that send data, most often JSON. | A JSON object with first name and last name fields |

Method semantics matter in practice. GET and HEAD are safe retrieval methods and must not change server state. PUT and DELETE are idempotent, meaning repetition has the same intended effect as one request. POST is generally neither, so repeating it can create duplicates unless the API provides an idempotency key. Never hide a state-changing operation behind GET.

## Components of an HTTP Response

An HTTP response mirrors the request structure. It contains a status code, headers, and an optional body, and each part answers a different question for the client.

| Component | Description | Examples |
| --- | --- | --- |
| **Status code** | Summarizes the outcome in machine-readable form. | 200, 201, 404, 500 |
| **HTTP version** | The protocol version used for the response. | HTTP/1.1, HTTP/2 |
| **Response headers** | Metadata such as content type, caching instructions, and resource location. | Content-Type, Cache-Control, Location |
| **Response body** | The resource representation on success, or a structured error on failure. | A JSON object for the resource or the error |

Error bodies should be as disciplined as the status code. Include a stable machine-readable error identifier, a human-readable message, and the fields that failed validation. Exclude stack traces, SQL statements, and internal host names, which help an attacker more than a legitimate client.

## Practical Guidance and Common Pitfalls

Several recurring mistakes account for most status code problems in real APIs. Returning 200 with an error message in the body defeats monitoring, alerting, and standard client error handling. Using 500 for expected business outcomes, such as a duplicate record, hides the fact that 409 or 422 describes the situation accurately and tells the client that retrying unchanged will not help. Confusing 401 with 403 sends clients into pointless re-authentication loops when the real problem is permission.

Retry behavior deserves the same care. Clients can retry transient 502, 503, or 504 responses with backoff, but should not blindly retry 400 or 422 responses that will fail until the request changes. Retrying a POST after a timeout is also risky, because the original request may have succeeded; idempotency keys make that retry safe.

Finally, document the codes each endpoint can return as part of the published contract. Changing the meaning of an existing response can break client logic, so contract tests should assert status codes, not only response bodies.

---


## Related Reading

- [Understanding HTTP methods in REST](/blog/http-methods-rest/) — An overview of the six HTTP methods used in REST — GET, PUT, DELETE, POST, OPTIONS, and PATCH — and what each one does to a resource.
- [Restful (REST) Web Services](/blog/restful-web-services/) — What REST (Representational State Transfer) is, how RESTful web services work, the constraints of REST architecture — stateless, client-server,…
- [Submit Apache Spark Job with REST API](/blog/apache-spark-job-rest-api/) — How to submit an Apache Spark job from outside the cluster using the Spark REST API — a curl-based shell script, the submission response, and…
- [What are Exit Codes on Linux?](/blog/exit-codes-linux/) — Exit codes in Linux explained — the 0–255 return code every command leaves behind, how to read it with the $?
- [Restful Web service URI](/blog/restful-webservice-uri/) — A URI identifies each resource in a REST API.
- [Atlassian Jira REST API](/blog/atlassian-jira-rest-api/) — The important Jira REST APIs and JQL for finding project and issue metadata — getting issue details, project details, project metadata, and custom…

## Key Takeaways

- The first digit of a status code defines its class, which tells the client who must act next and whether a retry can help.
- Use 201 with a Location header for created resources, 204 when success returns no body, and 202 for asynchronous work.
- Keep 401 for missing or invalid authentication and 403 for a client that lacks permission.
- Reserve 500 for unexpected server failures, and use precise 4xx codes for validation errors, conflicts, and rate limits.
- Pair every error status with a structured, safe error body, and document each endpoint's codes as part of the API contract.

## Resources

- MDN Web Docs, HTTP response status codes — https://developer.mozilla.org/en-US/docs/Web/HTTP/Reference/Status
- IANA, HTTP Status Code Registry — http://www.iana.org/assignments/http-status-codes
