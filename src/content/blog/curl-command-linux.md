---
title: "Introduction to curl Command on Linux"
description: "A beginner's guide to the curl command on Linux — transferring data with supported protocols, viewing response headers, downloading files, basic authentication, POST and PUT requests, and debugging with verbose output."
pubDate: 2019-06-28
author: "nitendratech"
updatedDate: 2026-12-08
category: "Core Tech & Programming"
subcategory: "Linux"
tags: ["linux", "operating-systems", "programming"]
image: "/images/featured/curl-command-linux.jpg"
imageAlt: "Introduction to curl Command on Linux"
---

The curl command transfers data to or from a server using a URL, without requiring manual interaction. It is powered by the libcurl library and is available on Linux, macOS, and Windows, which makes it a dependable tool for testing APIs, downloading files, and automating transfers inside a [bash script](/blog/bash-script/). For data engineers, curl is often the fastest way to answer a practical question: whether an endpoint is reachable, what status code and headers it returns, and whether a payload is accepted before that logic is built into a pipeline.

Curl is a transfer tool rather than a browser. It does one transfer well, exposes the details through options and exit codes, and composes cleanly with shell pipelines.

## Protocols Supported by Curl

Curl supports many protocols, including HTTP and HTTPS, FTP and FTPS, SFTP and SCP, FILE, LDAP and LDAPS, IMAP and IMAPS, POP3 and POP3S, SMTP, DICT, GOPHER, RTMP, and RTSP. The exact set depends on how the installed build was compiled, so the version output on a given machine is the authoritative list for that machine. In practice, most engineering work uses HTTPS for APIs and file downloads, with SFTP or SCP appearing in older file-exchange integrations.

When the URL has no scheme, curl can guess the protocol from the host name, with HTTP as the default. Explicit schemes are still the correct habit in scripts, because a guessed protocol can send traffic in an unintended form.

## Viewing Response Headers

Headers carry the status code, content type, caching instructions, and other metadata that determine how a response should be handled. Two options cover the common cases. The include option prints the response headers followed by the body, which is useful when both are needed. The head option requests headers only, which is useful for checking whether a resource exists, how large it is, or where it redirects, without downloading the body.

```bash
curl -i https://example.com/data/car-list.json
curl -I https://example.com/data/car-list.json
```

Reading headers carefully prevents a frequent misdiagnosis. A request can complete successfully at the transfer level while the server returns an error status such as 404 or 500 with an error page as the body. By default, curl does not treat an HTTP error status as a failed transfer, because the transfer itself succeeded. Scripts that must fail on HTTP errors should use the fail option, which makes curl return a non-zero exit code for server error responses instead of saving the error page as if it were data.

## Downloading Files

Given only a URL, curl writes the response body to standard output. That behavior is convenient for piping content into another command, and it is also why downloading a binary file without an output option fills the terminal with unreadable data. Two options save the body to a file instead. The output option takes an explicit file name, while the remote-name option uses the file name from the URL.

```bash
curl -o car-list.json https://example.com/data/car-list.json
curl -O https://example.com/data/car-list.json
```

During a download, curl displays a progress meter with transferred size, speed, and estimated time remaining. The silent option suppresses the progress meter and error messages, which is appropriate in scheduled jobs where the output would only fill logs. Silence should be paired with deliberate error handling, however, because a silent failure in an automated pipeline can otherwise look like a successful run that produced no data. Combining silent operation with the fail option and checking the exit code gives a script both quiet logs and honest failure reporting.

Large downloads benefit from two further options. The continue option resumes an interrupted transfer instead of restarting it, where the server supports range requests. The retry option repeats a transfer after transient failures such as timeouts and certain server error responses, with increasing delays between attempts. Retries should be bounded and should respect the nature of the request, since automatically repeating a non-idempotent operation can duplicate its effect.

## Authentication

Curl supports basic authentication through the user option, which takes a user name and password separated by a colon. Many APIs instead use bearer tokens or API keys sent in a header, which curl sends with the header option. Both forms need careful handling in scripts: credentials placed directly on the [command line](/blog/email-linux-command-line/) can be visible in process listings and shell history, so production automation should read secrets from a protected source such as a secrets manager or a restricted configuration file rather than embedding them in the script.

