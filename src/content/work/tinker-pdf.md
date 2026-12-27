---
title: "tinker-pdf, a PDF engine from scratch"
kind: own
name: "tinker-pdf"
light: "#FF7A2F"
order: 1
role: "Creator and maintainer"
period: "August 2026 to today"
summary: "An open-source engine that opens, draws, edits and writes PDF files, in Rust and without third-party packages."
result: "Identical test pages on Linux, macOS, Windows and WebAssembly"
tools: ["Rust", "WebAssembly", "C FFI", "libFuzzer", "GitHub Actions"]
links:
  - label: "Source code"
    url: "https://github.com/ravindu-rev/tinker-pdf"
  - label: "The engineering rules"
    url: "https://github.com/ravindu-rev/tinker-pdf/blob/main/docs/rulings.md"
  - label: "How identical pixels are tested"
    url: "https://github.com/ravindu-rev/tinker-pdf/blob/main/docs/features/determinism.md"
page: true
seoTitle: "tinker-pdf: a PDF engine in Rust, from scratch"
description: "Why my PDF engine does its own arithmetic, what identical pixels on four systems cost, and the macOS test that had never started. Open source, in Rust."
---

## Nothing borrowed inside the engine

I started tinker-pdf in August 2026. One rule is strict: the engine uses no third-party packages. Pictures, fonts and encryption are handled by code from one public repository. EPUB books, XPS files and comic archives become real PDF documents first, and everything after that step is shared. Programs in C, Python, JavaScript, .NET, Go, Ruby and Java can use the engine too.

## The same pixels on four systems

Two computers can disagree in the last digit of a sine. After rounding, that digit can become a pixel you see. So the engine has its own functions for sines, logarithms and powers, and the build fails if drawing code calls the ones of the operating system.

Shapes are filled with whole numbers. Each row of pixels is sampled at sixteen fixed heights, which gives the same answer on every processor. The price is quality on edges that are almost flat, where the worst pixel is off by 14.7 steps on a scale of 255. A comment in the code used to say that the error was always below one step. I measured it, the comment was wrong, and now it gives the real number.

## The test that had never started

The pixel comparison was also set up for macOS, but nobody had watched it run. When I did, the job had been stopping at an earlier check for at least five runs, so the comparison had never started. I repaired the job. Now it also searches its own log for the line that says the comparison passed, and fails if the line is missing.

## Coding agents work under my rules

I work on this engine with coding agents, under written rules. No test may be weakened to make a build pass. If a change would make something worse that works today, the agent stops and asks me, and my answer becomes a rule in the repository.

## What to know before you use it

The engine has no release so far, so you compile it yourself. The latest work is on the `develop` branch. No outside program judges the output. That is a rule as well, and its price is that a mistake in how I read the PDF standard could stay unnoticed.
