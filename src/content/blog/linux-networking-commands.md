---
title: "Linux Networking Commands"
description: "Useful Linux networking commands — ssh, telnet, sftp, and ftp for remote access, scp for securely copying files between hosts, uname and hostname for host information, ifconfig for configuring a network interface, ping to check if a host is reachable, and wget for downloading files."
pubDate: 2019-09-27
author: "nitendratech"
updatedDate: 2026-12-08
category: "Core Tech & Programming"
subcategory: "Linux"
tags: ["linux", "operating-systems", "programming"]
image: "/images/featured/linux-networking-commands.jpg"
imageAlt: "Linux Networking Commands"
---

Most data engineering work happens on machines you never sit in front of. The cluster that runs your Spark jobs, the server that hosts your Hive metastore, the virtual machine where you test a pipeline — you reach all of them over a network, from a terminal. A small set of Linux networking commands covers almost everything you do there: logging into a remote host, moving files between hosts, checking which machine you are on, looking at network interfaces, testing whether a host is reachable, and downloading files. This post walks through those commands with examples you can try on any Linux machine.

## Logging Into Remote Hosts with SSH

`ssh` (Secure Shell) is the standard way to log into a remote Linux host. It encrypts everything sent between your machine and the server, including your password, so nobody watching the network can read it.

```bash
ssh username@hostname
```

If the server listens on a port other than the default port 22, pass it with `-p`:

```bash
ssh -p 2222 username@192.168.1.50
```

For day-to-day work, key-based authentication is better than typing a password every time. You generate a key pair once on your own machine and copy the public key to the server. After that, `ssh` logs you in without asking for a password, which is also what makes it possible for scripts and automation tools to connect on their own. The common pattern is to create the key with `ssh-keygen` and copy it with `ssh-copy-id`:

```bash
ssh-keygen -t ed25519
ssh-copy-id username@hostname
```

One practical habit is worth adopting: when a command is going to run for a long time on the remote host, run it inside a terminal multiplexer such as `tmux` or `screen`, or start it with `nohup`. A plain `ssh` session ends when your connection drops, and any command running in it is killed with the session.

## Telnet: Know It, Then Avoid It

`telnet` also logs you into a remote host, and on very old systems it was the only option:

```bash
telnet hostname
```

Do not use it for real work. Telnet sends everything — including your username and password — in plain text. Anyone on the same network can read it. SSH does the same job with encryption, so there is no reason to choose telnet on a modern system. The only remaining use for telnet is as a quick connectivity test: `telnet hostname 80` can tell you whether a port is open, because it tries to connect and reports success or failure. Even for that, tools like `nc` (netcat) or `curl` are better choices.

## Transferring Files: SFTP, FTP, and SCP

Moving files between hosts is a daily task — a jar file to the cluster, a sample dataset to a server, a log file back to your laptop. Three commands cover this, and only two of them are safe.

`sftp` is the file-transfer part of SSH. It gives you an interactive prompt where you can list remote directories, upload files with `put`, and download them with `get`, all over an encrypted connection:

```bash
sftp username@hostname
sftp> put local-file.csv /home/username/data/
sftp> get /home/username/results/output.csv .
```

`ftp` is the older protocol that does the same thing without encryption. Like telnet, it sends your credentials in plain text. Use `sftp` instead whenever the server supports SSH, which is almost always.

`scp` is the simplest option when you only need to copy one file or directory. It uses SSH underneath, so the transfer is encrypted.

```bash
Syntax: scp -P <port_no> <file_location_with_name> <user-name>@<ip-address>:<remote-location-to-copy>
```

```bash
Example: Copying file from local to remote
scp file1.tar.bz2 hduser@192.168.133.128:/home/hduser/
```

To copy a whole directory, add `-r`. To copy a file back from the remote host to your machine, swap the two sides:

```bash
scp -r /home/user1/project/ hduser@192.168.133.128:/home/hduser/
scp hduser@192.168.133.128:/home/hduser/output.csv /home/user1/
```

## Checking Host Information: uname and hostname

