---
title: "ProPDF, a PDF product for teams"
kind: job
order: 4
company: "Transmedia"
role: "Senior software engineer (contract)"
period: "April 2026 to today"
summary: "A PDF product sold as a service. I built its accounts, roles and seat billing, shipped its PDF Reader, and lead its architecture decisions."
result: "PDF Reader shipped end to end, for files of any size and in 33 locales"
tools: ["WorkOS", "Stripe", "MongoDB", "Azure Service Bus", "REST", "Claude Code"]
links: []
page: true
seoTitle: "ProPDF: accounts, seat billing and a PDF reader"
description: "My work on ProPDF at Transmedia: accounts and roles for teams, seat billing with Stripe, a PDF reader without a file-size limit, and the architecture."
---

## Two systems that count the same seats

ProPDF is a PDF product sold as a service. I built the layer that serves many customers from one system and keeps them apart. Every workspace is its own organization in WorkOS, the service that handles sign-in. Roles decide what a member may do.

Customers pay per seat through Stripe, so two systems keep a seat count, and two counts can drift apart. Stripe reports every change to ProPDF, which then corrects its own number.

The limits of a plan are enforced on the server, where files are converted and edited. A limit that only the browser knows is easy to get around.

## A reader without a file-size limit

I shipped the PDF Reader from start to finish. A page is drawn only when it is needed, and search results arrive while the search is still running. A note in a large file is saved as an addition, without writing the whole file again. The reader opens files with a password, works on phones and comes in all 33 locales.

## Faster pages, and a build that ran out of memory

I went through the front end to make it faster: analytics and heavy services now load later, and a page becomes interactive piece by piece. After that I debugged and fixed the production build, which was running out of memory on the build server. I also delivered PDF Maker and the analytics for workspaces, together with reliability fixes to the outbox and to Azure Service Bus, the parts that pass messages on.

## Running cost against speed of delivery

I lead the architecture and stack decisions, and I weigh what a choice costs to run against how fast it lets us deliver. One of them turned the reverse proxy into an API gateway. I also wrote internal tools that create the Stripe plans, the WorkOS roles and the database indexes, and I set up Claude Code with documentation of the project.
