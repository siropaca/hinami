import MapKit
import MapLibre
import SwiftUI

/// The small still map of an album page (行った土地, AlbumPages.tsx "PlacesMap"): the season's
/// places as ink dots, made once as an image by MKMapSnapshotter (A) and MLNMapSnapshotter (B).
@MainActor
final class AlbumSnapshots: ObservableObject {
    @Published var apple: UIImage?
    @Published var libre: UIImage?
    @Published var log: [String] = []

    /// Makes both images at the album map's size.
    func run(config: SpikeConfig, size: CGSize) {
        let palette = Palette.of(dark: config.dark)
        let points = SamplePlaces.album.map(\.coordinate)
        let (sw, ne) = Self.bounds(points, pad: 0.18)

        // A: MapKit, muted, no points of interest.
        let o = MKMapSnapshotter.Options()
        let mk = MKStandardMapConfiguration(elevationStyle: .flat, emphasisStyle: .muted)
        mk.pointOfInterestFilter = .excludingAll
        o.preferredConfiguration = mk
        o.region = MKCoordinateRegion(
            center: CLLocationCoordinate2D(latitude: (sw.latitude + ne.latitude) / 2, longitude: (sw.longitude + ne.longitude) / 2),
            span: MKCoordinateSpan(latitudeDelta: ne.latitude - sw.latitude, longitudeDelta: ne.longitude - sw.longitude))
        o.size = size
        o.traitCollection = UITraitCollection(userInterfaceStyle: config.dark ? .dark : .light)
        let started = Date()
        MKMapSnapshotter(options: o).start { [weak self] snap, error in
            Task { @MainActor in
                guard let self else { return }
                guard let snap else { self.log.append("MapKit snapshot failed: \(String(describing: error))"); return }
                self.apple = Self.dots(on: snap.image, points: points.map(snap.point(for:)), palette: palette)
                self.log.append(String(format: "MapKit snapshot %.2fs", Date().timeIntervalSince(started)))
                Self.save(self.apple, "album-mapkit-\(config.dark ? "dark" : "light").png")
            }
        }

        // B: MapLibre with HINAMI's style.
        let lo = MLNMapSnapshotOptions(styleURL: HinamiStyle.fileURL(config, dark: config.dark),
                                       camera: MLNMapCamera(), size: size)
        lo.coordinateBounds = MLNCoordinateBounds(sw: sw, ne: ne)
        let snapper = MLNMapSnapshotter(options: lo)
        let lStarted = Date()
        snapper.start { [weak self] snap, error in
            Task { @MainActor in
                guard let self else { return }
                guard let snap else { self.log.append("MapLibre snapshot failed: \(String(describing: error))"); return }
                self.libre = Self.dots(on: snap.image, points: points.map(snap.point(for:)), palette: palette)
                self.log.append(String(format: "MapLibre snapshot %.2fs (logo %@, attribution %@)",
                                       Date().timeIntervalSince(lStarted),
                                       lo.showsLogo ? "on" : "off", lo.showsAttribution ? "on" : "off"))
                Self.save(self.libre, "album-maplibre-\(config.dark ? "dark" : "light").png")
            }
        }
        holder = snapper
    }

    /// The snapshotter must live until it finishes.
    private var holder: AnyObject?

    private static func bounds(_ pts: [CLLocationCoordinate2D], pad: Double) -> (CLLocationCoordinate2D, CLLocationCoordinate2D) {
        let lats = pts.map(\.latitude), lngs = pts.map(\.longitude)
        let (s, n, w, e) = (lats.min()!, lats.max()!, lngs.min()!, lngs.max()!)
        let dy = (n - s) * pad, dx = (e - w) * pad
        return (CLLocationCoordinate2D(latitude: s - dy, longitude: w - dx), CLLocationCoordinate2D(latitude: n + dy, longitude: e + dx))
    }

    /// Ink dots in paper rings where each meal was (AlbumPages.tsx: 8 pt, 1.5 pt ring).
    private static func dots(on image: UIImage, points: [CGPoint], palette: Palette) -> UIImage {
        UIGraphicsImageRenderer(size: image.size, format: {
            let f = UIGraphicsImageRendererFormat(); f.scale = image.scale; return f
        }()).image { ctx in
            image.draw(at: .zero)
            for p in points {
                let r = CGRect(x: p.x - 4, y: p.y - 4, width: 8, height: 8)
                palette.paper.setFill(); ctx.cgContext.fillEllipse(in: r.insetBy(dx: -1.5, dy: -1.5))
                palette.ink.setFill(); ctx.cgContext.fillEllipse(in: r)
            }
        }
    }

    private static func save(_ image: UIImage?, _ name: String) {
        guard let data = image?.pngData(),
              let dir = FileManager.default.urls(for: .documentDirectory, in: .userDomainMask).first else { return }
        try? data.write(to: dir.appendingPathComponent(name))
    }
}

/// The album page's map in both ways, one above the other.
struct AlbumView: View {
    let config: SpikeConfig
    @StateObject private var snaps = AlbumSnapshots()

    var body: some View {
        let palette = Palette.of(dark: config.dark)
        let width = UIScreen.main.bounds.width - 40
        let size = CGSize(width: width, height: (width * 0.6).rounded())
        VStack(alignment: .leading, spacing: 14) {
            Text("行った土地").font(.custom("HiraMinProN-W3", size: 22)).foregroundStyle(palette.ink.ui)
            label("A  MapKit (MKMapSnapshotter, muted)", palette)
            frame(snaps.apple, size, palette)
            label("B  MapLibre (MLNMapSnapshotter, HINAMI)", palette)
            frame(snaps.libre, size, palette)
            ForEach(snaps.log, id: \.self) { Text($0).font(.system(size: 11)).foregroundStyle(palette.inkSecondary.ui) }
            Spacer()
        }
        .padding(.horizontal, 20)
        .padding(.top, 70)
        .frame(maxWidth: .infinity, maxHeight: .infinity, alignment: .topLeading)
        .background(palette.paper.ui)
        .onAppear { snaps.run(config: config, size: size) }
    }

    private func label(_ s: String, _ p: Palette) -> some View {
        Text(s).font(.system(size: 12)).foregroundStyle(p.inkSecondary.ui)
    }

    private func frame(_ image: UIImage?, _ size: CGSize, _ p: Palette) -> some View {
        Group {
            if let image { Image(uiImage: image).resizable() } else { p.surface.ui }
        }
        .frame(width: size.width, height: size.height)
        .clipShape(RoundedRectangle(cornerRadius: 3))
        .overlay(RoundedRectangle(cornerRadius: 3).stroke(p.rule.ui, lineWidth: 1))
    }
}
