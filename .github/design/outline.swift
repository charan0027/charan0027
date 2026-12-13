// Typesets a string with CoreText (kerning + ligatures) and prints its outline as SVG path data (JSON).
// usage: swift outline.swift <PostScriptName> <size> <text> [tracking]
import Foundation
import CoreText
import CoreGraphics

let a = CommandLine.arguments
let font = CTFontCreateWithName(a[1] as CFString, CGFloat(Double(a[2])!), nil)
let tracking = a.count > 4 ? CGFloat(Double(a[4])!) : 0
var attrs: [NSAttributedString.Key: Any] = [NSAttributedString.Key(kCTFontAttributeName as String): font]
if tracking != 0 { attrs[NSAttributedString.Key(kCTKernAttributeName as String)] = tracking }
let line = CTLineCreateWithAttributedString(NSAttributedString(string: a[3], attributes: attrs))
var ascent: CGFloat = 0, descent: CGFloat = 0, leading: CGFloat = 0
let width = CTLineGetTypographicBounds(line, &ascent, &descent, &leading)
func f(_ v: CGFloat) -> String { let r = (v * 100).rounded() / 100; return r == r.rounded() ? String(Int(r)) : String(format: "%.2f", Double(r)).replacingOccurrences(of: "0+$", with: "", options: .regularExpression) }
var d = ""
for run in CTLineGetGlyphRuns(line) as! [CTRun] {
  let runFont = (CTRunGetAttributes(run) as NSDictionary)[kCTFontAttributeName as String] as! CTFont
  let n = CTRunGetGlyphCount(run)
  var glyphs = [CGGlyph](repeating: 0, count: n), pos = [CGPoint](repeating: .zero, count: n)
  CTRunGetGlyphs(run, CFRange(location: 0, length: 0), &glyphs)
  CTRunGetPositions(run, CFRange(location: 0, length: 0), &pos)
  for i in 0..<n {
    guard let p = CTFontCreatePathForGlyph(runFont, glyphs[i], nil) else { continue }
    let ox = pos[i].x, oy = pos[i].y
    p.applyWithBlock { e in
      let el = e.pointee, pts = el.points
      func P(_ k: Int) -> String { "\(f(pts[k].x + ox)) \(f(-(pts[k].y + oy)))" }
      switch el.type {
      case .moveToPoint: d += "M\(P(0))"
      case .addLineToPoint: d += "L\(P(0))"
      case .addQuadCurveToPoint: d += "Q\(P(0)) \(P(1))"
      case .addCurveToPoint: d += "C\(P(0)) \(P(1)) \(P(2))"
      case .closeSubpath: d += "Z"
      @unknown default: break
      }
    }
  }
}
let out: [String: Any] = ["d": d, "width": Double(width), "ascent": Double(ascent), "descent": Double(descent), "capHeight": Double(CTFontGetCapHeight(font)), "xHeight": Double(CTFontGetXHeight(font))]
print(String(data: try! JSONSerialization.data(withJSONObject: out), encoding: .utf8)!)
