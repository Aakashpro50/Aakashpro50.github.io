import test from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { inspect, markdown, maxBytes } from "../core.mjs";
const example = readFileSync(
  new URL("../examples/digest.json", import.meta.url),
  "utf8",
);
const node = (name, type = "set", extra = {}) => ({
  name,
  type: "n8n-nodes-base." + type,
  ...extra,
});
const scan = (nodes, connections = {}, props = {}) =>
  inspect(JSON.stringify({ nodes, connections, ...props }));
const has = (r, title) => r.tasks.some((t) => t.title === title);
test("demo has a fork and one disabled node", () => {
  const r = inspect(example);
  assert.deepEqual(
    [r.nodes.length, r.edges.length, r.accounts, r.tasks.length],
    [5, 4, 2, 6],
  );
  assert.ok(has(r, "Review disabled nodes"));
});
test("safe report excludes private strings", () => {
  const secret = "veryPrivate_TEST";
  const r = scan(
    [
      node(secret, "httpRequest", {
        credentials: { [secret]: { id: secret, name: secret } },
        parameters: { url: secret },
        notes: secret,
      }),
      node("b", "set", { type: secret }),
    ],
    { [secret]: { [secret]: [[{ node: "b" }]] } },
    { name: secret, pinData: { a: secret } },
  );
  assert.ok(!JSON.stringify(r).includes(secret));
  assert.ok(!markdown(r).includes(secret));
  assert.ok(has(r, "Review pinned data"));
});
test("credential reuse", () => {
  const nodes = ["a", "b"].map((name) =>
    node(name, "gmail", { credentials: { gmail: { id: "a" } } }),
  );
  const r = scan(nodes);
  assert.equal(r.accounts, 1);
  assert.deepEqual(r.tasks[0].ids, ["N01", "N02"]);
});
test("different credential kinds and missing refs", () => {
  assert.equal(
    scan([
      node("a", "set", { credentials: { a: {}, b: {} } }),
      node("b", "set", { credentials: { a: {} } }),
    ]).accounts,
    3,
  );
});
test("sticky notes skipped", () =>
  assert.equal(scan([node("n", "stickyNote"), node("a")]).nodes[0].id, "N01"));
test("orphan and unresolved endpoint", () => {
  const r = scan([node("a"), node("b")], { a: { main: [[{ node: "bad" }]] } });
  assert.equal(r.broken, 1);
  assert.ok(has(r, "Check isolated nodes"));
});
test("auxiliary and alternate outputs", () => {
  const r = scan([node("a"), node("b")], {
    a: { ai_tool: [null, [{ node: "b", index: 2 }]] },
  });
  assert.deepEqual(r.edges[0], {
    from: "N01",
    to: "N02",
    output: 2,
    input: 3,
    kind: "Auxiliary",
  });
});
test("cyclic graphs", () =>
  assert.equal(
    scan([node("a")], { a: { main: [[{ node: "a" }]] } }).edges.length,
    1,
  ));
test("environment refs and code", () => {
  const r = scan([
    node("a", "code", { parameters: { jsCode: "return $env.NAME" } }),
  ]);
  assert.ok(has(r, "Read custom code"));
  assert.ok(has(r, "Map variables"));
});
test("no active entry", () =>
  assert.ok(
    has(
      scan([node("a", "webhook", { disabled: true })]),
      "Identify the entry point",
    ),
  ));
test("trigger and error handler", () => {
  const r = scan(
    [node("a", "webhook")],
    {},
    { settings: { errorWorkflow: "x" } },
  );
  assert.ok(has(r, "Reconnect error handling"));
  assert.ok(!has(r, "Identify the entry point"));
});
test("UTF8 BOM and wrapped export", () =>
  assert.deepEqual(inspect("\uFEFF[" + example + "]"), inspect(example)));
test("checked items persist in exported Markdown", () =>
  assert.equal(
    markdown(inspect(example), new Set([0])).match(/\[x\]/g).length,
    1,
  ));
test("parse errors omit input", () =>
  assert.throws(() => inspect("Password"), /^Error: Invalid JSON\./));
test("empty and multiple workflows", () => {
  for (const s of ["{}", "null", "[]", "[{},{}]"])
    assert.throws(() => inspect(s));
});
test("duplicate names", () =>
  assert.throws(() => scan([node("a"), node("a")]), /Duplicate/));
test("invalid ports", () =>
  assert.throws(
    () => scan([node("a")], { a: { main: [[{ node: "a", index: -1 }]] } }),
    /Invalid/,
  ));
test("size guard", () =>
  assert.throws(() => inspect("a".repeat(maxBytes + 1)), /5 MB/));
test("node count guard", () =>
  assert.throws(() => scan(Array(1001).fill(null)), /1,000/));
