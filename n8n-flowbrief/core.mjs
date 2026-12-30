// Only fixed vocabulary and generated indices enter the public report.
// Keep user-supplied strings, including unknown node types, out of it.
const names = new Map(
  Object.entries({
    manualTrigger: "Manual trigger",
    scheduleTrigger: "Schedule",
    cron: "Cron",
    webhook: "Webhook",
    formTrigger: "Form trigger",
    emailReadImap: "Inbox",
    gmailTrigger: "Gmail trigger",
    telegramTrigger: "Telegram trigger",
    executeWorkflowTrigger: "Sub-workflow trigger",
    errorTrigger: "Error trigger",
    googleSheetsTrigger: "Sheets trigger",
    slackTrigger: "Slack trigger",
    httpRequest: "HTTP request",
    code: "Code",
    function: "Function",
    functionItem: "Function item",
    set: "Edit fields",
    if: "If",
    switch: "Switch",
    merge: "Merge",
    splitInBatches: "Loop over items",
    filter: "Filter",
    sort: "Sort",
    limit: "Limit",
    aggregate: "Aggregate",
    wait: "Wait",
    gmail: "Gmail",
    emailSend: "Send email",
    googleSheets: "Google Sheets",
    googleDrive: "Google Drive",
    slack: "Slack",
    telegram: "Telegram",
    discord: "Discord",
    notion: "Notion",
    airtable: "Airtable",
    postgres: "Postgres",
    mySql: "MySQL",
    redis: "Redis",
    rssFeedRead: "RSS feed",
    executeWorkflow: "Run sub-workflow",
    respondToWebhook: "Webhook response",
    chatTrigger: "Chat trigger",
    agent: "AI agent",
    lmChatOpenAi: "OpenAI chat model",
    openAi: "OpenAI",
    lmChatGoogleGemini: "Gemini chat model",
    memoryBufferWindow: "Simple memory",
  }),
);
const record = (v) => v !== null && typeof v === "object" && !Array.isArray(v);
const nonempty = (v) => typeof v === "string" && v.trim().length > 0;
const id = (i) => "N" + String(i + 1).padStart(2, "0");
const fail = (message) => {
  throw new Error(message);
};
export const maxBytes = 5 * 1024 * 1024;
export function parse(text) {
  if (new TextEncoder().encode(text).length > maxBytes)
    fail("File exceeds the 5 MB limit.");
  let data;
  try {
    data = JSON.parse(text.replace(/^\uFEFF/, ""));
  } catch {
    fail("Invalid JSON. Download a fresh workflow export and try again.");
  }
  if (Array.isArray(data) && data.length === 1) data = data[0];
  if (!record(data) || !Array.isArray(data.nodes) || !data.nodes.length)
    fail("Choose one n8n workflow with a non-empty nodes array.");
  if (data.nodes.length > 1000) fail("Up to 1,000 nodes are supported.");
  if (!record(data.connections)) fail("Missing or invalid connections object.");
  return data;
}

