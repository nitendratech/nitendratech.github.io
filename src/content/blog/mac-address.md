---
title: "What is MAC Address?"
description: "What a MAC address is — the 48-bit hardware address assigned to a network interface controller (NIC), its hexadecimal format and vendor OUI, whether a device can have multiple MAC addresses, and the ifconfig command to display it."
pubDate: 2021-09-03
author: "nitendratech"
updatedDate: 2026-12-08
category: "Core Tech & Programming"
subcategory: "Linux"
tags: ["linux", "operating-systems", "programming"]
image: "/images/featured/mac-address.jpg"
imageAlt: "What is MAC Address?"
---

MAC or Media Access Control address is a hardware address that is assigned to a network interface controller/(NIC) that is used in the same network segment. They are mostly used in IEEE 802 networking technologies like Ethernet, Wi-Fi, and Bluetooth. They are also known as a burned-in addresses, or as Ethernet hardware addresses, hardware addresses, or physical addresses.

## What does a MAC address look like?

MAC addresses are written in the form of Hexadecimal digits. This address is 48-bit in length and is stored in the firmware of the network interface card. They are globally unique addresses. it means every hardware address is unique. Each network card vendor gets it to share addresses by using a pattern in the address. First 24 bits of the MAC address belongs to the hardware vendor and next 24 bit is the address of the hardware. They typically include the manufacturer identifier known as organizationally Unique Identifier(OUI).

MAC address is a 12 digit hexadecimal number in which two digits(an octet) are separated by either colon or hyphen.

Example: This is a sample MAC address. 00:07:C2:1C:5C:04 or 00-07-C2-1C-5C-04

The 48 bits divide into two halves with different owners. The first 24 bits are the Organizationally Unique Identifier, or OUI, assigned to the manufacturer by the IEEE. The second 24 bits are a serial number assigned by the manufacturer to that specific card.

## MAC Address vs IP Address

A MAC address and an IP address solve different problems at different layers of the network stack. The MAC address works at the data link layer, layer 2 of the OSI model. It delivers frames between devices on the same local network segment. The IP address works at the network layer, layer 3. It routes packets between networks, across routers, and across the internet.

The two addresses cooperate on every packet a device sends. A laptop that opens a website needs the IP address of the web server to route the packet across the internet, and it needs the MAC address of its local gateway router to deliver the frame across the local segment. The Address Resolution Protocol, or ARP, maps the gateway's IP address to its MAC address on IPv4 networks. IPv6 uses Neighbor Discovery for the same job. The MAC address does not change, because it belongs to the hardware.

## Can a Device have Multiple MAC address?

Yes. A MAC address for a device is unique for each network interface. It means if I connect to the internet using Wi-Fi and Ethernet, my laptop can have two MAC addresses associated with it, one for the Wi-Fi adapter and one for the Ethernet adapter.

Every interface carries its own address. A laptop with Wi-Fi, Ethernet, and Bluetooth has at least three MAC addresses, one per interface. The device as a whole has no single MAC address.

## Unicast, Multicast, and Broadcast Addresses

Not every MAC address identifies a single interface. The least significant bit of the first octet distinguishes unicast from multicast addresses. A multicast address, with that bit set to one, identifies a group of interfaces. A unicast address, with that bit set to zero, identifies one specific interface, and a frame sent to it is delivered to that interface alone.

The broadcast address is the special case of multicast where every bit is set to one: FF:FF:FF:FF:FF:FF. A frame sent to the broadcast address is delivered to every interface on the local segment. ARP requests use the broadcast address because the sender does not yet know the MAC address it is looking for. Broadcast traffic is cheap on a small network and expensive on a large one, because every device must process every broadcast frame.

## Locally Administered Addresses and MAC Spoofing

