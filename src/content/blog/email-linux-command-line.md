---
title: "How to Send Email from Linux Command Line on Linux?"
description: "How to send email from the Linux command line with the mail command — adding a subject and body, sending file contents, and using the -c and -b options for CC and BCC."
pubDate: 2019-06-10
author: "nitendratech"
updatedDate: 2026-12-08
category: "Core Tech & Programming"
subcategory: "Linux"
tags: ["linux", "operating-systems", "programming"]
image: "/images/featured/email-linux-command-line.jpg"
imageAlt: "How to Send Email from Linux Command Line on Linux?"
---
Sending email from the Linux command line is a standard part of automation work. Batch jobs fail at 2 a.m., backup scripts finish, Spark jobs complete, and someone needs to know. A short email from the script itself is often the simplest alerting channel available, and it works from a [bash script](/blog/bash-script/), a cron entry, or an interactive shell. This post covers the common command-line mail tools, how to send a subject, a body, file contents, and attachments, and the part that trips up most people today: why mail sent directly from a server usually never arrives, and how SMTP relays fix it.

## The Tools: mail, mailx, sendmail, and mutt

Several programs can send mail from the command line, and they sit at different layers.

- **`mail` / `mailx`** is the user-facing command found on most distributions. On modern systems it is usually provided by the `mailutils` or `s-nail` package. It composes a message and hands it to the local mail system for delivery.
- **`sendmail`** is the classic mail transfer agent (MTA) interface. Even when Postfix or Exim is the actual server, a `sendmail` command exists for compatibility. It accepts a fully formatted message on standard input.
- **`mutt`** is a terminal mail client. It is scriptable and handles attachments and MIME types well, which makes it popular for sending reports with files attached.
- **`msmtp`** and similar lightweight clients do not run a mail server at all. They forward mail to an external SMTP server, which is the right model for most cloud virtual machines, as explained below.

The critical point is that `mail` and `sendmail` do not deliver email to the internet by themselves. They submit the message to a local MTA, and something must be configured to move it from there to the recipient's mail server using the Simple Mail Transfer Protocol (SMTP).

## Sending a Basic Email

The simplest form sends a message with a subject and no body. The `-s` option sets the subject, and the final argument is the recipient.

```bash
mail -s "Hello world" user@example.com < /dev/null
```

Redirecting from `/dev/null` matters in scripts. Without input, some versions of `mail` wait interactively for the message body and a terminating dot, which hangs an automated job.

To add a body, pipe text into the command:

```bash
echo "The nightly load finished successfully." | mail -s "Nightly load status" user@example.com
```

Here `echo` produces the body, the pipe sends it to `mail` as standard input, and `-s` sets the subject. For a multi-line body, a heredoc is cleaner and easier to maintain in a script:

```bash
mail -s "Job failure alert" oncall@example.com <<EOF
The daily ingestion job failed on $(hostname) at $(date).
Check the log at /var/log/jobs/ingestion.log for details.
EOF
```

## Sending File Contents and Attachments

To email the contents of a log or report file as the message body, redirect the file into the command:

```bash
mail -s "Daily report" user@example.com < /home/reports/daily.txt
```

Sending the file as an attachment is different, and support depends on the tool. The `mailx` implementation from `s-nail` and GNU `mailutils` accept an `-a` option for attachments:

```bash
echo "Report attached." | mail -s "Daily report" -a /home/reports/daily.csv user@example.com
```

Mutt handles attachments natively and is the more predictable choice across distributions:

```bash
echo "Report attached." | mutt -s "Daily report" -a /home/reports/daily.csv -- user@example.com
```

The `--` separator tells mutt that the attachment list has ended and the recipient follows. Always test attachment syntax on the target machine, because the `mail` command's options vary between implementations.

## CC, BCC, and Sender Address

The `-c` option adds carbon-copy recipients and `-b` adds blind carbon-copy recipients. Both accept comma-separated addresses.

```bash
echo "Deployment finished." | mail -s "Deployment status" \
  -c manager@example.com -b audit@example.com team@example.com
```

The sender address defaults to the local user and hostname, something like `root@server1`. Recipient mail systems treat such addresses with suspicion because the domain usually has no mail records. Most tools let you set the sender explicitly. With `mailx`, the `-r` option sets the From address:

```bash
echo "Deployment finished." | mail -s "Deployment status" \
  -r "alerts@example.com" team@example.com
```

Use a sender address on a domain you control and that is authorized to send, for the reasons covered next.

## Why Direct Sending Usually Fails Today

