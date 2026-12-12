// Harvest Apple MapKit food & drink POIs around a point, as a baseline set.
//
// MKLocalPointsOfInterestRequest returns only the top ~30-50 items inside the
// requested circle (not sorted by distance), so one request cannot enumerate an
// area. This tool covers a 650 m disk with a grid of small requests and splits any
// grid request that looks saturated (25+ items) into four smaller ones (110 m ->
// 82 m -> 62 m), and writes the union of everything it saw. Deeper levels were
// tried and found almost nothing new (46 m: 0 new items at the suburban point), but
// the dense city-centre point (Ebisu) still found many new items at 62 m, so its set
// is not complete there.
//
// Build: swiftc -O apple_harvest.swift -o apple_harvest
// Run:   ./apple_harvest <name> <lat> <lon> <out.jsonl> -AppleLanguages '(ja-JP)' -AppleLocale ja_JP
import Foundation
import MapKit

let foodCategories: [MKPointOfInterestCategory] = [
    .restaurant, .cafe, .bakery, .nightlife, .brewery, .winery, .distillery, .foodMarket,
]
let saturationCount = 25
let minRadius = 70.0
let gridRadius = 110.0
let pauseNanos: UInt64 = 1_250_000_000

struct Query {
    let lat: Double
    let lon: Double
    let radius: Double
    let categories: [MKPointOfInterestCategory]
}

/// Offset a coordinate by meters east (dx) and north (dy).
func offset(_ lat: Double, _ lon: Double, _ dx: Double, _ dy: Double) -> (Double, Double) {
    (lat + dy / 110_540.0, lon + dx / (111_320.0 * cos(lat * .pi / 180)))
}

/// Run one request, retrying on throttling. Returns nil on hard failure.
func runQuery(_ q: Query) async -> [MKMapItem]? {
    let req = MKLocalPointsOfInterestRequest(
        center: CLLocationCoordinate2D(latitude: q.lat, longitude: q.lon), radius: q.radius)
    req.pointOfInterestFilter = MKPointOfInterestFilter(including: q.categories)
    for attempt in 0..<12 {
        try? await Task.sleep(nanoseconds: pauseNanos)
        do {
            return try await MKLocalSearch(request: req).start().mapItems
        } catch {
            let code = (error as NSError).code
            if code == MKError.placemarkNotFound.rawValue { return [] }
            FileHandle.standardError.write("error code \(code) attempt \(attempt)\n".data(using: .utf8)!)
            try? await Task.sleep(nanoseconds: 30_000_000_000)
        }
    }
    return nil
}

let args = CommandLine.arguments
let name = args[1]
let lat0 = Double(args[2])!
let lon0 = Double(args[3])!
let outPath = args[4]
FileManager.default.createFile(atPath: outPath, contents: nil)
let out = FileHandle(forWritingAtPath: outPath)!

var queue: [Query] = []
let spacing = 150.0
var gy = -700.0
while gy <= 700.0 {
    var gx = -700.0
    while gx <= 700.0 {
        if hypot(gx, gy) <= 650 + spacing / 2 {
            let (la, lo) = offset(lat0, lon0, gx, gy)
            queue.append(Query(lat: la, lon: lo, radius: gridRadius, categories: foodCategories))
        }
        gx += spacing
    }
    gy += spacing
}
for r in [400.0, 1000.0, 1500.0] {
    queue.append(Query(lat: lat0, lon: lon0, radius: r, categories: foodCategories))
}

var seen = Set<String>()
var nQueries = 0
let center = CLLocation(latitude: lat0, longitude: lon0)
while !queue.isEmpty {
    let q = queue.removeFirst()
    guard let items = await runQuery(q) else { continue }
    nQueries += 1
    for it in items {
        let key = it.identifier?.rawValue ?? "\(it.name ?? "")@\(it.location.coordinate.latitude),\(it.location.coordinate.longitude)"
        let isNew = seen.insert(key).inserted
        let rec: [String: Any] = [
            "point": name, "query_index": nQueries, "query_lat": q.lat, "query_lon": q.lon,
            "query_radius": q.radius, "query_categories": q.categories.count, "new": isNew,
            "id": key, "name": it.name ?? "", "category": it.pointOfInterestCategory?.rawValue ?? "",
            "lat": it.location.coordinate.latitude, "lon": it.location.coordinate.longitude,
            "dist_from_point": it.location.distance(from: center),
            "address": it.address?.fullAddress ?? "", "phone": it.phoneNumber ?? "",
            "url": it.url?.absoluteString ?? "",
        ]
        let data = try! JSONSerialization.data(withJSONObject: rec, options: [.sortedKeys])
        out.write(data)
        out.write("\n".data(using: .utf8)!)
    }
    // Only the grid requests (and their children) are split; the wide ones are one-shot.
    if items.count >= saturationCount && q.radius <= gridRadius {
        if q.radius > minRadius {
            let h = q.radius / 2
            for (sx, sy) in [(1.0, 1.0), (1.0, -1.0), (-1.0, 1.0), (-1.0, -1.0)] {
                let (la, lo) = offset(q.lat, q.lon, sx * h, sy * h)
                queue.append(Query(lat: la, lon: lo, radius: q.radius * 0.75, categories: q.categories))
            }
        }
    }
    if nQueries % 20 == 0 {
        print("\(name) queries=\(nQueries) queue=\(queue.count) unique=\(seen.count)")
        fflush(stdout)
    }
}
print("\(name) done queries=\(nQueries) unique=\(seen.count)")
