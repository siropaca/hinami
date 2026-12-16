// The part of the iOS generator (gen-ios.ts) that needs the Mac: it turns the lines of HONOME's
// own symbols into filled outlines with CoreGraphics, and measures the SF Symbol `circle` that
// the outlines take their line widths from. Apple's frameworks only, so it runs with the Xcode
// toolchain and nothing else (`swift apps/ios/Scripts/symbols.swift <command>`).
//
//   outline   Reads jobs (shapes in template coordinates, each with its line width) as JSON on
//             stdin and writes, for each job, the outline of all its shapes as one path.
//   measure   Writes the width of the line and the outer diameter of SF Symbols' `circle`, at
//             100pt, for each of the 9 weights and 3 scales (apps/ios/Scripts/symbol-weights.json).

import AppKit
import CoreGraphics
import Foundation

/// One segment of a path, in absolute coordinates: M, L, Q or C with its points, or Z.
struct Segment: Codable {
  let op: String
  let p: [Double]
}

/// One drawing element. A stroked element is outlined with round caps and joins at `stroke`; a
/// filled one is taken as it is.
struct Shape: Decodable {
  let kind: String
  let segments: [Segment]?
  let cx: Double?
  let cy: Double?
  let r: Double?
  let x: Double?
  let y: Double?
  let width: Double?
  let height: Double?
  let rx: Double?
  let stroke: Double?
  let fill: Bool
}

/// The shapes of one variant of one symbol, to be outlined into one path.
struct Job: Decodable {
  let key: String
  let shapes: [Shape]
}

/// What `outline` reads.
struct OutlineRequest: Decodable {
  let jobs: [Job]
}

/// The outline of one job.
struct Outline: Encodable {
  let key: String
  let segments: [Segment]
}

/// What `outline` writes.
struct OutlineResponse: Encodable {
  let outlines: [Outline]
}

/// The measured `circle` at one weight and scale, in points at 100pt.
struct CircleMeasure: Encodable {
  let weight: String
  let scale: String
  let stroke: Double
  let outerDiameter: Double
}

/// What `measure` writes.
struct MeasureResponse: Encodable {
  let symbol: String
  let pointSize: Double
  let circles: [CircleMeasure]
}

enum ScriptError: Error, CustomStringConvertible {
  case badShape(String)
  case usage
  case measure(String)

  var description: String {
    switch self {
    case .badShape(let message): return "bad shape: \(message)"
    case .usage: return "usage: swift symbols.swift outline|measure"
    case .measure(let message): return "measure: \(message)"
    }
  }
}

/// Builds the path of one element, as drawn (before stroking).
func path(of shape: Shape) throws -> CGPath {
  let path = CGMutablePath()
  switch shape.kind {
  case "path":
    guard let segments = shape.segments else { throw ScriptError.badShape("path without segments") }
    for segment in segments {
      let p = segment.p
      switch segment.op {
      case "M": path.move(to: CGPoint(x: p[0], y: p[1]))
      case "L": path.addLine(to: CGPoint(x: p[0], y: p[1]))
      case "Q":
        path.addQuadCurve(to: CGPoint(x: p[2], y: p[3]), control: CGPoint(x: p[0], y: p[1]))
      case "C":
        path.addCurve(
          to: CGPoint(x: p[4], y: p[5]),
          control1: CGPoint(x: p[0], y: p[1]),
          control2: CGPoint(x: p[2], y: p[3]))
      case "Z": path.closeSubpath()
      default: throw ScriptError.badShape("unknown segment \(segment.op)")
      }
    }
  case "circle":
    guard let cx = shape.cx, let cy = shape.cy, let r = shape.r else {
      throw ScriptError.badShape("circle without centre or radius")
    }
    path.addEllipse(in: CGRect(x: cx - r, y: cy - r, width: r * 2, height: r * 2))
  case "rect":
    guard let x = shape.x, let y = shape.y, let width = shape.width, let height = shape.height
    else { throw ScriptError.badShape("rect without frame") }
    let rect = CGRect(x: x, y: y, width: width, height: height)
    let rx = min(shape.rx ?? 0, width / 2, height / 2)
    if rx > 0 {
      path.addRoundedRect(in: rect, cornerWidth: rx, cornerHeight: rx)
    } else {
      path.addRect(rect)
    }
  default:
    throw ScriptError.badShape("unknown kind \(shape.kind)")
  }
  return path
}

/// The filled area of one element: its outline when stroked, its inside when filled.
func area(of shape: Shape) throws -> CGPath {
  let drawn = try path(of: shape)
  if shape.fill { return drawn.normalized(using: .winding) }
  guard let width = shape.stroke else { throw ScriptError.badShape("neither stroked nor filled") }
  return drawn.copy(strokingWithWidth: width, lineCap: .round, lineJoin: .round, miterLimit: 10)
    .normalized(using: .winding)
}

/// The segments of a path, in absolute coordinates.
func segments(of path: CGPath) -> [Segment] {
  var out: [Segment] = []
  path.applyWithBlock { element in
    let e = element.pointee
    let pts = e.points
    switch e.type {
    case .moveToPoint: out.append(Segment(op: "M", p: [pts[0].x, pts[0].y]))
    case .addLineToPoint: out.append(Segment(op: "L", p: [pts[0].x, pts[0].y]))
    case .addQuadCurveToPoint:
      out.append(Segment(op: "Q", p: [pts[0].x, pts[0].y, pts[1].x, pts[1].y]))
    case .addCurveToPoint:
      out.append(
        Segment(op: "C", p: [pts[0].x, pts[0].y, pts[1].x, pts[1].y, pts[2].x, pts[2].y]))
    case .closeSubpath: out.append(Segment(op: "Z", p: []))
    @unknown default: break
    }
  }
  return out
}

