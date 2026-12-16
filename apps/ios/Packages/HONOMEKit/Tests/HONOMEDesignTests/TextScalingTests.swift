import CoreGraphics
import Testing

@testable import HONOMEDesign

@Suite("Text scaling")
struct TextScalingTests {
  @Test("grows with its style under the token's cap")
  func tokenCap() {
    let rank = Tokens.Typography.rank
    #expect(rank.scale(styleRatio: 1) == 1)
    #expect(rank.scale(styleRatio: 1.1) == 1.1)
    #expect(rank.scale(styleRatio: 2) == rank.maxScale)
  }

  @Test("the place's cap holds the strip's words")
  func placeCap() {
    let body = Tokens.Typography.body
    let cap = Tokens.Typography.stripTextCap
    #expect(body.scale(styleRatio: 3, placeCap: cap) == cap)
    #expect(body.scale(styleRatio: 1.1, placeCap: cap) == 1.1)
  }

  @Test("shrinks with the smaller text sizes")
  func shrinks() {
    let smaller: CGFloat = 14.0 / 17.0
    #expect(Tokens.Typography.body.scale(styleRatio: smaller) == smaller)
  }
}
