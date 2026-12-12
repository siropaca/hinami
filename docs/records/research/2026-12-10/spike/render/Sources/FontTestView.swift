import MapLibre
import SwiftUI

/// Which font MapLibre draws Japanese labels with: the same words as map labels (MapLibre) and as
/// UIKit text in named fonts, one above the other. Kanji whose Japanese and Chinese forms differ
/// (骨, 直, 角, 今, 写) show whether a Japanese font was used.
struct FontTestView: View {
    let config: SpikeConfig

    static let sample = "骨直角今写 かなカナ JR 1"

    /// The font stacks tried as map labels, as a style's text-font would name them.
    static let stacks: [(String, [String])] = [
        ("text-font: Noto Sans Regular (HINAMI の駅名)", ["Noto Sans Regular"]),
        ("text-font: Hiragino Mincho ProN W3 (区の名前)", ["Hiragino Mincho ProN W3", "Noto Sans Regular"]),
        ("text-font: PingFang SC Regular (比べる用)", ["PingFang SC Regular", "Noto Sans Regular"]),
        ("text-font: Hiragino Sans W6 (太さを名前で選ぶ)", ["Hiragino Sans W6", "Noto Sans Regular"]),
    ]

    var body: some View {
        let p = Palette.of(dark: config.dark)
        let plist = Bundle.main.object(forInfoDictionaryKey: "MLNIdeographicFontFamilyName")
        VStack(alignment: .leading, spacing: 6) {
            Text("UIKit で名前を指定した文字 (基準)").font(.system(size: 11)).foregroundStyle(p.inkSecondary.ui)
            ref("HiraginoSans-W3", p)
            ref("HiraMinProN-W3", p)
            ref("PingFangSC-Regular", p)
            ref("HiraginoSans-W6", p)
            Text("MapLibre の地図の文字 (Info.plist: \(String(describing: plist ?? "なし")), 端末の言語: \(Locale.preferredLanguages.first ?? "?"))")
                .font(.system(size: 11)).foregroundStyle(p.inkSecondary.ui).padding(.top, 10)
            FontTestMap(config: config).frame(height: 420)
            Spacer()
        }
        .padding(.horizontal, 16)
        .padding(.top, 64)
        .background(p.paper.ui)
    }

    private func ref(_ font: String, _ p: Palette) -> some View {
        VStack(alignment: .leading, spacing: 0) {
            Text(font).font(.system(size: 10)).foregroundStyle(p.inkSecondary.ui)
            Text(Self.sample).font(.custom(font, size: 22)).foregroundStyle(p.ink.ui)
        }
    }
}

/// A plain map whose only features are the sample words, drawn with each font stack.
struct FontTestMap: UIViewRepresentable {
    let config: SpikeConfig

    func makeUIView(context: Context) -> MLNMapView {
        let p = Palette.of(dark: config.dark)
        let center = CLLocationCoordinate2D(latitude: 35.6467, longitude: 139.7101)
        var features: [[String: Any]] = []
        var layers: [[String: Any]] = [["id": "bg", "type": "background", "paint": ["background-color": p.paper.hexString]]]
        for (i, (title, stack)) in FontTestView.stacks.enumerated() {
            let lat = center.latitude + 0.0012 - Double(i) * 0.0008
            features.append(["type": "Feature", "properties": ["i": i, "title": title],
                             "geometry": ["type": "Point", "coordinates": [center.longitude - 0.0017, lat]]])
            layers.append([
                "id": "t\(i)", "type": "symbol", "source": "words", "filter": ["==", ["get", "i"], i],
                "layout": ["text-field": ["format", ["get", "title"], ["font-scale": 0.5, "text-font": ["literal", ["Noto Sans Regular"]]],
                                          "\n", [:], FontTestView.sample, [:]],
                           "text-font": stack, "text-size": 22, "text-anchor": "left", "text-justify": "left",
                           "text-max-width": 40, "text-allow-overlap": true],
                "paint": ["text-color": p.ink.hexString],
            ])
        }
        let style: [String: Any] = [
            "version": 8,
            "glyphs": "file://\(config.glyphsPath)/{fontstack}/{range}.pbf",
            "sources": ["words": ["type": "geojson", "data": ["type": "FeatureCollection", "features": features]]],
            "layers": layers,
        ]
        let map = MLNMapView(frame: .zero)
        map.styleJSON = String(data: try! JSONSerialization.data(withJSONObject: style), encoding: .utf8)!
        map.logoView.isHidden = true
        map.attributionButton.isHidden = true
        map.setCenter(center, zoomLevel: 16, animated: false)
        return map
    }

    func updateUIView(_ uiView: MLNMapView, context: Context) {}
}

extension UIColor {
    /// The color as #RRGGBB for a style.
    var hexString: String {
        var r: CGFloat = 0, g: CGFloat = 0, b: CGFloat = 0, a: CGFloat = 0
        getRed(&r, green: &g, blue: &b, alpha: &a)
        return String(format: "#%02X%02X%02X", Int(r * 255), Int(g * 255), Int(b * 255))
    }
}
