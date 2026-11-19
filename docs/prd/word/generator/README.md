# Word and PDF document generator

Builds the four formal documents (Bangla + English) from one source:

- Word: `docs/prd/word/`
- PDF: `docs/prd/pdf/`

```
cd docs/prd/word/generator
npm install docx@9.5.1
node build.js ..            # Word files; Word fills the table of contents when opened
tools/pdf.sh ../../pdf      # PDF files with a filled table of contents (needs LibreOffice + Xcode command-line tools)
```

## Sources

- `data/requirements.js` — **source of truth** for every requirement: ID, epic, milestone (M1/M2/M3/BL), mode, role, status, endpoints, acceptance criteria.
- `data/plan.js` — epics and dependencies, milestones and exit criteria, user stories, tasks, KPIs, analytics events, personas, walkthroughs, review findings F-01…F-18, do/don't, DoR/DoD, discovery plan.
- `data/market.js` — Bangladesh market research (Nov 2026), competitors, differentiators, pricing, unit economics, privacy table, sources.
- `data/ops.js` — v4.1 additions:
  - integrations and failure behaviour;
  - key data;
  - message, report and screen catalogues;
  - edge cases, error copy and formats;
  - test strategy, release, rollout, support, backup and RACI;
  - OI-14…16 and review findings F-19…F-28.
- `prd4.js` — assembles PS-PRD-001 (currently v4.1) and numbers the sections.
- `prd.js` + `prd-ease.js` — the v3.1 content. `prd4.js` reuses stable sections from it: permission matrix, roles, modes, business rules, NFRs, usability rules, glossary.
- `tech.js` — PS-TDD-001 (tables, endpoints, workflows, error codes). §6.7 is computed from `data/requirements.js`.
- `lib.js` — cover, revision table, TOC (live field, or static for the PDF), header and footer with page numbers.

## Section references

Write `§{key}` instead of a number, for example `§{disc}` or `§{ux}.3`. Each chapter heading in `prd4.js` has a `key`, and the number is filled in at build time, in Bangla digits in the Bangla document. A chapter can be added or moved without breaking a reference. An unknown key fails the build.

## Validation

`prd4.js` refuses to build when:

- a requirement in M1–M3 has no acceptance criteria;
- a requirement in M1–M3 is in no user story, or in two;
- a story's milestone differs from its requirements' milestone;
- an epic, dependency or task reference does not exist;
- `data/ops.js` names a requirement ID that does not exist.

## PDF build

`tools/pdf.sh` works around two problems with LibreOffice:

- **It does not fill Word's table-of-contents field.** The script builds the PDF twice. The first pass uses a static TOC with placeholder page numbers. The script then reads each heading's page from the PDF bookmarks (`tools/tocpages.js` and `tools/pdftool.swift`), and the second pass writes the real numbers. The build fails if any heading moves between the passes.
- **On this Mac, LibreOffice does not see system fonts.** The script copies Kohinoor Bangla, Arial and Courier New into a temporary LibreOffice profile, so the PDFs embed the real fonts.

To change scope, edit `data/requirements.js` and `data/plan.js`, rebuild both formats, and add a row to the revision history in `prd4.js`.
