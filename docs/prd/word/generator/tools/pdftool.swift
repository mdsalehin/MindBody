// PDF helper for the PDF build (macOS PDFKit).
// usage: pdftool count <pdf> | outline <pdf> | text <pdf> [from] [to] | png <pdf> <outdir> <pages,comma> [scale]
import Foundation
import PDFKit
import AppKit
let a = CommandLine.arguments
guard a.count >= 3, let doc = PDFDocument(url: URL(fileURLWithPath: a[2])) else { print("bad args"); exit(1) }
if a[1] == "count" { print(doc.pageCount); exit(0) }
if a[1] == "outline" { // depth<TAB>page<TAB>label, document order
  func walk(_ o: PDFOutline, _ depth: Int) {
    for i in 0..<o.numberOfChildren { let c = o.child(at: i)!
      let pg = c.destination?.page.map { doc.index(for: $0) + 1 } ?? 0
      print("\(depth)\t\(pg)\t\(c.label ?? "")"); walk(c, depth + 1) }
  }
  if let root = doc.outlineRoot { walk(root, 1) }
  exit(0)
}
if a[1] == "text" {
  let from = a.count > 3 ? Int(a[3])! : 1, to = a.count > 4 ? Int(a[4])! : doc.pageCount
  for i in (from-1)..<min(to, doc.pageCount) { print("=== page \(i+1)"); print(doc.page(at: i)?.string ?? "") }
  exit(0)
}
if a[1] == "png" {
  let out = a[3]; let pages = a[4].split(separator: ",").map { Int($0)! }; let scale = a.count > 5 ? CGFloat(Double(a[5])!) : 1.3
  for p in pages {
    guard let page = doc.page(at: p-1) else { continue }
    let r = page.bounds(for: .mediaBox); let w = Int(r.width*scale), h = Int(r.height*scale)
    let rep = NSBitmapImageRep(bitmapDataPlanes: nil, pixelsWide: w, pixelsHigh: h, bitsPerSample: 8, samplesPerPixel: 4, hasAlpha: true, isPlanar: false, colorSpaceName: .deviceRGB, bytesPerRow: 0, bitsPerPixel: 0)!
    NSGraphicsContext.saveGraphicsState(); let ctx = NSGraphicsContext(bitmapImageRep: rep)!; NSGraphicsContext.current = ctx
    ctx.cgContext.setFillColor(NSColor.white.cgColor); ctx.cgContext.fill(CGRect(x: 0, y: 0, width: w, height: h))
    ctx.cgContext.scaleBy(x: scale, y: scale); page.draw(with: .mediaBox, to: ctx.cgContext)
    NSGraphicsContext.restoreGraphicsState()
    try! rep.representation(using: .png, properties: [:])!.write(to: URL(fileURLWithPath: "\(out)/p\(p).png")); print("p\(p).png")
  }
}
