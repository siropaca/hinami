import CoreGraphics
import Testing

@testable import HONOMEDesign

@Suite("Space scaling")
struct SpaceScalingTests {
  @Test("stays at the default size and below")
  func staysAtDefault() {
    #expect(Tokens.Space.growth(bodyRatio: 1) == 1)
    #expect(Tokens.Space.growth(bodyRatio: 14.0 / 17.0) == 1)
  }

  @Test("grows half as much as body text, rounded as the spec mock rounds")
  func growsByHalf() {
    // The text size xxxL: body 23 of 17. The spec mock's useSpace gives round(16 * 1.176) = 19.
    #expect(Tokens.Space.scaled(Tokens.Space.space4, bodyRatio: 23.0 / 17.0) == 19)
    // AX3: body 40 of 17, round(16 * 1.676) = 27.
    #expect(Tokens.Space.scaled(Tokens.Space.space4, bodyRatio: 40.0 / 17.0) == 27)
  }

  @Test("stops growing at three times body's default")
  func stops() {
    #expect(Tokens.Space.growth(bodyRatio: 3) == 2)
    #expect(Tokens.Space.growth(bodyRatio: 53.0 / 17.0) == 2)
  }
}