export function inspect(text) {
  const data = parse(text);
  const byName = new Map(),
    nodes = [],
    edges = [],
    tasks = [],
    accounts = new Map();
  const add = (title, note, ids = []) => tasks.push({ title, note, ids });
  for (const n of data.nodes) {
    if (!record(n) || !nonempty(n.type) || !nonempty(n.name))
      fail("Each node needs a name and type.");
    if (byName.has(n.name))
      fail("Duplicate node names make the routing ambiguous.");
    if (n.type === "n8n-nodes-base.stickyNote") {
      byName.set(n.name, null);
      continue;
    }
    const base = n.type.startsWith("n8n-nodes-base.");
    const builtin = base || n.type.startsWith("@n8n/n8n-nodes-langchain.");
    const key = builtin ? n.type.split(".").pop() : "external";
    const node = {
      id: id(nodes.length),
      label: names.get(key) || (builtin ? "Other built-in" : "External node"),
      disabled: n.disabled === true,
      trigger:
        /Trigger$/.test(key) ||
        ["webhook", "cron", "emailReadImap"].includes(key),
    };
    nodes.push(node);
    byName.set(n.name, node.id);
    if (n.credentials != null && !record(n.credentials))
      fail("Invalid credential reference.");
    for (const [kind, ref] of Object.entries(n.credentials || {})) {
      // Group shared credentials by kind and id. Do not merge unnamed references by accident.
      const value = record(ref) ? (ref.id ?? ref.name) : ref;
      const token = JSON.stringify([
        kind,
        nonempty(value) || typeof value === "number" ? value : null,
        nonempty(value) || typeof value === "number" ? null : node.id,
      ]);
      if (!accounts.has(token)) accounts.set(token, []);
      accounts.get(token).push(node.id);
    }
    const params = JSON.stringify(n.parameters ?? {});
    if (/\$env\b|\$vars\b|process\.env\b/.test(params))
      add(
        "Map variables",
        "Check environment and project variables in the destination.",
        [node.id],
      );
    if (!builtin)
      add(
        "Review external node",
        "Verify the package, version and permissions before installing.",
        [node.id],
      );
    if (["cron", "scheduleTrigger"].includes(key))
      add(
        "Confirm the schedule",
        "Check the destination timezone and next run time.",
        [node.id],
      );
    if (key === "webhook" || key === "formTrigger")
      add(
        "Update the inbound URL",
        "Check authentication and point the sender to the new production URL after testing.",
        [node.id],
      );
    if (key === "httpRequest")
      add(
        "Review HTTP request",
        "Verify the endpoint, method, headers and retry behavior with test data.",
        [node.id],
      );
    if (["code", "function", "functionItem"].includes(key))
      add(
        "Read custom code",
        "Review dependencies, data access and side effects before running.",
        [node.id],
      );
    if (key === "executeWorkflow")
      add(
        "Reconnect sub-workflow",
        "Map the referenced workflow to its new ID.",
        [node.id],
      );
  }
  if (!nodes.length) fail("No executable nodes found.");
  let broken = 0;
  const invalid = () =>
    fail("Invalid connection structure. Use an unedited n8n export.");
  for (const [name, channels] of Object.entries(data.connections)) {
    if (!record(channels)) invalid();
    for (const [channel, outputs] of Object.entries(channels)) {
      if (!Array.isArray(outputs)) invalid();
      outputs.forEach((links, index) => {
        if (links === null) return;
        if (!Array.isArray(links)) invalid();
        for (const link of links) {
          if (!record(link) || !nonempty(link.node)) invalid();
          const from = byName.get(name),
            to = byName.get(link.node);
          if (!from || !to) {
            broken++;
            continue;
          }
          if (edges.length >= 5000)
            fail("Up to 5,000 connections are supported.");
          const port = link.index ?? 0;
          if (!Number.isSafeInteger(port) || port < 0 || port > 10000)
            invalid();
          edges.push({
            from,
            to,
            output: index + 1,
            input: port + 1,
            kind: channel === "main" ? "Main" : "Auxiliary",
          });
        }
      });
    }
  }
  const connected = new Set(edges.flatMap((e) => [e.from, e.to]));
  const isolated = nodes.filter((n) => !connected.has(n.id)).map((n) => n.id);
  const disabled = nodes.filter((n) => n.disabled).map((n) => n.id);
  if (broken)
    add(
      "Repair missing endpoints",
      broken + " connection(s) reference missing or excluded nodes.",
    );
  if (isolated.length && nodes.length > 1)
    add(
      "Check isolated nodes",
      "Confirm these nodes are intentionally disconnected.",
      isolated,
    );
  if (disabled.length)
    add(
      "Review disabled nodes",
      "Decide which should stay disabled in the destination.",
      disabled,
    );
  if (!nodes.some((n) => n.trigger && !n.disabled))
    add(
      "Identify the entry point",
      "No enabled trigger was recognized. Check how this workflow starts.",
    );
  if (record(data.pinData) && Object.keys(data.pinData).length)
    add(
      "Review pinned data",
      "Remove saved samples before sharing the original workflow or testing live inputs.",
    );
  if (data.settings?.errorWorkflow)
    add(
      "Reconnect error handling",
      "Check the destination error workflow and notification owner.",
    );
  const credentials = [...accounts.values()].map((ids, i) => ({
    title: "Connect account " + (i + 1),
    note: "Select a destination credential and test access for these nodes.",
    ids,
  }));
  add(
    "Run a controlled test",
    "Keep publishing off. Use synthetic input and test destinations, then check each branch and failure path.",
  );
  add(
    "Assign an owner",
    "Record who receives errors and how to stop the workflow before enabling it.",
  );
  return {
    nodes,
    edges,
    accounts: accounts.size,
    tasks: [...credentials, ...tasks],
    broken,
  };
}

export function markdown(r, done = new Set()) {
  return [
    "# n8n workflow handover",
    "",
    r.nodes.length +
      " nodes · " +
      r.edges.length +
      " connections · " +
      r.accounts +
      " credential groups",
    "",
    "Node IDs follow export order, excluding sticky notes. Original labels and values are omitted.",
    "",
    "## Setup and review",
    "",
    ...r.tasks.map(
      (t, i) =>
        "- [" +
        (done.has(i) ? "x" : " ") +
        "] **" +
        t.title +
        "**" +
        (t.ids.length ? " (" + t.ids.join(", ") + ")" : "") +
        " — " +
        t.note,
    ),
    "",
    "## Node inventory",
    "",
    ...r.nodes.map(
      (n) => "- " + n.id + " · " + n.label + (n.disabled ? " (disabled)" : ""),
    ),
    "",
    "## Connections",
    "",
    ...(r.edges.length
      ? r.edges.map(
          (e) =>
            "- " +
            e.from +
            " out " +
            e.output +
            " → " +
            e.to +
            " in " +
            e.input +
            " · " +
            e.kind,
        )
      : ["No resolved connections."]),
    "",
    "Generated by FlowBrief. Review the structure before sharing. Static inspection cannot confirm runtime behavior.",
    "",
  ].join("\n");
}
