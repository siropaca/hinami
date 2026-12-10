import MapLibre
import SwiftUI

/// Loads HINAMI's style (style/hinami-*.json) and fills in where the tiles, glyphs, railways and
/// stations are. Production would point these at HTTPS URLs instead of files.
enum HinamiStyle {
    /// The style as a JSON string.
    static func json(_ config: SpikeConfig, dark: Bool) -> String {
        let name = dark ? "hinami-dark" : "hinami-light"
        guard let url = Bundle.main.url(forResource: name, withExtension: "json"),
              let data = try? Data(contentsOf: url),
              var style = try? JSONSerialization.jsonObject(with: data) as? [String: Any]
        else { return "{}" }
        style["glyphs"] = "file://\(config.glyphsPath)/{fontstack}/{range}.pbf"
        var sources = style["sources"] as? [String: Any] ?? [:]
        var tiles = sources["protomaps"] as? [String: Any] ?? [:]
        tiles["url"] = "pmtiles://file://\(config.tilesPath)"
        tiles["tileSize"] = config.tileSize
        sources["protomaps"] = tiles
        for (key, path) in [("rail", config.railPath), ("stations", config.stationsPath)] {
            var source = sources[key] as? [String: Any] ?? [:]
            source["data"] = "file://\(path)"
            sources[key] = source
        }
        style["sources"] = sources
        let out = try? JSONSerialization.data(withJSONObject: style)
        return out.flatMap { String(data: $0, encoding: .utf8) } ?? "{}"
    }

    /// The style written to a file (MLNMapSnapshotter takes a style URL).
    static func fileURL(_ config: SpikeConfig, dark: Bool) -> URL {
        let url = FileManager.default.temporaryDirectory.appendingPathComponent(dark ? "style-dark.json" : "style-light.json")
        try? json(config, dark: dark).write(to: url, atomically: true, encoding: .utf8)
        return url
    }

    /// MapLibre's zoom for a width across the screen (512 pt tiles, Web Mercator).
    static func zoom(kmWide: Double, latitude: Double, screenWidth: Double) -> Double {
        log2(40_075_016.686 * cos(latitude * .pi / 180) * screenWidth / (512 * kmWide * 1000))
    }
}

/// Option B: the Protomaps basemap drawn by MapLibre Native with HINAMI's paper style. Pins are
/// style images on a clustered GeoJSON source (MapLibre gathers near points itself).
struct LibreMapView: UIViewRepresentable {
    let config: SpikeConfig
    let palette: Palette

    func makeCoordinator() -> Coordinator { Coordinator(palette: palette) }

    func makeUIView(context: Context) -> MLNMapView {
        let map = MLNMapView(frame: .zero)
        map.delegate = context.coordinator
        map.styleJSON = HinamiStyle.json(config, dark: config.dark)
        // The OSM credit is drawn as visible text by RootView; MapLibre's own logo is not required.
        map.logoView.isHidden = true
        map.attributionButton.isHidden = true
        map.compassView.isHidden = true
        map.isPitchEnabled = false
        map.isRotateEnabled = false
        map.debugMask = config.debugTiles ? [.tileBoundariesMask, .tileInfoMask] : []
        let screenWidth = Double(UIScreen.main.bounds.width)
        map.setCenter(config.scale.center,
                      zoomLevel: HinamiStyle.zoom(kmWide: config.scale.kmWide, latitude: config.scale.center.latitude,
                                                  screenWidth: screenWidth),
                      animated: false)
        return map
    }

    func updateUIView(_ uiView: MLNMapView, context: Context) {}

    final class Coordinator: NSObject, MLNMapViewDelegate {
        let palette: Palette
        init(palette: Palette) { self.palette = palette }

        func mapView(_ mapView: MLNMapView, didFinishLoading style: MLNStyle) {
            MainActor.assumeIsolated { PinLayers.add(to: style, palette: palette) }
            print("[spike] style loaded, zoom \(mapView.zoomLevel)")
        }

        func mapViewDidFinishRenderingMap(_ mapView: MLNMapView, fullyRendered: Bool) {
            print("[spike] rendered fully=\(fullyRendered) zoom=\(mapView.zoomLevel)")
        }

        func mapViewDidFailLoadingMap(_ mapView: MLNMapView, withError error: any Error) {
            print("[spike] failed: \(error)")
        }
    }
}

/// The pins as style layers: one image per place, a pile image per number of meals.
@MainActor
enum PinLayers {
    static func add(to style: MLNStyle, palette: Palette) {
        for place in SamplePlaces.all {
            style.setImage(PinImages.single(place, palette: palette, selected: place.id == SamplePlaces.selectedID),
                           forName: "pin-\(place.id)")
        }
        for n in 1...80 {
            style.setImage(PinImages.pile(count: n, tone: 0x8A5A3B, palette: palette), forName: "pile-\(n)")
        }
        let features = SamplePlaces.all.map { place -> MLNPointFeature in
            let f = MLNPointFeature()
            f.coordinate = place.coordinate
            f.attributes = ["id": place.id, "count": place.count, "icon": "pin-\(place.id)"]
            return f
        }
        // The chosen pin stays out of the piles (its own source, drawn above them).
        let isChosen = { (f: MLNPointFeature) in (f.attributes["id"] as? String) == SamplePlaces.selectedID }
        let source = MLNShapeSource(identifier: "places", features: features.filter { !isChosen($0) }, options: [
            .clustered: true,
            .clusterRadius: 40,
            .maximumZoomLevelForClustering: 16,
            .clusterProperties: [
                "sum": [NSExpression(mglJSONObject: ["+", ["accumulated"], ["get", "sum"]]),
                        NSExpression(mglJSONObject: ["get", "count"])],
            ],
        ])
        style.addSource(source)

        let pins = MLNSymbolStyleLayer(identifier: "pins", source: source)
        pins.predicate = NSPredicate(mglJSONObject: ["!", ["has", "point_count"]])
        pins.iconImageName = NSExpression(forKeyPath: "icon")
        configure(pins)
        style.addLayer(pins)

        let piles = MLNSymbolStyleLayer(identifier: "piles", source: source)
        piles.predicate = NSPredicate(mglJSONObject: ["has", "point_count"])
        piles.iconImageName = NSExpression(mglJSONObject: ["concat", "pile-", ["to-string", ["min", 80, ["get", "sum"]]]])
        configure(piles)
        style.addLayer(piles)

        let chosenSource = MLNShapeSource(identifier: "chosen", features: features.filter(isChosen), options: nil)
        style.addSource(chosenSource)
        let chosen = MLNSymbolStyleLayer(identifier: "chosen", source: chosenSource)
        chosen.iconImageName = NSExpression(forKeyPath: "icon")
        configure(chosen)
        style.addLayer(chosen)
    }

    private static func configure(_ layer: MLNSymbolStyleLayer) {
        layer.iconAllowsOverlap = NSExpression(forConstantValue: true)
        layer.iconIgnoresPlacement = NSExpression(forConstantValue: true)
        layer.iconAnchor = NSExpression(forConstantValue: "bottom")
        layer.iconOffset = NSExpression(forConstantValue: NSValue(cgVector: CGVector(dx: 0, dy: PinArt.dotFromBottom)))
        layer.symbolZOrder = NSExpression(forConstantValue: "viewport-y")
    }
}
