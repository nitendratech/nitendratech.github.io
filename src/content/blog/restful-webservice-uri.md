---
title: "Restful Web service URI"
description: "A URI identifies each resource in a REST API. Learn URI structure, URL versus URN, resource representations, and naming practices that keep APIs stable."
pubDate: 2019-12-17
author: "nitendratech"
updatedDate: 2026-12-08
category: "Core Tech & Programming"
subcategory: "REST APIs"
draft: false
tags: ["rest-api", "software-engineering", "web-development"]
image: "/images/featured/restful-webservice-uri.jpg"
imageAlt: "Restful Web service URI"
---

A URI, or Uniform Resource Identifier, identifies a resource in a [REST](/blog/restful-web-services/) architecture. A resource is anything the service exposes as an addressable concept: a customer, an order, a collection of products, a report, or a document. The URI gives that resource a stable name that clients can store, bookmark, log, cache, and share. The HTTP method then states what the client wants to do with the resource, and the response carries a representation of its current state.

This separation is the core design idea. The URI answers which resource, the method answers what operation, and headers and the body describe format and data. APIs that embed verbs such as `getCustomer` in the path become harder to cache, document, and evolve.

## Anatomy of a URI

A typical REST URI follows a predictable structure.

```text
https://api.example.com/v1/customers/1042/orders?status=open
```

The scheme, `https`, states the protocol. The authority, `api.example.com`, identifies the host. The path, `/v1/customers/1042/orders`, identifies the resource: the orders belonging to one customer, under version one of the API. The query string, `?status=open`, refines the request, in this case by filtering the collection. A fragment, the part after a `#` character, can appear in a URI, but clients do not send the fragment to the server, so API design should not depend on it.

Reserved characters inside a path segment or query value must be percent-encoded. A space becomes `%20`, and characters such as `/`, `?`, and `#` carry structural meaning, so a literal occurrence inside an identifier needs encoding. Most HTTP client libraries encode parameters automatically. Hand-built string concatenation is where encoding bugs and injection problems usually enter an integration.

## URI, URL, and URN

URI is the general term. A URL, or Uniform Resource Locator, is a URI that also states how to locate the resource, which is what an `https` address does. A URN, or Uniform Resource Name, is a URI that names a resource persistently without stating its location. An ISBN identifies a book edition wherever a copy happens to sit, and it can be written as a URN. A bookstore API might accept that identifier and return one or more URLs where the book can be retrieved.

In day-to-day API work, teams say URI and URL almost interchangeably, because REST resources are addressed with URLs. The distinction still matters: identifiers that must survive a move to a new host should be treated as names, while URLs are locations that may change.

## Related Reading

- [Understanding HTTP methods in REST](/blog/http-methods-rest/) — An overview of the six HTTP methods used in REST — GET, PUT, DELETE, POST, OPTIONS, and PATCH — and what each one does to a resource.
- [Rest API HTTP Response and Request Codes](/blog/rest-api-http-response-codes/) — Commonly used HTTP status codes in REST APIs — from 200 OK to 500 Internal Server Error — plus the components of an HTTP request and an HTTP response.
- [Atlassian Jira REST API](/blog/atlassian-jira-rest-api/) — The important Jira REST APIs and JQL for finding project and issue metadata — getting issue details, project details, project metadata, and custom…
- [What do you understand by Data Pipeline in Data Engineering?](/blog/data-pipeline/) — What a data pipeline is in data engineering, the factors to consider when designing one — data quality, error handling, performance, and…
- [Understanding Scala Collections](/blog/understanding-scala-collections/) — The Scala collections framework — its base classes, the immutable and mutable collection types, List vs Array, tuples, and core operations like…

## Resources and Representations

REST treats content as resources, and a resource can have several representations. The same customer resource can be returned as JSON for an application, as XML for a legacy integration, or as a PDF statement for a person. The resource is the concept; the representation is one serialized view of its state at a moment in time. Clients state their preference with the `Accept` header, and the server responds with a `Content-Type` header that names the format it actually sent. This mechanism is called content negotiation.

A representation format needs three properties. It must be understandable, meaning both server and client can parse and produce it without ambiguity. It must be complete, meaning it can express nested structures, such as an order that contains line items, without losing information. It must be linkable, meaning it can carry references to related resources, so a client can move from an order to its customer or its payment by following a link rather than constructing addresses from private knowledge. JSON dominates current API design because it satisfies the first two properties with minimal ceremony. Linkability requires deliberate design in any format, typically through fields that carry the related resource URI.