When you are logged into several machines at once, it is easy to lose track of which terminal is which. Two small commands answer that question.

`uname` prints information about the operating system kernel:

```bash
~$uname
Linux
~$uname -a :prints the system information in Details
Example:
nitendragautam@Nemo:/home$ uname -a
Linux Nemo 4.4.0-43-Microsoft #1-Microsoft Wed Dec 31 14:42:53 PST 2014 x86_64 x86_64 x86_64 GNU/Linux
```

`uname -a` shows the kernel name, the hostname, the kernel version, and the hardware architecture in one line. The plain `uname` output, just `Linux`, is rarely useful on its own, but the `-a` form is the quick way to confirm what kind of system you are on — useful when a command behaves differently on two servers and you suspect they run different kernels.

`hostname` prints the name of the machine you are logged into:

```bash
~$hostname :prints the system hostname
Example:
 $~hostname
Nemo
~$hostname -f : prints the full hostname
Example:

nitendragautam@Nemo:/mnt/c/Users/nitendratech$ hostname -f
Nemo.localdomain
```

The short name is what you see in the shell prompt. The `-f` flag prints the fully qualified domain name, which is the name other machines use to reach this one. When a pipeline fails with a host-specific error, the hostname is usually the first thing you check so you know where the failure actually happened.

## Viewing Network Interfaces: ifconfig and the Modern ip Command

`ifconfig` shows and configures network interfaces — the IP address, netmask, broadcast address, and MAC address of each interface on the machine:

```bash
$ ifconfig
lo: flags=73<UP,LOOPBACK,RUNNING>  mtu 1500
        inet 127.0.0.1  netmask 255.0.0.0
        inet6 ::1  prefixlen 128  scopeid 0xfe<compat,link,site,host>
        loop  (Local Loopback)
        RX packets 0  bytes 0 (0.0 B)
        RX errors 0  dropped 0 overruns 0  frame 0
        TX packets 0  bytes 0 (0.0 B)
        TX errors 0  dropped 0 overruns 0  carrier 0  collisions 0

wifi0: flags=4163<UP,BROADCAST,RUNNING,MULTICAST>  mtu 1500
        inet 195.167.0.12  netmask 255.255.255.0  broadcast 191.158.0.255
        inet6 2605:6000:8a53:1600:9140:dc9d:65e4:5d67  prefixlen 64  scopeid 0x0<global>

        inet6 fe80::9140:dc9d:65e4:5d67  prefixlen 64  scopeid 0xfd<compat,link,site,host>
        ether d0:57:7b:c2:c8:38  (Ethernet)
        RX packets 0  bytes 0 (0.0 B)
        RX errors 0  dropped 0 overruns 0  frame 0
        TX packets 0  bytes 0 (0.0 B)
        TX errors 0  dropped 0 overruns 0  carrier 0  collisions 0
```

One important note: `ifconfig` is deprecated on modern Linux distributions. It comes from the old `net-tools` package, which has not been maintained for years, and many current distributions no longer install it by default. The modern replacement is the `ip` command from the `iproute2` package, which covers everything `ifconfig` did and more:

```bash
ip addr show        # show IP addresses, the replacement for ifconfig
ip link show        # show interfaces and their state (up/down, MTU, MAC address)
ip route show       # show the routing table
ip addr show eth0   # details for one interface only
```

If you are following an old tutorial that uses `ifconfig`, translate it to `ip addr` and you will get the same information in a format that works everywhere. The `ip` command also handles things `ifconfig` never could, such as multiple IP addresses on one interface and policy routing. Learn `ip` first; treat `ifconfig` as a legacy command you may still meet on older servers.

## Checking Reachability with ping

`ping` sends ICMP echo requests to a host and reports how long each reply takes. It answers the simplest debugging question: is this host reachable from here, and how slow is the connection?

```bash
$~ ping www.google.com
PING www.google.com (172.217.6.132) 56(84) bytes of data.
64 bytes from dfw25s16-in-f4.1e100.net (172.217.6.132): icmp_seq=2 ttl=53 time=17.1 ms
64 bytes from dfw25s16-in-f4.1e100.net (172.217.6.132): icmp_seq=3 ttl=53 time=16.1 ms
^C
--- www.google.com ping statistics ---
3 packets transmitted, 2 received, 33% packet loss, time 2007ms
rtt min/avg/max/mdev = 16.107/16.649/17.191/0.542 ms
```

