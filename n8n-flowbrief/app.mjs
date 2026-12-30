import { inspect, markdown, maxBytes, parse } from "./core.mjs";
import demo from "./examples/digest.json" with { type: "json" };

const $ = (selector) => document.querySelector(selector);
const all = (selector) => document.querySelectorAll(selector);
const panel = $("#panel");
let report,
  view,
  done,
  privateNames,
  revision = 0;
function el(tag, text, className) {
  const node = document.createElement(tag);
  if (text !== undefined) node.textContent = text;
  if (className) node.className = className;
  return node;
}
function load(text, example = false) {
  const result = inspect(text);
  revision++;
  report = result;
  done = new Set();
  view = "tasks";
  $("#status").textContent = $("#error").textContent = "";
  $("#tag").textContent = example ? "Example" : "Your workflow";
  $("#origin").textContent = example ? "SAMPLE WORKFLOW" : "IMPORTED WORKFLOW";
  $("#name").textContent = example ? "Daily reading list" : "Node inventory";
  $("#reset").hidden = example;
  $("#metrics").replaceChildren();
  for (const [count, label] of [
    [report.nodes.length, "Nodes"],
    [report.edges.length, "Connections"],
    [report.accounts, "Accounts"],
  ]) {
    const cell = el("div");
    cell.append(el("b", count), label);
    $("#metrics").append(cell);
  }
  privateNames = example
    ? []
    : parse(text)
        .nodes.filter((n) => n.type !== "n8n-nodes-base.stickyNote")
        .map((n) => n.name);
  $(".privateNames").hidden = example;
  $("#names").checked = false;
  inventory();
  render();
}
$("#names").onchange = inventory;
function inventory() {
  $("#inventory").replaceChildren(
    ...report.nodes.map((n) => {
      const row = el("div", undefined, "node");
      row.append(
        el("code", n.id),
        el(
          "span",
          $("#names").checked
            ? n.label + " · " + privateNames[Number(n.id.slice(1)) - 1]
            : n.label,
        ),
      );
      if (n.disabled) row.append(el("small", "Disabled"));
      return row;
    }),
  );
}
function progress() {
  $("#progress span").textContent =
    done.size + " of " + report.tasks.length + " complete";
  $("progress").value = done.size;
}
function render() {
  panel.replaceChildren();
  panel.scrollTop = 0;
  all("[data-view]").forEach((b) =>
    b.setAttribute("aria-pressed", String(b.dataset.view === view)),
  );
  if (view === "md") {
    panel.append(el("pre", markdown(report, done)));
  } else if (view === "routes") {
    panel.append(el("p", "Ports start at 1. Match node IDs to the inventory."));
    if (report.broken)
      panel.append(
        el(
          "p",
          report.broken +
            " unresolved connection(s). Check the original export.",
        ),
      );
    if (!report.edges.length) panel.append(el("p", "No resolved connections."));
    for (const e of report.edges) {
      const row = el("div", undefined, "route");
      row.append(
        el("code", e.from),
        "out " + e.output + " → ",
        el("code", e.to),
        "in " + e.input,
        el("small", e.kind),
      );
      panel.append(row);
    }
  } else {
    const top = el("div"),
      bar = el("progress");
    top.id = "progress";
    bar.max = report.tasks.length;
    bar.setAttribute("aria-label", "Review progress");
    top.append(el("span"), bar);
    panel.append(top);
    report.tasks.forEach((t, i) => {
      const row = el("label"),
        box = el("input"),
        body = el("div");
      box.type = "checkbox";
      box.checked = done.has(i);
      box.onchange = () => {
        if (box.checked) done.add(i);
        else done.delete(i);
        $("#status").textContent = "";
        progress();
      };
      body.append(el("b", t.title));
      if (t.ids.length) body.append(el("code", t.ids.join(", ")));
      body.append(el("p", t.note));
      row.append(box, body);
      panel.append(row);
    });
    progress();
  }
}
function reset() {
  load(JSON.stringify(demo), true);
}
$("#reset").onclick = reset;
$("#pick").onclick = () => $("#file").click();
async function read(files) {
  const ticket = ++revision;
  try {
    if (files.length !== 1) throw Error("Choose exactly one file.");
    if (files[0].size > maxBytes) throw Error("File exceeds the 5 MB limit.");
    const text = await files[0].text();
    if (ticket === revision) load(text);
  } catch (e) {
    if (ticket === revision)
      $("#error").textContent = e.message + " Previous brief unchanged.";
  }
}
$("#file").onchange = (e) => {
  if (e.target.files.length) read([...e.target.files]);
  e.target.value = "";
};
const drop = $("#drop");
drop.ondragover = (e) => {
  e.preventDefault();
  drop.classList.add("over");
};
drop.ondragleave = () => drop.classList.remove("over");
drop.ondrop = (e) => {
  e.preventDefault();
  drop.classList.remove("over");
  read([...e.dataTransfer.files]);
};
const dialog = $("dialog");
$("#paste").onclick = () => dialog.showModal();
$("#cancel").onclick = () => dialog.close();
dialog.onclose = () => {
  $("textarea").value = "";
  $("#pasteError").textContent = "";
};
$("#entry").onsubmit = (e) => {
  e.preventDefault();
  try {
    load($("textarea").value);
    dialog.close();
  } catch (error) {
    $("#pasteError").textContent = error.message;
  }
};
all("[data-view]").forEach(
  (b) =>
    (b.onclick = () => {
      view = b.dataset.view;
      render();
    }),
);
$("#download").onclick = () => {
  const url = URL.createObjectURL(
    new Blob([markdown(report, done)], { type: "text/markdown;charset=utf-8" }),
  );
  const a = el("a");
  a.href = url;
  a.download = "workflow-handover.md";
  a.click();
  setTimeout(() => URL.revokeObjectURL(url), 30000);
  $("#status").textContent = "Markdown prepared. Review before sharing.";
};
$("#copyBtn").onclick = async () => {
  try {
    await navigator.clipboard.writeText(markdown(report, done));
    $("#status").textContent = "Markdown copied.";
  } catch {
    view = "md";
    render();
    const range = document.createRange();
    range.selectNodeContents($("pre"));
    getSelection().removeAllRanges();
    getSelection().addRange(range);
    $("#status").textContent =
      "Clipboard unavailable. Copy the selected text manually.";
  }
};
reset();
