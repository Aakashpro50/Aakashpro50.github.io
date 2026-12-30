# Akash Das · Browser tools and automation

[Open the portfolio](https://aakashpro50.github.io/)

## PayloadShift · Webhook JSON diff

Check a webhook before a changed field quietly breaks an automation. Compare two JSON samples, find affected n8n expressions and export a Markdown review. Runs offline in the browser or from a Node.js command line.

**[Try the example](https://aakashpro50.github.io/payloadshift/)** · [Source and CLI](https://github.com/Aakashpro50/Aakashpro50.github.io/tree/main/payloadshift) · [Example report](https://github.com/Aakashpro50/Aakashpro50.github.io/blob/main/payloadshift/examples/review.md)

[![PayloadShift showing three potential breaks in a webhook](https://raw.githubusercontent.com/Aakashpro50/Aakashpro50.github.io/main/payloadshift/preview.png)](https://aakashpro50.github.io/payloadshift/)

## FlowBrief for n8n

[Generate a setup checklist](https://aakashpro50.github.io/n8n-flowbrief/) from a workflow export before handing it to a teammate. [Browse the source](https://github.com/Aakashpro50/Aakashpro50.github.io/tree/main/n8n-flowbrief).

## More projects

- [PromptLens](https://github.com/Aakashpro50/prompt-lens-magic) generates four image prompts from one idea.
- [Stock Sense](https://github.com/Aakashpro50/stock-sense-ai) analyzes a local CSV of historical prices.
- [Portfolio](index.html) includes creator tools, finance calculators and browser games. Project images live in [assets](assets/).

## Local preview

Run `python3 -m http.server 8000 --bind 127.0.0.1` from the repository root. Visit [the portfolio](http://localhost:8000/) or [FlowBrief](http://localhost:8000/n8n-flowbrief/). The portfolio loads external assets. FlowBrief also works directly from its HTML file.
