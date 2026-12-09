---
title: "Understanding HTTP methods in REST"
description: "An overview of the six HTTP methods used in REST — GET, PUT, DELETE, POST, OPTIONS, and PATCH — and what each one does to a resource."
pubDate: 2019-11-29
author: "nitendratech"
updatedDate: 2026-12-08
category: "Core Tech & Programming"
subcategory: "REST APIs"
draft: false
tags: ["rest-api", "software-engineering", "web-development"]
image: "/images/featured/http-methods-rest.jpg"
imageAlt: "Understanding HTTP methods in REST"
---

There are mainly six HTTP methods defined by [REST APIs](/blog/restful-web-services/). We will go through each of them, along with two ideas that make them easier to use correctly: safety and idempotency. Once you understand those two properties, choosing between POST, PUT, and PATCH stops being guesswork.

## GET

GET provides read-only access to a resource. GET operations are safe: they read the resource content and must not change anything on the server — fetching a user profile, listing orders, or searching products are all GET requests.

Because GET is safe, browsers, proxies, and caches may repeat it or serve a cached copy — which is why you should never use GET to delete or update something: a web crawler or a browser prefetch could trigger it by accident.

## PUT

PUT creates a new resource or updates/replaces an existing one. With PUT, the client supplies the full representation of the resource, and the server stores exactly that. If you PUT a user object with only a name and an email, any fields you left out, such as the phone number, are replaced or cleared. PUT is for full replacement, not for small edits.

PUT is idempotent: sending the same PUT request once or ten times leaves the resource in the same state, so it is safe to retry after a network failure.

## DELETE

It removes a resource. A successful DELETE usually returns `200 OK` with a body, or `204 No Content` with no body. DELETE is also idempotent: deleting a resource that is already gone leaves the system unchanged, so clients can safely retry it.

## POST

It creates a new resource or triggers an action that does not fit the other methods. Unlike PUT, the client does not decide the resource's URL: the server creates the resource and returns its location, typically in the `Location` header with `201 Created`. POST is also appropriate for actions that are not simple resource updates, such as submitting a form or starting a background job.

POST is neither safe nor idempotent. Sending the same POST twice usually creates two resources, which is why a double-clicked submit button can create a duplicate order. Good APIs protect against this with idempotency keys, but the method itself offers no guarantee.

## OPTIONS

It lists the supported operations on a resource, and it should be read-only. Browsers also send OPTIONS requests automatically as CORS preflight checks before a cross-origin request, to ask which methods and headers are allowed.

## PATCH

It updates or modifies part of a resource. Where PUT replaces the whole resource, PATCH applies a partial change: send only the fields you want to change, and the rest stay as they are. For example, to change just a user's email address, a PATCH with `{"email": "new@example.com"}` is the appropriate choice; a PUT would require sending the entire user object again.

PATCH is not guaranteed idempotent by the specification, although many APIs implement it that way when the patch sets fields to fixed values. A relative change, such as incrementing a counter, gives a different result each time — do not retry it blindly.

## Safety and Idempotency at a Glance

| Method | Safe | Idempotent |
| ------ | ---- | ---------- |
| GET | Yes | Yes |
| PUT | No | Yes |
| DELETE | No | Yes |
| POST | No | No |
| PATCH | No | No* |
| OPTIONS | Yes | Yes |

\* PATCH is idempotent in practice when it sets absolute values.

## POST vs PUT vs PATCH: Choosing the Right One

The choice comes down to three questions: do you know the resource's URL in advance? If so, use PUT; if the server assigns it, use POST. Are you sending the complete resource or only the changed fields? A complete resource means PUT, while changed fields only means PATCH. Is it safe to repeat the request? PUT and DELETE are safe to retry, whereas POST is not.

## Trying Each Method with curl

You can exercise any REST API from the terminal with `curl`; the examples below assume a local API on port 3000.