/// Outlines every job: strokes its lines, then joins all its areas into one shape, so the
/// overlaps of the lines do not show as seams.
func outline(_ request: OutlineRequest) throws -> OutlineResponse {
  var outlines: [Outline] = []
  for job in request.jobs {
    var joined: CGPath?
    for shape in job.shapes {
      let next = try area(of: shape)
      joined = joined.map { $0.union(next, using: .winding) } ?? next
    }
    outlines.append(Outline(key: job.key, segments: joined.map(segments(of:)) ?? []))
  }
  return OutlineResponse(outlines: outlines)
}

/// The weights of SF Symbols, by the names the symbol template uses.
let weights: [(String, NSFont.Weight)] = [
  ("Ultralight", .ultraLight), ("Thin", .thin), ("Light", .light), ("Regular", .regular),
  ("Medium", .medium), ("Semibold", .semibold), ("Bold", .bold), ("Heavy", .heavy),
  ("Black", .black),
]

/// The scales of SF Symbols, by the letters the symbol template uses.
let scales: [(String, NSImage.SymbolScale)] = [("S", .small), ("M", .medium), ("L", .large)]

/// Where the coverage along a row of pixels crosses one half, between two pixels.
func crossing(_ a: Double, _ b: Double, at index: Int) -> Double {
  let t = (0.5 - a) / (b - a)
  return Double(index) + t
}

/// Measures the ring of a `circle` symbol drawn into a bitmap: the outer diameter and the
/// width of its line, along the row through its middle, in pixels.
func measureRing(_ image: NSImage, pixelsPerPoint: Double) throws -> (stroke: Double, outer: Double) {
  let width = Int((image.size.width * pixelsPerPoint).rounded(.up)) + 4
  let height = Int((image.size.height * pixelsPerPoint).rounded(.up)) + 4
  guard
    let rep = NSBitmapImageRep(
      bitmapDataPlanes: nil, pixelsWide: width, pixelsHigh: height, bitsPerSample: 8,
      samplesPerPixel: 4, hasAlpha: true, isPlanar: false, colorSpaceName: .deviceRGB,
      bytesPerRow: 0, bitsPerPixel: 0),
    let context = NSGraphicsContext(bitmapImageRep: rep)
  else { throw ScriptError.measure("no bitmap") }
  NSGraphicsContext.saveGraphicsState()
  NSGraphicsContext.current = context
  image.draw(
    in: NSRect(
      x: 2, y: 2, width: image.size.width * pixelsPerPoint,
      height: image.size.height * pixelsPerPoint))
  NSGraphicsContext.restoreGraphicsState()
  func alpha(_ x: Int, _ y: Int) -> Double {
    Double(rep.colorAt(x: x, y: y)?.alphaComponent ?? 0)
  }
  // The rows the ring covers; its middle row runs through the centre.
  var top = height
  var bottom = -1
  for y in 0..<height {
    for x in stride(from: 0, to: width, by: 2) where alpha(x, y) > 0.5 {
      top = min(top, y)
      bottom = max(bottom, y)
      break
    }
  }
  guard bottom >= top else { throw ScriptError.measure("nothing drawn") }
  let row = (top + bottom) / 2
  var edges: [Double] = []
  for x in 0..<(width - 1) {
    let a = alpha(x, row)
    let b = alpha(x + 1, row)
    if (a - 0.5) * (b - 0.5) < 0 { edges.append(crossing(a, b, at: x)) }
  }
  guard edges.count == 4 else { throw ScriptError.measure("\(edges.count) edges, not 4") }
  let stroke = ((edges[1] - edges[0]) + (edges[3] - edges[2])) / 2
  return (stroke / pixelsPerPoint, (edges[3] - edges[0]) / pixelsPerPoint)
}

/// Measures `circle` at every weight and scale.
func measure() throws -> MeasureResponse {
  let pointSize = 100.0
  let pixelsPerPoint = 16.0
  guard let base = NSImage(systemSymbolName: "circle", accessibilityDescription: nil) else {
    throw ScriptError.measure("no circle symbol")
  }
  var circles: [CircleMeasure] = []
  for (weightName, weight) in weights {
    for (scaleName, scale) in scales {
      let config = NSImage.SymbolConfiguration(pointSize: pointSize, weight: weight, scale: scale)
      guard let image = base.withSymbolConfiguration(config) else {
        throw ScriptError.measure("no configured circle")
      }
      let ring = try measureRing(image, pixelsPerPoint: pixelsPerPoint)
      circles.append(
        CircleMeasure(
          weight: weightName, scale: scaleName, stroke: ring.stroke, outerDiameter: ring.outer))
    }
  }
  return MeasureResponse(symbol: "circle", pointSize: pointSize, circles: circles)
}

/// Writes a value as JSON on stdout.
func write<T: Encodable>(_ value: T) throws {
  let encoder = JSONEncoder()
  encoder.outputFormatting = [.sortedKeys]
  FileHandle.standardOutput.write(try encoder.encode(value))
  FileHandle.standardOutput.write(Data("\n".utf8))
}

do {
  switch CommandLine.arguments.dropFirst().first {
  case "outline":
    let input = FileHandle.standardInput.readDataToEndOfFile()
    try write(try outline(JSONDecoder().decode(OutlineRequest.self, from: input)))
  case "measure":
    try write(try measure())
  default:
    throw ScriptError.usage
  }
} catch {
  FileHandle.standardError.write(Data("symbols.swift: \(error)\n".utf8))
  exit(1)
}
