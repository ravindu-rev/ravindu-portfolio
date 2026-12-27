---
title: "Sightline, a map of what a change touches"
kind: own
name: "Sightline"
light: "#3D8BFF"
order: 2
role: "Creator and maintainer"
period: "First released in November 2026"
summary: "An open-source tool that draws a C#, TypeScript or JavaScript code base as a map, so you can see what a change will touch."
result: "An edit in a 40-project code base shows in 1 second, down from 70"
tools: ["C#/.NET", "Roslyn", "TypeScript compiler", "Node.js", "Model Context Protocol", "GitHub Actions"]
links:
  - label: "Try it in the browser"
    url: "https://sightline.revington.co"
  - label: "Source code"
    url: "https://github.com/ravindu-rev/sightline"
  - label: "Package on NuGet"
    url: "https://www.nuget.org/packages/Co.Revington.Sightline"
page: true
seoTitle: "Sightline: see what a code change will touch"
description: "How I built a code map that draws a line only when it is sure, reads a second language without a second map, and shows an edit in 1 second instead of 70."
---

## A line only when there is exactly one answer

Sightline draws a code base as a map, so you can see what a change will touch before you make it. That only helps if the lines are right. When a web page calls an HTTP address, Sightline connects the call to a method on the server only if exactly one method fits. If several fit, or none, the call stays marked as outbound. The price is that some real connections are missing from the map.

## A second language without a second map

The first version read C#, with the C# compiler itself. TypeScript has its own compiler, which runs on Node.js. I kept it in a separate process that reports the same kind of facts about each file as the C# part does. The map, the checks and the pull request comments work on those facts and treat both languages alike. The price is a second program to install: without Node.js, the TypeScript part of the map is missing, and a warning says so.

## The demo is the tool itself

The demo on the website is the page of the real tool. A script runs Sightline on a small sample shop, records what it sends, and gives that recording to the page. The demo cannot promise something the tool does not do. The script also refuses to publish a recording that contains a file path from the machine it ran on.

## Seventy seconds, then one

On the first large code bases, the page froze. I moved the layout into a web worker, a second thread of the browser, and let a flow stop after 160 steps. In an open-source shop system with 40 projects, an edit had taken 70 seconds to appear. After that work it took one.

## What it leaves out

Sightline reads C#, TypeScript and JavaScript, and nothing else so far. Connections that exist only while a program runs, for example through reflection, are listed as not followed.
