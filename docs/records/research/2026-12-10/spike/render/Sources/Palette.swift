import SwiftUI
import UIKit

/// The paper tones and the gold, from packages/design/src/colors.ts (standard contrast).
struct Palette {
    let paper: UIColor
    let surface: UIColor
    let ink: UIColor
    let inkSecondary: UIColor
    let rule: UIColor
    let gold: UIColor
    let onGold: UIColor

    /// Light (kinari) or dark (sumi) paper.
    static func of(dark: Bool) -> Palette {
        dark
            ? Palette(paper: hex(0x16130F), surface: hex(0x221E19), ink: hex(0xF2EDE4), inkSecondary: hex(0xA39B8F),
                      rule: hex(0x3A342C), gold: hex(0xB8995F), onGold: hex(0x16130F))
            : Palette(paper: hex(0xF3EEE6), surface: hex(0xEAE4D9), ink: hex(0x16130F), inkSecondary: hex(0x6B645B),
                      rule: hex(0xD6CEC0), gold: hex(0x8F7832), onGold: hex(0xF3EEE6))
    }
}

/// A color from 0xRRGGBB.
func hex(_ v: UInt32) -> UIColor {
    UIColor(red: CGFloat((v >> 16) & 0xFF) / 255, green: CGFloat((v >> 8) & 0xFF) / 255,
            blue: CGFloat(v & 0xFF) / 255, alpha: 1)
}

extension UIColor {
    /// The color as a SwiftUI color.
    var ui: Color { Color(uiColor: self) }
}
