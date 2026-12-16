import Testing

@testable import HONOMEShell

@Suite("Window orientations")
struct WindowOrientationsTests {
  @Test(
    "a window compact in either direction stays upright",
    arguments: [
      // An iPhone held upright, and the Duo's outer screen.
      (true, false),
      // An iPhone held on its side; a Pro Max is regular in width then.
      (true, true), (false, true),
    ])
  func upright(compactWidth: Bool, compactHeight: Bool) {
    #expect(
      WindowOrientations(compactWidth: compactWidth, compactHeight: compactHeight) == .upright)
  }

  @Test("the Duo's inner screen, regular both ways, turns like a book")
  func innerScreen() {
    #expect(WindowOrientations(compactWidth: false, compactHeight: false) == .uprightAndSides)
  }

  @Test("before the scene is known, the Info.plist's orientations stand")
  func unknown() {
    #expect(WindowOrientations(compactWidth: nil, compactHeight: nil) == .uprightAndSides)
    #expect(WindowOrientations(compactWidth: true, compactHeight: nil) == .uprightAndSides)
  }
}