A reply time in the tens of milliseconds is normal for a nearby internet host. If `ping` reports 100% packet loss, the host may be down, the network path may be broken, or a firewall may be blocking ICMP traffic. Many servers block ping while still serving traffic normally, so a failed ping is a clue rather than a verdict. Limit the number of packets with `-c` so the command ends on its own instead of running until you stop it with Ctrl+C:

```bash
ping -c 4 db-server.internal
```

## Downloading Files with wget

`wget` downloads files from the web to disk, which is how you fetch a tarball, a sample dataset, or a driver jar onto a server that has no browser:

```bash
wget <url Link>:retrieve/download webpages to disk

Example: wget http://mirrors.gigenet.com/apache/hadoop/common/hadoop-2.8.2/hadoop-2.8.2.tar.gz
```

Two options make `wget` much more useful in scripts. `-c` resumes an interrupted download instead of starting over, which matters for large files on an unreliable connection. `-q` runs quietly so your logs stay clean. `curl` is the other common download tool; `wget` is slightly simpler for saving a file, while `curl` is more flexible when you need to set headers or test an API endpoint:

```bash
wget -c https://downloads.apache.org/spark/spark-3.5.0/spark-3.5.0-bin-hadoop3.tgz
curl -O https://downloads.apache.org/spark/spark-3.5.0/spark-3.5.0-bin-hadoop3.tgz
```

## Related Reading

- [Linux Admin Commands](/blog/linux-admin-commands/) — Important Linux admin commands for monitoring processes and memory — listing processes with ps, checking uptime, killing processes, monitoring…
- [Introduction to curl Command on Linux](/blog/curl-command-linux/) — A beginner's guide to the curl command on Linux — transferring data with supported protocols, viewing response headers, downloading files, basic…
- [Most Useful Apache Hadoop HDFS Commands](/blog/apache-hadoop-hdfs-commands/) — A practical reference of the most useful Hadoop HDFS shell commands — creating directories, listing, copying, moving, and removing files, checking…
- [Important Homebrew Commands](/blog/important-homebrew-commands/) — A quick reference of important Homebrew commands for installing, upgrading, listing, and removing packages and cask applications from the command…
- [File Movement in Linux](/blog/file-movement-linux/) — How to copy, move, and rename files in Linux using the cp and mv commands — the basic syntax for each, with source-to-destination examples.
- [Most Useful Vi Text Editor Commands](/blog/most-useful-vi-text-editor-commands/) — The most useful Vi text editor commands — operation modes, starting Vi, saving and quitting files, Vi parameters, deleting content, and cursor…

## Key Takeaways

- Use `ssh` for logging into remote hosts and `scp` or `sftp` for moving files — all three encrypt the connection.
- Avoid `telnet` and `ftp`. They send credentials in plain text, and SSH-based tools do the same jobs securely.
- `uname -a` and `hostname -f` tell you which machine and kernel you are working on, which is the first step in debugging a host-specific problem.
- `ifconfig` is deprecated. Learn the `ip` command instead: `ip addr`, `ip link`, and `ip route`.
- `ping -c 4 <host>` checks reachability, but a blocked ping does not always mean the host is down.
- `wget -c` downloads and resumes large files; `curl` is the flexible alternative for APIs and custom headers.

## Resources

- OpenSSH Manual Pages — https://www.openssh.com/manual.html
- Linux `ip` Command Documentation (iproute2) — https://man7.org/linux/man-pages/man8/ip.8.html
- Linux `ping` Manual Page — https://man7.org/linux/man-pages/man8/ping.8.html
- GNU Wget Manual — https://www.gnu.org/software/wget/manual/wget.html
- cURL Documentation — https://curl.se/docs/

---

*Originally published on nitendratech.com on 2019-09-27, updated 2024-08-03.*
