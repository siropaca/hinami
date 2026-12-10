// Look up the English name of harvested Apple POIs by identifier, to match open-data
// records whose names are romanized (common in Overture, which often carries English names).
//
// Build: swiftc -O apple_names_en.swift -o apple_names_en
// Run:   ./apple_names_en <in.jsonl> <out.jsonl> <max_dist_m> -AppleLanguages '(en-US)' -AppleLocale en_US
import Foundation
import MapKit

let args = CommandLine.arguments
let inPath = args[1]
let outPath = args[2]
let maxDist = Double(args[3])!

var ids: [String] = []
var seen = Set<String>()
for line in try! String(contentsOfFile: inPath, encoding: .utf8).split(separator: "\n") {
    guard let obj = try? JSONSerialization.jsonObject(with: Data(line.utf8)) as? [String: Any],
          let id = obj["id"] as? String, let dist = obj["dist_from_point"] as? Double,
          dist <= maxDist, id.hasPrefix("I"), seen.insert(id).inserted else { continue }
    ids.append(id)
}
FileManager.default.createFile(atPath: outPath, contents: nil)
let out = FileHandle(forWritingAtPath: outPath)!
var done = 0
for raw in ids {
    guard let ident = MKMapItem.Identifier(rawValue: raw) else { continue }
    var name = ""
    for _ in 0..<8 {
        try? await Task.sleep(nanoseconds: 1_250_000_000)
        do {
            name = try await MKMapItemRequest(mapItemIdentifier: ident).mapItem.name ?? ""
            break
        } catch {
            if (error as NSError).code == MKError.loadingThrottled.rawValue {
                try? await Task.sleep(nanoseconds: 30_000_000_000)
            } else { break }
        }
    }
    let data = try! JSONSerialization.data(withJSONObject: ["id": raw, "name_en": name], options: [.sortedKeys])
    out.write(data)
    out.write("\n".data(using: .utf8)!)
    done += 1
    if done % 50 == 0 { print("\(inPath) \(done)/\(ids.count)"); fflush(stdout) }
}
print("done \(done)/\(ids.count)")
