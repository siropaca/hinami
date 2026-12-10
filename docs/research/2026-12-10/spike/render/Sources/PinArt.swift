import SwiftUI
import UIKit

/// The pin of the mock (apps/mobile/src/screens/days/MapScreen.tsx "Pin"): the place's newest
/// print in a paper mount, the number of meals in Cormorant on the mount's lower margin, and an
/// ink dot on the exact spot. Gathered places show a small pile; the chosen pin's mount is gold.
struct PinArt: View {
    let count: Int
    let tone: UInt32
    let pile: Bool
    let selected: Bool
    let home: Bool
    let palette: Palette

    /// Size of the whole image. The dot's center is `dotFromBottom` above the bottom edge.
    static let size = CGSize(width: 60, height: 75)
    static let dotFromBottom: CGFloat = 3

    var body: some View {
        VStack(spacing: 3) {
            ZStack {
                if pile {
                    ForEach([5.0, -6.0], id: \.self) { deg in
                        RoundedRectangle(cornerRadius: 3)
                            .fill(palette.paper.ui)
                            .overlay(RoundedRectangle(cornerRadius: 3).stroke(palette.ink.ui.opacity(0.25), lineWidth: 0.75))
                            .frame(width: 48, height: 63)
                            .rotationEffect(.degrees(deg))
                    }
                }
                VStack(spacing: 0) {
                    PhotoStandIn(tone: tone)
                        .frame(width: 42, height: 42)
                        .clipShape(RoundedRectangle(cornerRadius: 2))
                    HStack(spacing: 2) {
                        if home {
                            Image(systemName: "house.fill").font(.system(size: 8))
                        }
                        Text("\(count)")
                            .font(.custom("CormorantGaramond-Medium", size: 15))
                    }
                    .foregroundStyle(selected ? palette.onGold.ui : palette.ink.ui)
                    .frame(height: 18)
                }
                .padding(.top, 3)
                .frame(width: 48, height: 63, alignment: .top)
                .background(selected ? palette.gold.ui : palette.paper.ui, in: RoundedRectangle(cornerRadius: 3))
                .overlay(RoundedRectangle(cornerRadius: 3).stroke(palette.ink.ui.opacity(selected ? 0 : 0.25), lineWidth: 0.75))
            }
            .frame(width: 60, height: 66)
            Circle()
                .fill(palette.ink.ui)
                .frame(width: 6, height: 6)
                .overlay(Circle().stroke(palette.paper.ui, lineWidth: 1.5))
        }
        .frame(width: Self.size.width, height: Self.size.height)
    }
}

/// A stand-in for a food photo (the spike has no photos): a warm tone with a plate's light.
struct PhotoStandIn: View {
    let tone: UInt32

    var body: some View {
        let c = hex(tone).ui
        ZStack {
            LinearGradient(colors: [c.opacity(0.75), c], startPoint: .topLeading, endPoint: .bottomTrailing)
            Ellipse()
                .fill(RadialGradient(colors: [.white.opacity(0.45), .clear], center: .center, startRadius: 2, endRadius: 18))
                .frame(width: 30, height: 24)
                .offset(x: -3, y: 2)
        }
    }
}

/// Draws pins into images, for MKAnnotationView and for MapLibre's style images.
@MainActor
enum PinImages {
    /// One place's pin.
    static func single(_ place: Place, palette: Palette, selected: Bool) -> UIImage {
        render(PinArt(count: place.count, tone: place.tone, pile: false, selected: selected, home: place.home, palette: palette))
    }

    /// A pin of gathered places.
    static func pile(count: Int, tone: UInt32, palette: Palette) -> UIImage {
        render(PinArt(count: count, tone: tone, pile: true, selected: false, home: false, palette: palette))
    }

    private static func render(_ view: PinArt) -> UIImage {
        let r = ImageRenderer(content: view)
        r.scale = 3
        return r.uiImage ?? UIImage()
    }
}
