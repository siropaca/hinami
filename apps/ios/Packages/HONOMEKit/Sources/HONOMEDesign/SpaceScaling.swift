import CoreGraphics

#if canImport(UIKit)
  import SwiftUI
  import UIKit
#endif

extension Tokens.Space {
  /// How much the spaces grow with the text size (docs/design/tokens.md "余白": "文字を大きくした
  /// ときは、余白も文字に合わせて広げる"). For each step body text grows past its default, the
  /// spaces grow by `Tokens.SpaceGrowth.rate` of it, up to `Tokens.SpaceGrowth.limit` steps past.
  /// The values come from packages/design (`spaceGrowth`), which the spec mock's `useSpace` reads.
  /// - Parameter bodyRatio: How much body text grows against the default text size.
  /// - Returns: The multiplier for a space, 1 at the default size and smaller.
  public static func growth(bodyRatio: CGFloat) -> CGFloat {
    1 + min(max(bodyRatio - 1, 0), Tokens.SpaceGrowth.limit) * Tokens.SpaceGrowth.rate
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
