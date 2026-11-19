// Shared Word builder: cover, document control, TOC, numbered headings,
// tables, header/footer with page numbers. Content files return block lists.
const fs = require("fs");
const d = require("docx");
const {
  Document, Packer, Paragraph, TextRun, HeadingLevel, Table, TableRow, TableCell, WidthType,
  ShadingType, AlignmentType, BorderStyle, Header, Footer, PageNumber, TableOfContents,
  LevelFormat, PageBreak, ExternalHyperlink, VerticalAlign, Bookmark, InternalHyperlink, TabStopType
} = d;

const FONT = { ascii: "Arial", hAnsi: "Arial", cs: "Kohinoor Bangla", eastAsia: "Arial" };
const PAGE_W = 11906, MARGIN = 1134; // A4, 2 cm margins
const CONTENT_W = PAGE_W - 2 * MARGIN; // 9638
const C = { brand: "0D7A62", brandSoft: "DCF1E9", ink: "1A2320", muted: "59665F", line: "C9D3CE", soft: "EEF2EE",
  admin: "6D3FD1", adminSoft: "EFE9FD", owner: "0D7A62", ownerSoft: "DCF1E9", desk: "C2560F", deskSoft: "FDEEE2",
  coach: "1F6FD1", coachSoft: "E3EEFC", client: "C2387A", clientSoft: "FCE7F1", yes: "167A3E", yesSoft: "DCF3E4",
  view: "8A6A00", viewSoft: "FBF1CF", no: "A4302A", noSoft: "FBE4E2" };

function runs(text, opts = {}) {
  // supports **bold** segments
  const parts = String(text).split(/(\*\*[^*]+\*\*)/g).filter(Boolean);
  return parts.map((p) => {
    const bold = p.startsWith("**") && p.endsWith("**");
    return new TextRun({ text: bold ? p.slice(2, -2) : p, bold: bold || opts.bold, color: opts.color, size: opts.size, italics: opts.italics, font: FONT });
  });
}
const P = (text, o = {}) => new Paragraph({ children: runs(text, o), spacing: { after: o.after ?? 120, before: o.before ?? 0, line: 300 }, alignment: o.align, keepNext: o.keepNext });
const border = { style: BorderStyle.SINGLE, size: 4, color: C.line };
const borders = { top: border, bottom: border, left: border, right: border };

function cell(content, width, o = {}) {
  const paras = (Array.isArray(content) ? content : [content]).map((t) =>
    new Paragraph({ children: runs(t, { bold: o.bold, color: o.color, italics: o.italics, size: o.size ?? 19 }), spacing: { after: 40, line: 276 }, alignment: o.align }));
  return new TableCell({ children: paras, width: { size: width, type: WidthType.DXA }, borders,
    shading: o.fill ? { fill: o.fill, type: ShadingType.CLEAR, color: "auto" } : undefined,
    margins: { top: 70, bottom: 70, left: 110, right: 110 }, verticalAlign: VerticalAlign.TOP });
}

// rows: array of arrays; a cell may be a string or {t, fill, color, bold, align}
function table({ cols, head, rows, headFill = C.brand, headColor = "FFFFFF", fills }) {
  const total = cols.reduce((a, b) => a + b, 0);
  const scale = CONTENT_W / total;
  const w = cols.map((c) => Math.floor(c * scale));
  w[w.length - 1] += CONTENT_W - w.reduce((a, b) => a + b, 0);
  const mk = (r, isHead) => new TableRow({ tableHeader: isHead, cantSplit: true, children: r.map((c, i) => {
    const o = typeof c === "object" && !Array.isArray(c) ? c : { t: c };
    const hf = Array.isArray(headFill) ? headFill[i] : headFill;
    const hc = Array.isArray(headColor) ? headColor[i] : headColor;
    return cell(o.t, w[i], isHead ? { bold: true, fill: hf, color: hc, align: o.align } : { fill: o.fill, color: o.color, bold: o.bold, italics: o.italics, align: o.align });
  }) });
  return new Table({ width: { size: CONTENT_W, type: WidthType.DXA }, columnWidths: w,
    rows: [...(head ? [mk(head, true)] : []), ...rows.map((r) => mk(r, false))] });
}

function note(text, fill = C.brandSoft, color = C.ink) {
  return new Table({ width: { size: CONTENT_W, type: WidthType.DXA }, columnWidths: [CONTENT_W],
    rows: [new TableRow({ children: [new TableCell({ width: { size: CONTENT_W, type: WidthType.DXA },
      borders: { top: { style: BorderStyle.NONE, size: 0, color: "FFFFFF" }, bottom: { style: BorderStyle.NONE, size: 0, color: "FFFFFF" }, right: { style: BorderStyle.NONE, size: 0, color: "FFFFFF" }, left: { style: BorderStyle.SINGLE, size: 24, color: C.brand } },
      shading: { fill, type: ShadingType.CLEAR, color: "auto" }, margins: { top: 110, bottom: 110, left: 180, right: 180 },
      children: [new Paragraph({ children: runs(text, { color, size: 20 }), spacing: { after: 0, line: 300 } })] })] })] });
}

