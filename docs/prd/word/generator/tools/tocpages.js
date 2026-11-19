// Reads the PDF outline (bookmarks) of every PDF in a folder and prints
// { "<name>": [page of each heading level 1–2, in order] } as JSON.
const { execFileSync } = require("child_process");
const fs = require("fs");
const [dir, tool] = process.argv.slice(2);
const out = {};
for (const f of fs.readdirSync(dir).filter((x) => x.endsWith(".pdf")).sort()) {
  const lines = execFileSync(tool, ["outline", `${dir}/${f}`], { encoding: "utf8" }).split("\n").filter(Boolean);
  out[f.replace(/\.pdf$/, "")] = lines.map((l) => l.split("\t")).filter(([d]) => +d <= 2).map(([, p]) => +p);
}
process.stdout.write(JSON.stringify(out, null, 1));
