#!/bin/sh
# Usage (from the generator folder): tools/pdf.sh <pdf output dir>
# Builds PDFs with LibreOffice and a filled table of contents in two passes:
#   1. build with "000" page numbers → PDF → read each heading's page from the PDF bookmarks
#   2. build with the real page numbers → PDF; check that no heading moved.
set -e
cd "$(dirname "$0")/.."
mkdir -p "$1"; DST=$(cd "$1" && pwd)
SOFFICE=/Applications/LibreOffice.app/Contents/MacOS/soffice
W=$(mktemp -d); mkdir -p "$W/a" "$W/b" "$W/profile/user/fonts"
# LibreOffice on this Mac does not see system fonts; give its profile the fonts the documents use.
for f in KohinoorBangla.ttc "Arial.ttf" "Arial Bold.ttf" "Arial Italic.ttf" "Arial Bold Italic.ttf" "Arial Unicode.ttf" "Courier New.ttf" "Courier New Bold.ttf"; do
  for d in /System/Library/Fonts /System/Library/Fonts/Supplemental /Library/Fonts; do [ -f "$d/$f" ] && cp "$d/$f" "$W/profile/user/fonts/" && break; done
done
[ -f "$W/profile/user/fonts/KohinoorBangla.ttc" ] || { echo "Kohinoor Bangla font not found"; exit 1; }
swiftc -O tools/pdftool.swift -o "$W/pdftool" 2>/dev/null
pdf() { "$SOFFICE" -env:UserInstallation=file://$W/profile --headless --norestore \
  --convert-to 'pdf:writer_pdf_Export:{"ExportBookmarks":{"type":"boolean","value":"true"},"UseTaggedPDF":{"type":"boolean","value":"true"}}' \
  --outdir "$1" "$1"/*.docx >/dev/null 2>&1; }
node build.js "$W/a" --toc placeholder >/dev/null
pdf "$W/a"; node tools/tocpages.js "$W/a" "$W/pdftool" > "$W/pages.json"
node build.js "$W/b" --toc "$W/pages.json" >/dev/null
pdf "$W/b"; node tools/tocpages.js "$W/b" "$W/pdftool" > "$W/check.json"
cmp -s "$W/pages.json" "$W/check.json" || { echo "page numbers moved between passes"; diff "$W/pages.json" "$W/check.json" | head; exit 1; }
cp "$W/b"/*.pdf "$DST"/
for f in "$DST"/*.pdf; do echo "$(basename "$f"): $("$W/pdftool" count "$f") pages"; done
rm -rf "$W"