```bash
# GET: read a user
curl -X GET http://localhost:3000/users/42

# POST: create a user (server assigns the id)
curl -X POST http://localhost:3000/users \
  -H "Content-Type: application/json" \
  -d '{"name": "Nitendra", "email": "nitendra@example.com"}'

# PUT: fully replace the user
curl -X PUT http://localhost:3000/users/42 \
  -H "Content-Type: application/json" \
  -d '{"name": "Nitendra Gautam", "email": "nitendra@example.com", "role": "admin"}'

# PATCH: change only the email
curl -X PATCH http://localhost:3000/users/42 \
  -H "Content-Type: application/json" \
  -d '{"email": "new@example.com"}'

# DELETE: remove the user
curl -X DELETE http://localhost:3000/users/42

# OPTIONS: ask what the resource supports
curl -X OPTIONS http://localhost:3000/users/42 -i
```

For requests with a body, `Content-Type: application/json` tells the server how to parse what you sent, and `Accept: application/json` tells it what format you want back. A server that cannot understand the body should answer `400 Bad Request`; an unsupported method should get `405 Method Not Allowed`.

## Common Status Codes

- **200 OK** — the request succeeded; the standard response for GET and for PUT, PATCH, or DELETE with a body.
- **201 Created** — a new resource was created, usually by POST. Check the `Location` header for its URL.
- **204 No Content** — success with nothing to return, common for DELETE and some PUT or PATCH responses.
- **400 Bad Request** — the request was malformed, for example invalid JSON or a missing field.
- **404 Not Found** — the resource does not exist at that URL.
- **405 Method Not Allowed** — the resource exists, but this method is not supported on it. The response usually includes an `Allow` header listing the supported methods.

## Common Mistakes

**Using GET to change state.** A GET that deletes a record or increments a counter is likely to cause serious problems: caches, crawlers, and browser prefetching can trigger GET requests without the user asking, and each one repeats the side effect.

**Confusing PUT and PATCH.** Sending a partial object with PUT can remove fields you did not include, because PUT means full replacement. Using PATCH to replace the whole resource leaves stale fields behind. Decide which semantic you need first, then pick the method.

**POST for everything.** Routing every operation through POST works, but it loses the benefits of idempotent retries, safe caching of reads, and clear intent. Use the method that matches the operation.

**Ignoring status codes.** Returning `200 OK` for every outcome, including errors, forces clients to parse the body to find out what happened. Use the proper status code so clients and monitoring tools can understand the result without reading the payload.

## Related Reading

- [Rest API HTTP Response and Request Codes](/blog/rest-api-http-response-codes/) — Commonly used HTTP status codes in REST APIs — from 200 OK to 500 Internal Server Error — plus the components of an HTTP request and an HTTP response.
- [Introduction to curl Command on Linux](/blog/curl-command-linux/) — A beginner's guide to the curl command on Linux — transferring data with supported protocols, viewing response headers, downloading files, basic…
- [Restful Web service URI](/blog/restful-webservice-uri/) — A URI identifies each resource in a REST API.
- [Atlassian JIRA REST Java Client(JRJC) Library](/blog/atlassian-jira-rest-jrjc-library/) — How to use the Atlassian JIRA REST Java Client (JRJC) library in Java — adding the Maven dependencies, authenticating with basic HTTP…
- [Atlassian Jira REST API](/blog/atlassian-jira-rest-api/) — The important Jira REST APIs and JQL for finding project and issue metadata — getting issue details, project details, project metadata, and custom…

## Key Takeaways

- GET and OPTIONS are safe and read-only; PUT, POST, PATCH, and DELETE change state.
- PUT and DELETE are idempotent and safe to retry; POST is not, so repeating it can create duplicates.
- POST creates a resource when the server assigns the URL; PUT fully replaces one at a known URL; PATCH changes only the fields you send.
- Send `Content-Type: application/json` with a JSON body, and `Accept` to ask for the response format you want.
- Return the right status code: `200` for success, `201` for a created resource, `204` for no content, `400` for a bad request, `404` for a missing resource, `405` for an unsupported method.

## Resources

- [RFC 9110 — HTTP Semantics (methods, status codes)](https://www.rfc-editor.org/rfc/rfc9110.html)
- [MDN Web Docs — HTTP request methods](https://developer.mozilla.org/en-US/docs/Web/HTTP/Reference/Methods)
- [REST API Tutorial — HTTP methods](https://restfulapi.net/http-methods/)

---

*Originally published on nitendratech.com on 2019-11-29, updated 2022-06-06.*
