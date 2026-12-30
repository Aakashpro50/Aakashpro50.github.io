import { readFileSync } from "node:fs";
import { inspect, markdown } from "./core.mjs";
try {
  if (process.argv.length !== 3)
    throw Error("Usage: node cli.mjs workflow.json > handover.md");
  process.stdout.write(
    markdown(inspect(readFileSync(process.argv[2], "utf8"))),
  );
} catch (e) {
  console.error(e.code ? "Unable to read the input file." : e.message);
  process.exitCode = 1;
}