## Designing Resource Paths

Path design is interface design. Clients hard-code these strings into applications and partner integrations, so a published path becomes a commitment.

### Use Plural Nouns for Collections

Collections take plural nouns, and a single member adds its identifier. The collection of users lives at `/users`, and one user lives at `/users/1042`. The pattern extends naturally to nested collections, such as `/users/1042/orders`. Deep nesting beyond two or three levels usually signals a modeling problem. When an order has its own identifier, `/orders/7781` serves clients better than a long chain through customer, account, and region.

### Keep Paths Lowercase and Readable

Scheme and host names are case-insensitive, but path segments are generally case-sensitive, so `/Users` and `/users` can resolve to different resources or to a not-found response. Lowercase paths remove that ambiguity. Hyphens separate words inside a segment, as in `/authorized-users`, because they read clearly and need no encoding. Spaces never appear literally in a URI, and percent-encoded spaces in a path indicate a naming mistake rather than a style choice.

### Put Actions in the HTTP Method

The method carries the operation, so the path carries only the resource. Reading uses `GET`, creating a member of a collection uses `POST`, replacing a resource uses `PUT`, applying a partial change uses `PATCH`, and removing a resource uses `DELETE`. Some operations do not map cleanly to a resource state change, such as sending a password reset email or approving a claim. Modeling the outcome as a sub-resource, for example creating a password reset request with `POST /password-resets`, keeps the interface consistent without inventing verb paths.

| Request | Meaning |
| --- | --- |
| `GET /customers/1042` | Read one customer |
| `GET /customers?region=west` | List customers, filtered |
| `POST /customers` | Create a customer |
| `PATCH /customers/1042` | Update part of one customer |
| `DELETE /customers/1042` | Remove one customer |

### Use the Query String for Refinement

Filtering, sorting, searching, and pagination belong in the query string because they refine a collection rather than identify a different resource. Parameters such as `status`, `sort`, `page`, and `page_size` keep the path stable while clients vary the view. Identity belongs in the path. A design that identifies a customer through `/customers?id=1042` wastes the structure the path provides and complicates caching and linking.

## Versioning and Backward Compatibility

A public URI should remain available once clients depend on it. Compatible changes, such as adding a response field, need no new URI. Breaking changes need a versioning strategy. Placing the version in the path, as in `/v1/customers`, is the most visible approach. Header-based versioning keeps paths clean but hides the contract from logs. Either works when applied consistently, with older versions supported for a stated period.

When a URI must move, the server redirects the old address to the new one. A permanent redirect uses status `301` or `308`, and a temporary redirect uses `302` or `307`. The `308` and `307` codes preserve the request method, which matters for requests that carry a body. Redirects protect stored links, but they are a migration tool, not a substitute for designing stable paths in the first place.

## Common Pitfalls

The same mistakes appear in API reviews across organizations.

- Embedding verbs in paths, such as `/getCustomerById`, which duplicates the HTTP method and blocks uniform caching and tooling.
- Mixing singular and plural collection names, which forces clients to memorize exceptions.
- Exposing internal database keys or file paths that reveal implementation details and constrain future storage changes.
- Returning sensitive data in query strings, which then persist in logs, proxies, and browser history.
- Designing paths around the current database schema instead of the resources clients actually reason about.
- Changing a published path without a redirect or a version plan, which breaks every stored integration at once.

## Key Takeaways

- A URI identifies a resource, the HTTP method states the operation, and the response carries a representation of the resource state.
- A URL locates a resource, a URN names it persistently, and URI is the general term covering both.
- Representations should be understandable, complete enough for nested structures, and able to link to related resources.
- Collections use plural nouns, paths stay lowercase with hyphen-separated words, and identifiers appear as path segments.
- Filtering, sorting, and pagination belong in the query string, while identity belongs in the path.
- Published URIs are commitments, so breaking changes need versioning and moved resources need proper redirects.

## Resources

- MDN Web Docs, URL Glossary — https://developer.mozilla.org/en-US/docs/Glossary/URL
- RFC 3986, Uniform Resource Identifier (URI): Generic Syntax — https://www.rfc-editor.org/rfc/rfc3986
- RFC 9110, HTTP Semantics — https://www.rfc-editor.org/rfc/rfc9110
- Microsoft Learn, REST API Design Best Practices — https://learn.microsoft.com/en-us/azure/architecture/best-practices/api-design