function render(blocks) {
  const out = [];
  for (const b of blocks) {
    // h1/h2 carry a bookmark so a static table of contents (PDF build) can link to them
    const mark = (text, level) => { const id = "h" + render.heads.length; render.heads.push({ level, text }); return [new Bookmark({ id, children: runs(text) })]; };
    if (b.h1) out.push(new Paragraph({ heading: HeadingLevel.HEADING_1, children: mark(b.h1, 1), pageBreakBefore: b.newPage !== false }));
    else if (b.h2) out.push(new Paragraph({ heading: HeadingLevel.HEADING_2, children: mark(b.h2, 2) }));
    else if (b.h3) out.push(new Paragraph({ heading: HeadingLevel.HEADING_3, children: runs(b.h3) }));
    else if (b.p) out.push(P(b.p, b));
    else if (b.ul) b.ul.forEach((t) => out.push(new Paragraph({ numbering: { reference: "bul", level: 0 }, children: runs(t), spacing: { after: 60, line: 290 } })));
    else if (b.ol) { const ref = "num" + (render.n = (render.n || 0) + 1); render.refs.push(ref); b.ol.forEach((t) => out.push(new Paragraph({ numbering: { reference: ref, level: 0 }, children: runs(t), spacing: { after: 60, line: 290 } }))); }
    else if (b.table) { out.push(table(b.table)); out.push(P("", { after: 80 })); }
    else if (b.note) { out.push(note(b.note, b.fill, b.color)); out.push(P("", { after: 80 })); }
    else if (b.code) b.code.forEach((line, i) => out.push(new Paragraph({ children: [new TextRun({ text: line || " ", font: { ascii: "Courier New", hAnsi: "Courier New", cs: "Kohinoor Bangla" }, size: 17, color: C.ink })], spacing: { after: 0, line: 240 }, shading: { fill: C.soft, type: ShadingType.CLEAR, color: "auto" }, indent: { left: 120, right: 120 } })));
    else if (b.link) out.push(new Paragraph({ children: [...runs(b.link.label + ": "), new ExternalHyperlink({ link: b.link.url, children: [new TextRun({ text: b.link.url, style: "Hyperlink", font: FONT, size: 20 })] })], spacing: { after: 80 } }));
    else if (b.pb) out.push(new Paragraph({ children: [new PageBreak()] }));
  }
  return out;
}
render.refs = [];
render.heads = [];

// Static TOC for the PDF build: pages[i] is the page of heading i, or null for a same-width placeholder.
function staticToc(heads, pages) {
  return heads.map((h, i) => new Paragraph({
    tabStops: [{ type: TabStopType.RIGHT, position: CONTENT_W, leader: "dot" }],
    indent: { left: h.level === 1 ? 0 : 360 }, spacing: { before: h.level === 1 ? 100 : 0, after: 30 },
    children: [new InternalHyperlink({ anchor: "h" + i, children: runs(h.text.replace(/\*\*/g, ""), { bold: h.level === 1, size: h.level === 1 ? 20 : 19 }) }),
      new TextRun({ text: "\t" + (pages ? String(pages[i]) : "000"), font: FONT, size: h.level === 1 ? 20 : 19, bold: h.level === 1 })]
  }));
}

function cover(m) {
  const bar = (fill) => new TableCell({ width: { size: Math.floor(CONTENT_W / 5), type: WidthType.DXA }, shading: { fill, type: ShadingType.CLEAR, color: "auto" },
    borders: { top: { style: BorderStyle.NONE, size: 0, color: "FFFFFF" }, bottom: { style: BorderStyle.NONE, size: 0, color: "FFFFFF" }, left: { style: BorderStyle.NONE, size: 0, color: "FFFFFF" }, right: { style: BorderStyle.NONE, size: 0, color: "FFFFFF" } },
    children: [new Paragraph({ children: [new TextRun({ text: " ", size: 8 })] })] });
  const w = Math.floor(CONTENT_W / 5);
  return [
    new Paragraph({ children: [], spacing: { before: 1800 } }),
    new Table({ width: { size: w * 5, type: WidthType.DXA }, columnWidths: [w, w, w, w, w], rows: [new TableRow({ height: { value: 160, rule: "exact" }, children: [C.admin, C.owner, C.desk, C.coach, C.client].map(bar) })] }),
    new Paragraph({ children: runs(m.kicker, { color: C.brand, bold: true, size: 22 }), spacing: { before: 360, after: 120 } }),
    new Paragraph({ children: runs(m.title, { bold: true, size: 64, color: C.ink }), spacing: { after: 160 } }),
    new Paragraph({ children: runs(m.subtitle, { size: 28, color: C.muted }), spacing: { after: 600, line: 360 } }),
    table({ cols: [3, 7], rows: m.meta.map(([k, v]) => [{ t: k, bold: true, fill: C.soft }, v]) }),
    new Paragraph({ children: [new PageBreak()] })
  ];
}