```bash
curl -u username:password https://example.com/protected
curl -H "Authorization: Bearer <token>" https://example.com/api/records
```

Transport security is part of authentication hygiene. Credentials and tokens should only be sent over HTTPS, and the option that disables certificate verification should never become a permanent fixture in a script. That option exists for controlled debugging against test systems with self-signed certificates. Leaving it in place removes the protection that confirms the client is talking to the intended server.

## Submitting Data with POST and PUT Requests

Curl sends request bodies with the data option, which implies a POST request unless another method is specified. The header option sets the content type so the server knows how to interpret the body. JSON APIs expect the application/json content type, while traditional HTML forms use application/x-www-form-urlencoded. Sending a JSON body with the wrong content type is a common cause of avoidable 400 and 415 responses.

```bash
curl -X POST https://example.com/api/records \
  -H "Content-Type: application/json" \
  -d '{"id": 1, "firstName": "Nitendra", "lastName": "Gautam"}'

curl -X PUT https://example.com/api/records/1 \
  -H "Content-Type: application/json" \
  -d @record.json
```

Reading the body from a file with the at-sign form keeps large payloads out of the command line and makes the exact bytes reviewable before they are sent. For file uploads, the form option builds multipart form data, which is the encoding browsers use for upload forms. Choosing between a raw data body and multipart form data is dictated by the API contract, not by preference, so the API documentation should settle the question before the first test request.

## Debugging with Verbose Output

When a request fails in a way the status code does not explain, the verbose option shows the connection process, the request headers sent, and the response headers received. This output separates the layers of a failure. A name resolution error points at DNS, a connection refusal points at the host or port, a certificate error points at TLS configuration, and a well-formed HTTP error response means the network path worked and the problem sits in the application or the request itself.

```bash
curl -v https://example.com/api/records
```

Verbose output can include authorization headers, so it should be treated as sensitive when it is pasted into tickets or chat. Redacting credentials before sharing a transcript is a small step that prevents a debugging session from becoming a credential leak.

## Using Curl Safely in Scripts

A production script should state its expectations explicitly. It should set a connection timeout and a maximum transfer time so a hung endpoint cannot block a pipeline indefinitely. It should fail on HTTP error statuses, check the exit code, and write downloads to a temporary file that is moved into place only after the transfer succeeds, so downstream steps never read a partial file. It should also verify what it downloaded where integrity matters, using a published checksum when one is available.

These habits turn curl into a reliable pipeline component and ensure failed transfers are detected immediately rather than discovered later as missing or corrupt data.

---


## Related Reading

- [Understanding HTTP methods in REST](/blog/http-methods-rest/) — An overview of the six HTTP methods used in REST — GET, PUT, DELETE, POST, OPTIONS, and PATCH — and what each one does to a resource.
- [Linux Networking Commands](/blog/linux-networking-commands/) — Useful Linux networking commands — ssh, telnet, sftp, and ftp for remote access, scp for securely copying files between hosts, uname and hostname…
- [How to List Running Processes in Linux?](/blog/list-running-processes-linux/) — How to list running processes in Linux with the ps command and the top utility — viewing all processes with ps -ef and ps aux, and reading details…
- [How to Run SQL Query Using Bash Script and Command-Line?](/blog/sql-query-bash-script/) — How to run MySQL queries from the Linux command line and bash scripts — single and multiple queries, passing variables, suppressing column…

## Key Takeaways

- Curl transfers data by URL across many protocols, and explicit schemes keep scripts predictable.
- Use the include and head options to inspect status codes and headers before trusting a response body.
- Add the fail option in scripts, because curl otherwise treats an HTTP error page as a successful transfer.
- Send JSON with the correct content type, read large payloads from files, and keep credentials out of command lines and logs.
- Use verbose output to separate DNS, connection, TLS, and application failures, and redact credentials before sharing it.

## Resources

- Curl project, curl man page — https://curl.se/docs/manpage.html