In the early internet, any server could connect to a recipient's mail server on port 25 and hand over a message. That era is over. Spam and abuse changed the rules, and a message sent directly from a typical Linux server today will usually be rejected or filed as spam. There are four reasons.

First, cloud providers block outbound port 25 by default to prevent spam, so the connection often never leaves the virtual machine. Second, receiving servers check whether the sending IP address is authorized for the domain through SPF records, whether the message carries a valid DKIM signature, and what the domain's DMARC policy says. A bare server satisfies none of these. Third, residential and cloud IP ranges carry poor sending reputations, and many are on blocklists. Fourth, the recipient server expects the sending host to have matching forward and reverse DNS records, which a default virtual machine does not.

The practical consequence is simple: do not try to run your own outbound mail delivery from an application server. Relay through a service that is set up for it.

## Configuring an SMTP Relay

The standard pattern is to point the local mail tools at an authenticated SMTP relay. Options include your organization's mail gateway, a cloud provider's mail service such as Amazon SES, or a transactional email provider. The server authenticates to the relay on port 587 with credentials, and the relay handles signing, reputation, and delivery.

The lightweight client `msmtp` is built for exactly this. A minimal configuration in `~/.msmtprc` looks like this:

```text
defaults
auth on
tls on
tls_trust_file /etc/ssl/certs/ca-certificates.crt

account relay
host smtp.example.com
port 587
from alerts@example.com
user alerts@example.com
password your-password-here

account default : relay
```

With that in place, `msmtp` can be used directly, and tools such as `mail` and `mutt` can be configured to use it as their sendmail replacement. If Postfix is already installed, the equivalent is setting `relayhost` and SASL authentication in its configuration. Either way, the script that sends the alert does not change; only the delivery path underneath it becomes legitimate. Follow your organization's email policy for sender domains and approved relays, and keep credentials in a protected file with restrictive permissions, never in the script itself.

## Debugging When Mail Does Not Arrive

When a scripted email goes missing, check in this order. First, confirm the command itself succeeded by checking its exit code and running it interactively with verbose output where supported. Second, inspect the local mail queue with `mailq` and the mail log, typically `/var/log/mail.log` or the systemd journal, for deferral or rejection messages. Third, verify the relay path: can the host resolve and connect to the relay on port 587, and are the credentials valid? Fourth, check the receiving side, including spam folders, and confirm the From domain's SPF and DKIM records cover the relay you are sending through.

Most failures reduce to one of three causes: port 25 blocked with no relay configured, authentication failure to the relay, or the message accepted by the relay but rejected downstream for authentication alignment. The mail log almost always says which one it is.

## Related Reading

- [How to Use Word Count(wc) Command In Linux?](/blog/linux-wc-command/) — How to use the Linux wc (word count) command — its syntax and common options (-l, -c, -L), with examples counting lines, bytes, and the longest…
- [Running Spring Boot Application from a Command Line](/blog/spring-boot-app-command-line/) — How to run a Spring Boot application from the command line with Maven — packaging it as a jar to launch with java -jar, or running it directly…
- [What is MAC Address?](/blog/mac-address/) — What a MAC address is — the 48-bit hardware address assigned to a network interface controller (NIC), its hexadecimal format and vendor OUI,…
- [How to Run SQL Query Using Bash Script and Command-Line?](/blog/sql-query-bash-script/) — How to run MySQL queries from the Linux command line and bash scripts — single and multiple queries, passing variables, suppressing column…
- [How to use Command Line Arguments in Bash Script?](/blog/command-line-arguments-bash-script/) — How to pass command line arguments to a Bash shell script and access them inside it — the basic syntax, a worked example, and the special script…

## Key Takeaways

- `mail` and `mailx` compose messages; `sendmail` is the MTA interface; `mutt` is best for attachments; `msmtp` forwards to an external relay.
- Pipe a body with `echo` or a heredoc, redirect a file for log contents, and use `-c` and `-b` for CC and BCC.
- Always set a real sender address on a domain you control with the `-r` option or tool configuration.
- Direct delivery from a server fails today because of port 25 blocks, SPF/DKIM/DMARC checks, and IP reputation.
- Relay through an authenticated SMTP service on port 587; the sending script stays the same.
- Debug with the exit code, `mailq`, and the mail log before changing the script.

## Resources

- GNU Mailutils manual — https://mailutils.org/manual/
- msmtp documentation — https://marlam.de/msmtp/
- Postfix documentation — http://www.postfix.org/documentation.html
- Mutt manual — http://www.mutt.org/doc/manual/

---

*Originally published on nitendratech.com on 2019-06-10, updated 2024-02-19.*
