import CoreLocation
import Foundation

/// Which map draws the screen.
enum Engine: String {
    /// A: Apple's map (MKMapView, muted), with MapKit's own clustering.
    case mapkit
    /// A, drawn with SwiftUI's Map (muted). SwiftUI's Map has no clustering.
    case swiftui
    /// B: the Protomaps basemap drawn by MapLibre Native with HINAMI's paper style.
    case maplibre
}

/// The three widths the two maps are compared at.
enum Scale: String, CaseIterable {
    /// A street in Ebisu, about 1 km across.
    case street
    /// The town, about 8 km across.
    case city
    /// The region, about 80 km across (wider than 60 km: land, sea and the Shinkansen only).
    case region

    /// Where the camera looks.
    var center: CLLocationCoordinate2D {
        switch self {
        case .street: CLLocationCoordinate2D(latitude: 35.6467, longitude: 139.7101)
        case .city: CLLocationCoordinate2D(latitude: 35.672, longitude: 139.705)
        case .region: CLLocationCoordinate2D(latitude: 35.55, longitude: 139.62)
        }
    }

    /// Kilometers across the screen.
    var kmWide: Double {
        switch self {
        case .street: 1
        case .city: 8
        case .region: 80
        }
    }
}

/// What the app shows.
enum Screen: String {
    /// The map with pins, at one scale.
    case map
    /// The small still maps of an album page (MKMapSnapshotter and MLNMapSnapshotter).
    case album
    /// Labels drawn by MapLibre next to labels drawn by UIKit, to see which font MapLibre used.
    case fonts
}

/// Launch arguments of the spike (for example `-engine maplibre -scale city -dark YES`).
struct SpikeConfig {
    let engine: Engine
    let scale: Scale
    let dark: Bool
    let screen: Screen
    /// Absolute path of the PMTiles file (the simulator reads the Mac's file system).
    let tilesPath: String
    /// Absolute path of the folder of glyph PBFs ({fontstack}/{range}.pbf).
    let glyphsPath: String
    /// Absolute path of the railway GeoJSON (JR, Shinkansen, other companies), made by scripts/extract_rail.py.
    let railPath: String
    /// Absolute path of the station GeoJSON (one point per name), made by scripts/extract_stations.py.
    let stationsPath: String
    /// Tile size MapLibre lays the vector tiles out at (512 is the basemap's own; 256 asks for one zoom deeper).
    let tileSize: Int
    /// Whether MapLibre shows its tile borders.
    let debugTiles: Bool
    /// Height covered at the bottom (the tab bar and the strip): the map's logo and credit go above it.
    let bottomInset: Double

    /// Reads the launch arguments.
    static func fromArguments() -> SpikeConfig {
        let d = UserDefaults.standard
        let base = d.string(forKey: "data") ?? ""
        return SpikeConfig(
            engine: Engine(rawValue: d.string(forKey: "engine") ?? "") ?? .maplibre,
            scale: Scale(rawValue: d.string(forKey: "scale") ?? "") ?? .city,
            dark: d.bool(forKey: "dark"),
            screen: Screen(rawValue: d.string(forKey: "screen") ?? "") ?? .map,
            tilesPath: d.string(forKey: "tiles") ?? "\(base)/tiles/kanto.pmtiles",
            glyphsPath: d.string(forKey: "glyphs") ?? "\(base)/glyphs",
            railPath: d.string(forKey: "rail") ?? "\(base)/tiles/rail.geojson",
            stationsPath: d.string(forKey: "stations") ?? "\(base)/tiles/stations.geojson",
            tileSize: d.integer(forKey: "tileSize") == 0 ? 512 : d.integer(forKey: "tileSize"),
            debugTiles: d.bool(forKey: "debugTiles"),
            bottomInset: d.double(forKey: "bottomInset")
        )
    }
}