The second-least significant bit of the first octet marks an address as locally administered. A universally administered address, with that bit set to zero, is the burned-in address assigned by the manufacturer. A locally administered address, with that bit set to one, is assigned by software, usually by the operating system or a virtualization platform. Virtual machines, containers, and some privacy features use locally administered addresses so that a virtual interface can have a stable address that does not collide with any physical hardware.

That software control is also what makes MAC spoofing possible. Any administrator can change the MAC address an interface reports, using a command or a configuration file. Spoofing has legitimate uses. A virtual machine that migrates between hosts keeps its address so existing connections survive. A device that randomizes its MAC address on each Wi-Fi network protects the owner's privacy.

## Finding Your MAC Address

Below is the command that displays your MAC address.

```
% ifconfig -a
en5: flags=8863<UP,BROADCAST,SMART,RUNNING,SIMPLEX,MULTICAST> mtu 1500
	ether  00:07:C2:1C:5C:04
	inet6 fe80::bede:58f0:ae00:2122%en5 prefixlen 64 scopeid 0x4
	status: active
```

The `ether` line shows the MAC address of the interface. The link-local address starts with `fe80::` and is valid only on the local segment.

The `ifconfig` command is deprecated on Linux. The equivalent command is `ip link`, which lists every interface with its MAC address on the `link/ether` line, and `ip addr` adds the IPv4 and IPv6 addresses assigned to each interface.

## Related Reading

- [Install Docker on Mac OS X](/blog/install-docker-macosx/) — How to install Docker Desktop on Mac OS X — downloading the Docker.dmg, installing it, and verifying the setup with the hello-world container,…
- [How to Send Email from Linux Command Line on Linux?](/blog/email-linux-command-line/) — How to send email from the Linux command line with the mail command — adding a subject and body, sending file contents, and using the -c and -b…
- [What is  Spark Shared Variables?](/blog/shared-variables-spark/) — What Spark shared variables are and how broadcast variables and accumulators let tasks share data across nodes in parallel operations.
- [Linux Networking Commands](/blog/linux-networking-commands/) — Useful Linux networking commands — ssh, telnet, sftp, and ftp for remote access, scp for securely copying files between hosts, uname and hostname…
- [How can anyone Navigate on Linux using CD Command?](/blog/navigating-linux/) — How to navigate the Linux filesystem with the cd command — changing directories, going to a specific path, returning home with the tilde symbol,…
- [How to Use Word Count(wc) Command In Linux?](/blog/linux-wc-command/) — How to use the Linux wc (word count) command — its syntax and common options (-l, -c, -L), with examples counting lines, bytes, and the longest…

## Key Takeaways

- A MAC address is a 48-bit hardware address assigned to a network interface controller, used for delivery within a single network segment.
- The first 24 bits form the Organizationally Unique Identifier of the manufacturer, and the remaining 24 bits identify the specific card.
- MAC addresses work at the data link layer for local delivery, while IP addresses work at the network layer for routing between networks.
- A device has one MAC address per network interface, so a laptop with Wi-Fi and Ethernet has at least two.
- The broadcast address FF:FF:FF:FF:FF:FF reaches every interface on the segment, and multicast addresses reach a defined group.
- Locally administered addresses are assigned by software, which enables virtual machines and Wi-Fi privacy randomization, and also makes MAC spoofing possible.
- A MAC address is an identifier, not a credential, so MAC filtering alone is not real network security.
- The `ifconfig` command is deprecated on Linux in favor of `ip link`, which shows the same `link/ether` address.

## Resources

- IEEE Standards Association, Guidelines for Use of Extended Unique Identifier (EUI) — https://standards.ieee.org/products-programs/regauth/
- IETF RFC 826, An Ethernet Address Resolution Protocol — https://www.rfc-editor.org/rfc/rfc826.txt
- Linux man-pages, ip-link(8) — https://man7.org/linux/man-pages/man8/ip-link.8.html
- IEEE 802.3 Ethernet Working Group — https://www.ieee802.org/3/

---

*Originally published on nitendratech.com on 2021-09-03, updated 2021-08-31.*
