// Writes the Blocks Localization files (module "common") from the app's two
// dictionaries, so the cloud and the code always hold the same keys.
// Run: node scripts/export-localization.mjs, then validate and push both files.
import { writeFileSync } from "node:fs";
import { defaultDictionary } from "../src/lib/i18n/dictionary.ts";
import { bnDictionary } from "../src/lib/i18n/dictionary.bn.ts";

const out = (culture, dict) => {
  const file = new URL(`../blocks/localization/common.${culture}.json`, import.meta.url);
  writeFileSync(file, JSON.stringify(dict, null, 2) + "\n");
  console.log(`${culture}: ${Object.keys(dict).length} keys`);
};
out("en-US", defaultDictionary);
out("bn-BD", bnDictionary);