async function build({ file, lang, meta, blocks, toc }) {
  render.refs = []; render.n = 0; render.heads = [];
  const body = render(blocks);
  const L = (bn, en) => (lang === "bn" ? bn : en);
  const doc = new Document({
    creator: "PulseStudio", title: meta.title, features: { updateFields: true },
    styles: {
      default: { document: { run: { font: FONT, size: 21, color: C.ink } } },
      paragraphStyles: [
        { id: "Heading1", name: "Heading 1", basedOn: "Normal", next: "Normal", quickFormat: true, run: { size: 34, bold: true, color: C.brand, font: FONT }, paragraph: { spacing: { before: 120, after: 200 }, keepNext: true, outlineLevel: 0 } },
        { id: "Heading2", name: "Heading 2", basedOn: "Normal", next: "Normal", quickFormat: true, run: { size: 26, bold: true, color: C.ink, font: FONT }, paragraph: { spacing: { before: 280, after: 120 }, keepNext: true, outlineLevel: 1 } },
        { id: "Heading3", name: "Heading 3", basedOn: "Normal", next: "Normal", quickFormat: true, run: { size: 22, bold: true, color: C.muted, font: FONT }, paragraph: { spacing: { before: 200, after: 80 }, keepNext: true, outlineLevel: 2 } }
      ]
    },
    numbering: { config: [
      { reference: "bul", levels: [{ level: 0, format: LevelFormat.BULLET, text: "•", alignment: AlignmentType.LEFT, style: { paragraph: { indent: { left: 540, hanging: 270 } } } }] },
      ...Array.from({ length: 60 }, (_, i) => ({ reference: "num" + (i + 1), levels: [{ level: 0, format: LevelFormat.DECIMAL, text: "%1.", alignment: AlignmentType.LEFT, style: { paragraph: { indent: { left: 540, hanging: 300 } } } }] }))
    ] },
    sections: [{
      properties: { page: { size: { width: PAGE_W, height: 16838 }, margin: { top: MARGIN, bottom: MARGIN, left: MARGIN, right: MARGIN, header: 560, footer: 560 } }, titlePage: true },
      headers: { default: new Header({ children: [new Paragraph({ children: runs(`${meta.title} · ${meta.docId} · v${meta.version}`, { size: 16, color: C.muted }), border: { bottom: { style: BorderStyle.SINGLE, size: 4, color: C.line, space: 4 } } })] }), first: new Header({ children: [new Paragraph({ children: [] })] }) },
      footers: {
        default: new Footer({ children: [new Paragraph({ alignment: AlignmentType.RIGHT, children: [
          new TextRun({ text: L("পৃষ্ঠা ", "Page "), size: 16, color: C.muted, font: FONT }), new TextRun({ children: [PageNumber.CURRENT], size: 16, color: C.muted, font: FONT }),
          new TextRun({ text: L(" / ", " of "), size: 16, color: C.muted, font: FONT }), new TextRun({ children: [PageNumber.TOTAL_PAGES], size: 16, color: C.muted, font: FONT }),
          new TextRun({ text: "   ·   " + meta.confidential, size: 16, color: C.muted, font: FONT })] })] }),
        first: new Footer({ children: [new Paragraph({ children: [] })] })
      },
      children: [
        ...cover(meta),
        new Paragraph({ children: runs(L("সূচিপত্র", "Table of Contents"), { bold: true, size: 34, color: C.brand }), spacing: { after: 200 } }),
        ...(toc ? staticToc(render.heads, toc.pages) : [
          new TableOfContents(L("সূচিপত্র", "Table of Contents"), { hyperlink: true, headingStyleRange: "1-2" }),
          P(L("নোট: Word-এ খোলার পর সূচিপত্রে page নম্বর না দেখালে সূচিপত্রের উপর right-click করে “Update Field” চাপুন।", "Note: if page numbers do not show in Word, right-click the table of contents and choose “Update Field”."), { italics: true, color: C.muted, size: 18, before: 200 })]),
        ...body // every H1 starts on a new page
      ]
    }]
  });
  const buf = await Packer.toBuffer(doc);
  fs.writeFileSync(file, buf);
  return { file, heads: render.heads.length };
}

module.exports = { build, C };
