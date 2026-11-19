// node build.js <outDir>                      → Word files with a live TOC field (Word fills it on open)
// node build.js <outDir> --toc placeholder    → same, with a static TOC of "000" page numbers (PDF pass 1)
// node build.js <outDir> --toc <pages.json>   → static TOC with real page numbers (PDF pass 2)
const fs = require("fs");
const { build } = require("./lib");
const [out, flag, tocArg] = process.argv.slice(2);
const pages = flag === "--toc" && tocArg !== "placeholder" ? JSON.parse(fs.readFileSync(tocArg, "utf8")) : null;
(async () => {
  for (const [kind, mod] of [["PRD", require("./prd4")], ["TechDesign-API", require("./tech")]]) {
    for (const lang of ["bn", "en"]) {
      const { meta, blocks } = mod(lang);
      const name = `PulseStudio-${kind}-${lang.toUpperCase()}`;
      const toc = flag === "--toc" ? { pages: pages ? pages[name] : null } : undefined;
      const r = await build({ file: `${out}/${name}.docx`, lang, meta, blocks, toc });
      if (pages && pages[name].length !== r.heads) throw new Error(`${name}: ${r.heads} headings but ${pages[name].length} pages`);
      console.log("wrote", r.file);
    }
  }
})().catch((e) => { console.error(e); process.exit(1); });
