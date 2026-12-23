---
new: true
submit: false
layout: templates/help-doc.liquid
title: "Math equations & Mermaid diagrams"
description: "Turn on KaTeX math and Mermaid diagrams in Settings, then render equations and flowcharts right in the preview."
keywords: markdown math, katex markdown, mermaid diagrams, latex equations, flowchart markdown, Coffee and Fun
url: help/markdown-editor-math-and-diagrams/
isHelp: true
product: markdown-editor
app: Markdown Editor
category: Writing tools
img: /assets/images/social/help/markdown-editor-math-and-diagrams.png
date: 2026-07-31T12:00:00.000Z
updated: 2026-12-23T06:58:00.000Z
time: 3 min read
related:
  - title: "Formatting toolbar & shortcuts"
    url: /help/markdown-editor-formatting-and-shortcuts/
  - title: "Export, print & share to AI"
    url: /help/markdown-editor-export-print-share/
tags:
  - help
  - markdown-editor
---

## Turn them on

1. Open **More actions → Settings → Writing**.
2. Enable **Render math in previews** or **Render diagrams in previews**.
3. Try the examples below in **Read** or **Split**.

## Write math with KaTeX

For inline math, type `$e = mc^2$`. For an equation on its own line, use double dollars.

```
$$
\int_0^\infty e^{-x^2} dx = \frac{\sqrt{\pi}}{2}
$$
```

KaTeX comes with the editor, so the preview works offline.

## Draw diagrams with Mermaid

Use a fenced code block with the `mermaid` language tag.

````
```mermaid
graph TD
  A[Idea] --> B{Good?}
  B -->|yes| C[Write it]
  B -->|no| D[Coffee first]
```
````
