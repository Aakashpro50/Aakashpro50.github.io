# Prompt Budget Studio

[Open the browser demo](https://aakashpro50.github.io/prompt-budget-studio/) · [Save the offline HTML file](https://raw.githubusercontent.com/Aakashpro50/Aakashpro50.github.io/main/prompt-budget-studio/index.html)

**Review repeated AI context before paying to send it.** A dependency-free, offline browser utility and CLI for anyone writing long prompts, coding instructions, or agent handoffs.

## Try it

Download this repository (Code → Download ZIP), extract it, and open `index.html` in your browser. No sign-in, API key, installation or server. The bundled example is synthetic.

1. Paste a prompt or load a plain text file.
2. Scan for exact repeated prose paragraphs. Fenced code and obvious structural blocks are skipped.
3. Review each candidate. Nothing is selected automatically; confirm only the repeats that really are redundant.
4. Copy or download the revised text. Compare exact character counts and plan rough input tokens/cost with your own settings.

Unlike destructive prompt rewriting, the original remains in its own editor. Core output is assembled by removing only selected source ranges. Intentional repetition, dynamic prompt templates, and nuanced semantics still require judgment. The tool leaves separator whitespace rather than guessing which formatting to normalize.

## Budget estimate, not model tokenizer

The estimate divides Unicode code points by the editable characters-per-token ratio and rounds up. The default ratio of 4 is a planning convention, not a guarantee. Actual model tokenization varies by language, emoji, code and model. Exact character and UTF-8 byte counts are deterministic; the token and USD figures are estimates. The price field uses **your** current USD per million input tokens. No hard-coded model pricing, quota claims or estimated output cost. Account/system messages, history, hidden instructions, tool calls and other modalities are excluded.

## CLI

Node.js 22+ recommended. No dependencies.
```sh
node cli.mjs examples/prompt.txt
node cli.mjs examples/prompt.txt --remove=1 > reviewed.txt
node --test core.test.mjs
node build.mjs
```

Audit shows candidate text and positions so it is not safe to publish automatically. CLI removes only explicitly listed candidates. Invalid input/selection exits 2. Browser text areas may normalize line endings; the CLI preserves original separators for valid UTF-8 input.

## Safety & privacy

Everything runs locally; no API requests, analytics, cookies, storage or external dependencies. Source text stays in the current tab until closed. Clipboard and downloaded files are local and can contain sensitive text. It cannot verify semantic equivalence, detect every kind of code/structured format, or guarantee token savings. Never treat repeated instructions as redundant without checking their intended importance.

Boundaries: 512 KiB UTF-8 input, 200 candidate results per scan (additional candidates counted), exact identical prose only. Fences, short/structured blocks, leading indentation, common markers and inline code are skipped conservatively. The scanner doesn't implement a full Markdown or programming language parser.

## Contribute

Edit `core.mjs` for the deterministic logic or `index.template.html` for UI. Run the dependency-free tests and rebuild `index.html`. Include synthetic fixtures in reports, never real prompts containing secrets or customer data.

© 2027 Akash Das · MIT license.
