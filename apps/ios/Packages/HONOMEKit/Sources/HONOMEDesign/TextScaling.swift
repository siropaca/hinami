import CoreGraphics

#if canImport(UIKit)
  import SwiftUI
  import UIKit
#endif

extension TextStyleToken {
  /// How much the text grows: as much as its Dynamic Type style grows, held under the token's
  /// own cap (`maxScale`) and the cap of the place it is drawn in, if any (the strip's
  /// `Tokens.Typography.stripTextCap`). The same rule as the spec mock's `tokenScale`.
  /// - Parameters:
  ///   - styleRatio: How much the Dynamic Type style grows against the default text size.
  ///   - placeCap: The cap of the place, if any.
  /// - Returns: The multiplier for the size and the line height.
  public func scale(styleRatio: CGFloat, placeCap: CGFloat? = nil) -> CGFloat {
    min(styleRatio, maxScale ?? .infinity, placeCap ?? .infinity)
  }
}

#if canImport(UIKit)
  extension DynamicTypeStyle {
    /// The UIKit text style of the same name.
    public var uiTextStyle: UIFont.TextStyle {
      switch self {
      case .largeTitle: .largeTitle
      case .title1: .title1
      case .title2: .title2
      case .title3: .title3
      case .headline: .headline
      case .body: .body
      case .callout: .callout
      case .subheadline: .subheadline
      case .footnote: .footnote
      case .caption1: .caption1
      case .caption2: .caption2
      }
    }
  }

  extension TextStyleToken {
    /// The multiplier at a text size: UIFontMetrics grows the size as the Dynamic Type style
    /// grows, and the result is held under size × the caps.
    /// - Parameters:
    ///   - traits: The traits that carry the text size; nil for the current ones.
    ///   - placeCap: The cap of the place, if any.
    /// - Returns: The multiplier for the size and the line height.
    public func scale(compatibleWith traits: UITraitCollection? = nil, placeCap: CGFloat? = nil)
      -> CGFloat
    {
      let metrics = UIFontMetrics(forTextStyle: dynamicType.uiTextStyle)
      let grown = metrics.scaledValue(for: size, compatibleWith: traits)
      return scale(styleRatio: grown / size, placeCap: placeCap)
    }

    /// The multiplier at a SwiftUI text size (`@Environment(\.dynamicTypeSize)`).
    /// - Parameters:
    ///   - dynamicTypeSize: The text size.
    ///   - placeCap: The cap of the place, if any.
    /// - Returns: The multiplier for the size and the line height.
    public func scale(at dynamicTypeSize: DynamicTypeSize, placeCap: CGFloat? = nil) -> CGFloat {
      let traits = UITraitCollection(
        preferredContentSizeCategory: UIContentSizeCategory(dynamicTypeSize))
      return scale(compatibleWith: traits, placeCap: placeCap)
    }
  }
#endif
