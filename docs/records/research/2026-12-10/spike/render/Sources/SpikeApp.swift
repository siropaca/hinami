import SwiftUI

/// A spike to compare two ways of drawing HINAMI's map (open-questions.md "デザイン" 4):
/// A, Apple's map (MapKit, muted) with gold pins; B, the Protomaps basemap drawn by MapLibre
/// Native in HINAMI's paper tones. See README.md for the launch arguments.
@main
struct HinamiMapSpikeApp: App {
    var body: some Scene {
        WindowGroup { RootView(config: .fromArguments()) }
    }
}

struct RootView: View {
    let config: SpikeConfig

    var body: some View {
        let palette = Palette.of(dark: config.dark)
        Group {
            switch config.screen {
            case .map:
                ZStack(alignment: .bottomLeading) {
                    switch config.engine {
                    case .mapkit: AppleMapView(scale: config.scale, palette: palette, bottomInset: config.bottomInset).ignoresSafeArea()
                    case .swiftui: SwiftUIAppleMap(scale: config.scale, palette: palette, bottomInset: config.bottomInset).ignoresSafeArea()
                    case .maplibre:
                        LibreMapView(config: config, palette: palette).ignoresSafeArea()
                        OSMCredit(palette: palette).padding(.bottom, max(0, config.bottomInset - 34))
                    }
                    if config.bottomInset > 0 {
                        // Stands in for the tab bar and the strip of the current meal (OS glass).
                        Rectangle().fill(.ultraThinMaterial)
                            .frame(height: config.bottomInset)
                            .overlay(Text("タブバーといまの食事の帯の代わり").font(.system(size: 12)).foregroundStyle(.secondary))
                            .ignoresSafeArea(edges: .bottom)
                            .frame(maxHeight: .infinity, alignment: .bottom)
                            .allowsHitTesting(false)
                    }
                }
            case .album: AlbumView(config: config).ignoresSafeArea()
            case .fonts: FontTestView(config: config).ignoresSafeArea()
            }
        }
        .preferredColorScheme(config.dark ? .dark : .light)
    }
}

/// The smallest credit that meets the OSMF attribution guidelines: visible without a tap, the
/// word OpenStreetMap, linked to the copyright page. Drawn in the paper's pale ink.
struct OSMCredit: View {
    let palette: Palette

    var body: some View {
        Link(destination: URL(string: "https://www.openstreetmap.org/copyright")!) {
            Text("© OpenStreetMap")
                .font(.system(size: 10))
                .foregroundStyle(palette.inkSecondary.ui)
                .padding(.horizontal, 5)
                .padding(.vertical, 2)
                .background(palette.paper.ui.opacity(0.7), in: RoundedRectangle(cornerRadius: 3))
        }
        .padding(.leading, 8)
        .padding(.bottom, 4)
        .accessibilityLabel("地図のデータ: OpenStreetMap の協力者")
    }
}
