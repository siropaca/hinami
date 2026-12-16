import XCTest

/// What the screenshot tool (apps/ios/Scripts/shoot-ios.ts) cannot do with `simctl`: fold the
/// iPhone Duo, bring the home screen's page with the app's icons into view, and go back to the
/// first page afterwards. The tool runs one of these tests alone with an environment value set
/// (`TEST_RUNNER_HONOME_…` on the command line), and what it leaves stays after it ends. Run any
/// other way, they are skipped.
@MainActor
final class ScreenshotTools: XCTestCase {
  /// A form of the iPhone Duo: the hinge's angle, the way it is held, and the shape the screen in
  /// front takes in it.
  private struct Posture {
    let angle: CGFloat
    let orientation: UIDeviceOrientation
    /// Whether the screen in front is the closed Duo's outer one, and how it stands.
    let outer: Bool
    let wide: Bool
  }

  /// The forms of the iPhone Duo, by the names the screenshot tool gives them.
  private static let postures: [String: Posture] = [
    // Closed: the outer screen, upright.
    "closed": Posture(angle: Hinge.closed, orientation: .portrait, outer: true, wide: false),
    // Open and held as the outer screen is held: the inner screen is a book, wider than tall.
    "book": Posture(angle: Hinge.open, orientation: .portrait, outer: false, wide: true),
    // Open and turned on its side: the inner screen stands upright.
    "open": Posture(angle: Hinge.open, orientation: .landscapeLeft, outer: false, wide: false),
  ]

  /// A width between the outer screen's (466pt) and the inner screen's held upright (669pt)
  /// (docs/stages/0/tech.md "タブバーと帯の寸法"), to tell which screen is in front.
  private static let innerScreenMinWidth: CGFloat = 560

  /// Puts the iPhone Duo into the form named by `HONOME_POSTURE` (closed, book, open), and checks
  /// that the screen in front took the form's shape. Needs Xcode 27.3 or later (Hinge).
  func testSetPosture() throws {
    let name = ProcessInfo.processInfo.environment["HONOME_POSTURE"]
    try XCTSkipIf(name == nil, "run by the screenshot tool with HONOME_POSTURE")
    let posture = try XCTUnwrap(Self.postures[name ?? ""], "no posture named \(name ?? "")")
    // Stood upright before the hinge moves: closed while on its side, the Duo kept its inner
    // screen in front.
    XCUIDevice.shared.orientation = .portrait
    try Hinge.setAngle(posture.angle)
    XCUIDevice.shared.orientation = posture.orientation
    // Waits for the system to move the screens: the test ends with the form in place.
    var size = CGSize.zero
    let took = waitFor(timeout: 10) {
      size = XCUIScreen.main.screenshot().image.size
      return (size.width > size.height) == posture.wide
        && (size.width < Self.innerScreenMinWidth) == posture.outer
    }
    XCTAssertTrue(took, "the screen did not take the shape of \(name ?? ""): \(size)")
  }

  /// Goes to the home screen and pages to the icon named by `HONOME_HOME_ICON` (the name under
  /// the icon): from the first page, to the right until the icon is on the screen.
  func testShowHomeIcon() throws {
    let name = ProcessInfo.processInfo.environment["HONOME_HOME_ICON"]
    try XCTSkipIf(name == nil, "run by the screenshot tool with HONOME_HOME_ICON")
    let springboard = XCUIApplication(bundleIdentifier: "com.apple.springboard")
    goToFirstHomePage()
    let icon = springboard.icons[name ?? ""]
    XCTAssertTrue(icon.waitForExistence(timeout: 10), "no icon named \(name ?? "")")
    for _ in 0..<10 where !icon.isHittable {
      springboard.swipeLeft()
      RunLoop.current.run(until: .now.addingTimeInterval(1))
    }
    XCTAssertTrue(icon.isHittable, "the icon \(name ?? "") is on no page")
  }

  /// Goes back to the first page of the home screen, as the tool found it, when
  /// `HONOME_FIRST_HOME_PAGE` is set.
  func testShowFirstHomePage() throws {
    let asked = ProcessInfo.processInfo.environment["HONOME_FIRST_HOME_PAGE"]
    try XCTSkipIf(asked == nil, "run by the screenshot tool with HONOME_FIRST_HOME_PAGE")
    goToFirstHomePage()
  }

  /// Goes to the first page of the home screen: the first press of the home button leaves any
  /// app, the second goes to the first page.
  private func goToFirstHomePage() {
    for _ in 0..<2 {
      XCUIDevice.shared.press(.home)
      RunLoop.current.run(until: .now.addingTimeInterval(1))
    }
  }
}
