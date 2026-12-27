---
title: "One event platform for six data sources"
kind: job
order: 1
company: "Fidenz Technologies"
role: "Architect of the platform"
summary: "An event platform on Kafka. Six data sources write to it, and 5 to 10 programs read from each of them without getting in each other's way."
result: "Six sources, each read by 5 to 10 consumers"
tools: ["Kafka", "Java", ".NET", "Docker", "Kubernetes"]
links: []
page: true
seoTitle: "Kafka event platform for six data sources"
description: "How I designed an event-sourcing platform on Kafka at Fidenz Technologies: six high-volume data sources, and 5 to 10 consumers reading from each of them."
---

## Six sources with five to ten readers each

At Fidenz, high volumes of events arrive from six data sources. Each source has between 5 and 10 consumers, the programs that read its events and act on them. Connected one by one, that would be 30 to 60 links to build and keep working.

I designed the platform that sits in the middle. It is built on Apache Kafka, which keeps events after they have been read. A source writes an event once, and every consumer reads it when it is ready. A consumer that joins later changes nothing for the source.

## The events themselves are the record

The platform uses event sourcing. Many systems store only the current state of things. Here the stored events are the record of what happened, and the current state is worked out from them.

This puts weight on the first design. An event that has been written stays as it is, and every consumer depends on where to find it. My part was that design: which topics exist, a topic being a named stream of events, and which consumers read them.

## Twelve services, two of them shipped alone

In the same role I contributed to 12 microservices in Java and .NET, which run in Docker containers on Kubernetes. I shipped two of them from start to finish on my own. They are designed to scale horizontally: more load is met with more copies of a service.
