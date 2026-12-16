import HONOMEDesign
import SwiftUI

/// いまの食事の帯, before the first record (docs/ux/recording.md "いまの食事の帯"): the words that
/// point to the gold ＋, and the ＋. The OS fixes the strip's height (48pt), so the words grow with
/// the text size only up to `Tokens.Typography.stripTextCap`, set tight to fit two lines.
/// VoiceOver passes the words over and reads the ＋ with its hint, which says the same: the ＋ of
/// the words and 記録する of the button would be heard as two things.
struct NowStrip: View {
  /// The line height of the words as a ratio of their size: the running-text leading of the
  /// token would not let two lines fit (the spec mock's `stripLeading`).
  private static let leading: CGFloat = 1.3
  /// The gap between the words and the ＋.
  private static let gap: CGFloat = 10
  /// The space between the ＋ and the strip's right end: half of what the ＋ is shorter than
  /// the strip (AddButton.inset).
  private static let trailing: CGFloat = AddButton.inset / 2

  var body: some View {
    HStack(spacing: Self.gap) {
      Text(.stripEmpty)
        .textStyle(
          Tokens.Typography.footnote, placeCap: Tokens.Typography.stripTextCap,
          leading: Self.leading
        )
        .foregroundStyle(.inkSecondary)
        .lineLimit(2)
        .frame(maxWidth: .infinity, alignment: .leading)
        .accessibilityHidden(true)
      AddButton()
    }
    .padding(.leading, Tokens.Layout.CapsuleInset.regular)
    .padding(.trailing, Self.trailing)
  }
}

/// The gold ＋, where every record starts (docs/ux/recording.md). It opens the ways to record
/// from 段 2; until then it does nothing when pressed, and gives no touch feedback either, since
/// nothing moves. It still reads out what it is for.
struct AddButton: View {
  /// How much shorter the ＋ is than the strip (48pt): it is 36pt across.
  static let inset: CGFloat = 12
  /// The height the OS gives the strip.
  static let stripHeight: CGFloat = 48
  /// The least size of the place that takes a press (HIG: 44pt).
  static let minTarget: CGFloat = 44
  /// The size of the plus against the button (the spec mock's 0.52).
  private static let plusRatio: CGFloat = 0.52

  private var size: CGFloat { Self.stripHeight - Self.inset }

  var body: some View {
    Button {
      // Opens the ways to record from 段 2.
    } label: {
      Image(systemName: "plus")
        .font(.system(size: (size * Self.plusRatio).rounded(), weight: .regular))
        .foregroundStyle(.onGold)
        .frame(width: size, height: size)
        .background(.gold, in: .circle)
        .shadow(color: .black.opacity(0.22), radius: 8, y: 6)
        .contentShape(.circle.inset(by: -(Self.minTarget - size) / 2))
    }
    .buttonStyle(StillButtonStyle())
    .accessibilityLabel(Text(.stripAdd))
    .accessibilityHint(Text(.stripAddHint))
  }
}

/// A button that does not change when pressed: for a button that does nothing yet.
struct StillButtonStyle: ButtonStyle {
  func makeBody(configuration: Configuration) -> some View {
    configuration.label
  }
}
