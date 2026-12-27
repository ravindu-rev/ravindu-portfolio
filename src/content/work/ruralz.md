---
title: "Ruralz, an API gateway in Go"
kind: own
name: "Ruralz"
light: "#3FCF7F"
order: 3
role: "Creator and maintainer"
period: "September 2026 to today"
summary: "An open-source API gateway. It stands in front of other services, checks each request and passes it on, and can be upgraded while requests arrive."
result: "Traffic keeps flowing when the control plane is down"
tools: ["Go", "WebAssembly", "Raft", "gRPC", "React", "Helm"]
links:
  - label: "Source code"
    url: "https://github.com/ravindu-rev/ruralz"
  - label: "The decision records"
    url: "https://github.com/ravindu-rev/ruralz/tree/main/docs/adr"
page: true
seoTitle: "Ruralz: an open-source API gateway in Go"
description: "Three decisions in my open-source API gateway and what each one costs: documents before code, a protocol of its own, and upgrades while requests arrive."
---

## Seventeen decisions before the first line of Go

An API gateway is the server in front of other services. It checks who is calling and passes each request on. I started Ruralz in September 2026 by writing documents. When the first Go file arrived, 17 decision records were already in the repository. Each one names the options, the choice and its price. The documents still lead. If they do not answer a question, nobody guesses: I decide, and the answer goes into the document.

## A change arrives whole or not at all

The gateways carry the traffic, and a control plane sends them their configuration. A common protocol for this job sends a configuration in parts, in a careful order. I chose a protocol of my own, in which it arrives as one signed piece. A gateway checks the piece and switches over in a single step, so it never runs half of a change. The price is that I maintain the specification and both ends of it, and no standard client can read it.

No request waits for the control plane. If it is down, the rules cannot be changed for a while, and requests still go through.

## Replacing the program while requests arrive

An upgrade starts the new version next to the old one, on the same ports. A small program in the Linux kernel keeps new connections on the old process until the new one reports that it is ready.

I turned down two simpler ways. Stopping the old version first leaves a gap. Leaving out the kernel program resets the connections that still wait in the old queue. My choice works on Linux only. And if the new process crashes just after the old one has closed its ports, that server refuses connections until somebody starts it again.

## What is not there yet

Version 0.2.2 came out on 25 December 2026. The configuration format is still marked as alpha, gRPC and WebSocket are planned, and I have published no speed measurements.
