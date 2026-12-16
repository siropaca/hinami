import CoreGraphics

#if canImport(UIKit)
  import SwiftUI
  import UIKit
#endif

extension Tokens.Space {
  /// How far past the default the growth of body text counts: from three times the default size
  /// of body text, the spaces stop growing (twice their default).
  public static let growthLimit: CGFloat = 2
  /// How much the spaces grow for each step that body text grows: half as much, so that larger
  /// text keeps its air without pushing the page apart.
  public static let growthRate: CGFloat = 0.5

  /// How much the spaces grow with the text size (docs/design/tokens.md "余白": "文字を大きくした
  /// ときは、余白も文字に合わせて広げる"). The same rule as the spec mock's `useSpace`.
  /// - Parameter bodyRatio: How much body text grows against the default text size.
  /// - Returns: The multiplier for a space, 1 at the default size and smaller.
  public static func growth(bodyRatio: CGFloat) -> CGFloat {
    1 + min(max(bodyRatio - 1, 0), growthLimit) * growthRate
  }

  /// A space grown with the text size, rounded to a whole point as the spec mock rounds it.
  /// - Parameters:
  ///   - space: The space at the default text size, as `Tokens.Space.space4`.
  ///   - bodyRatio: How much body text grows against the default text size.
  /// - Returns: The space in points.
  public static func scaled(_ space: CGFloat, bodyRatio: CGFloat) -> CGFloat {
    (space * growth(bodyRatio: bodyRatio)).rounded()
  }

  #if canImport(UIKit)
    /// A space grown with a SwiftUI text size (`@Environment(\.dynamicTypeSize)`).
    /// - Parameters:
    ///   - space: The space at the default text size, as `Tokens.Space.space4`.
    ///   - dynamicTypeSize: The text size.
    /// - Returns: The space in points.
    public static func scaled(_ space: CGFloat, at dynamicTypeSize: DynamicTypeSize) -> CGFloat {
      let traits = UITraitCollection(
        preferredContentSizeCategory: UIContentSizeCategory(dynamicTypeSize))
      let body: CGFloat = 17
      let grown = UIFontMetrics(forTextStyle: .body).scaledValue(for: body, compatibleWith: traits)
      return scaled(space, bodyRatio: grown / body)
    }
  #endif
}
