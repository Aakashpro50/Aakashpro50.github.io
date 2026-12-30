// Build one portable page with no network dependencies.
import { readFileSync, writeFileSync } from "node:fs";
const read = (file) => readFileSync(new URL(file, import.meta.url), "utf8");
const js =
  read("core.mjs").replace(/^export /gm, "") +
  "\nconst demo = " +
  read("examples/digest.json").replaceAll("<", "\\u003c") +
  ";\n" +
  read("app.mjs").replace(/^import .*;$/gm, "");
const page = read("template.html")
  .replace(
    '<link rel="stylesheet" href="./style.css">',
    () => "<style>" + read("style.css") + "</style>",
  )
  .replace(
    '<script type="module" src="./app.mjs"></script>',
    () => '<script type="module">' + js + "</script>",
  );
writeFileSync(new URL("index.html", import.meta.url), page);
