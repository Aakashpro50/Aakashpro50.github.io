# FlowBrief for n8n

**[Try the interactive example](https://aakashpro50.github.io/n8n-flowbrief/)** · [Example JSON](examples/digest.json) · [Generated Markdown](examples/handover.md)

Handing a workflow to a teammate? FlowBrief reads an n8n JSON export and builds a checklist of credentials to reconnect, variables to map, disabled nodes to review and schedules to verify. No sign-in, API key or installation.

![Sample handover with a scheduled RSS workflow and two accounts](preview.png)

## Try it in one minute

1. Start with the built-in reading list example. The last step is disabled. See which account it uses.
2. Tick a task, then open **Markdown** to see the change. **Download .md** saves a copy including your progress.
3. Drop your own [workflow export](https://docs.n8n.io/workflows/export-import/) onto the page. Toggle original names locally to match generated IDs to nodes. The exported brief keeps the generated IDs.

## Privacy and limits

The HTML runs locally with no network requests for processing. It never executes workflows. Reports omit original labels, parameters, credential names and IDs. Structure and recognized services can still reveal business details. Check before sharing. Clearing or reloading resets progress.

One workflow per file, up to 5 MiB, 1,000 nodes and 5,000 resolved connections. Node IDs follow export order excluding sticky notes. Account counts group credential references by kind and ID or name. They may differ from the number of people or services. Custom nodes have generic labels. Trigger detection and variable checks are heuristics. This cannot validate credentials or certify a successful run.

## Offline and command line

Save [index.html](https://raw.githubusercontent.com/Aakashpro50/Aakashpro50.github.io/main/n8n-flowbrief/index.html) and open it offline. For the CLI, use Node.js 24 from this directory. No dependencies.

```sh
node cli.mjs examples/digest.json > brief.md
node --test tests/core.test.mjs
node build.mjs
```

Edit the parser in [core.mjs](core.mjs) or the UI in [app.mjs](app.mjs), [template.html](template.html) and [style.css](style.css). Rebuild index.html after changes.

## Contribute a node

[Suggest a missing integration](https://github.com/Aakashpro50/Aakashpro50.github.io/issues/new). Include its public node type, the expected checklist action and a synthetic example. Keep real exports and secrets private. Pull requests should include a regression test and rebuilt page.

Independent project by [Akash Das](https://github.com/Aakashpro50).
