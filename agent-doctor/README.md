# Agent Doctor

[Open the browser demo](https://aakashpro50.github.io/agent-doctor/) · [Save the offline HTML file](https://raw.githubusercontent.com/Aakashpro50/Aakashpro50.github.io/main/agent-doctor/index.html)

A local-first log triage utility for AI agents, automation workflows, and API integrations. Paste plain-text logs or one JSON object per line; get categorized failure **signals**, sample line numbers, and concrete suggested next checks. Unlike a generic chatbot, it never sends your logs to a model or automatically executes a recovery action.

## Try it

Download this repository (Code → Download ZIP), extract, and open `index.html` directly in a modern browser. No dependencies, account, API key or server.

1. Use the synthetic Example or paste/load your own local logs.
2. Analyse logs. Review the line numbers against the original input.
3. Read the next-check suggestions. They are hypotheses, not confirmed root causes.
4. Copy or download the derived Markdown report for a ticket or teammate. Original log messages, keys, URLs and request IDs are not reproduced.

## Supported signals

13 deterministic categories: explicit quota/billing, authentication, permission, context limit, rate limit or 429, bad request / tool parameters, JSON parsing, model/resource not found, timeout, network, upstream service failure, conflict/idempotency, agent recursion limit. A line can match more than one. A bare 429 is ambiguous; check whether a provider reports quota or request rate. An explicit insufficient-quota error takes precedence.

JSON Lines uses known status/message/error fields, not arbitrary nested payloads. The plain text scanner recognizes labelled HTTP statuses and error phrases, not arbitrary numbers. Informational levels without error evidence are skipped conservatively. Malformed JSON-looking lines and unknown error-like lines are reported for local review; absence of recognized signals is **not** proof of health.

Troubleshooting guidance is based on [HTTP Semantics (RFC 9110)](https://www.rfc-editor.org/rfc/rfc9110.html), standard status meanings, and conservative debugging practices. Verify provider-specific errors against the provider's current documentation. The utility cannot check account limits, execute a request, evaluate a tool, inspect an endpoint, confirm a diagnosis, or guarantee safe retries.

## CLI

Node.js 22+ recommended. No dependencies.
```sh
node cli.mjs examples/agent.log
node cli.mjs examples/agent.log --json
node build.mjs
node --test core.test.mjs ui.test.mjs
```

Outputs contain derived fixed category labels, counts, and sample line numbers, not raw text. Invalid input or limits exit with status 2. For machine integration, use JSON output and handle unknowns. Do not automatically retry from this report.

## Privacy and limitations

No network calls, external assets, analytics or persistent storage. The prompt remains in the tab until cleared or closed. The report does not echo log substrings, but derived counts and line locations may still disclose incident details, so review before sharing. Logs containing secrets should be processed locally and not copied into public issues. This is NOT a full log parser, general secret redactor, LLM debugger, or a provider-specific support replacement. It handles up to 1 MiB and 20,000 lines; multi-line stack traces and other formats may be missed or misclassified. Exact categories may overlap.

## Validation

45 core tests including 300 randomized mixed-log cases; 7 UI wiring tests using a small DOM harness (not an actual browser); CLI example and deterministic build passed. Browser rendering / mobile layout verification is pending because the build environment has no functioning Chromium binary. Do not claim an actual browser test until one is performed. See `QA.txt`.

## Contribute

Change `core.mjs` for rules, `app.template.html` for the UI, and rebuild `index.html`. Add synthetic test fixtures for false positives, missing signals, malformed data and privacy. Use no real customer logs.

© 2027 Akash Das · MIT.
