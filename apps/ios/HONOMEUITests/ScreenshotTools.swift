import XCTest

/// What the screenshot tool (.claude/skills/stage-flow/scripts/shoot-ios.mjs) cannot do with
/// `simctl`: fold the iPhone Duo, and bring the home screen's page with the app's icons into
/// view. The tool runs one of these tests alone with an environment value set
/// (`TEST_RUNNER_HONOME_…` on the command line), and what it leaves stays after it ends. Run any
/// other way, they are skipped.
@MainActor
final class ScreenshotTools: XCTestCase {
  /// The forms of the iPhone Duo, as the hinge's angle (in radians: 0 is closed, pi is flat
  /// open) and the way it is held.
  private static let postures: [String: (angle: CGFloat, orientation: UIDeviceOrientation)] = [
    // Closed: the outer screen, upright.
    "closed": (0, .portrait),
    // Open and held as the outer screen is held: the inner screen is a book, wider than tall.
    "book": (.pi, .portrait),
    // Open and turned on its side: the inner screen stands upright.
    "open": (.pi, .landscapeLeft),
  ]

  /// Puts the iPhone Duo into the form named by `HONOME_POSTURE` (closed, book, open).
  func testSetPosture() throws {
    let name = ProcessInfo.processInfo.environment["HONOME_POSTURE"]
    try XCTSkipIf(name == nil, "run by the screenshot tool with HONOME_POSTURE")
    let hinge = try XCTUnwrap(XCUIDevice.shared.hinge, "not an iPhone Duo")
    let posture = try XCTUnwrap(Self.postures[name ?? ""], "no posture named \(name ?? "")")
    hinge.angle = posture.angle
    XCUIDevice.shared.orientation = posture.orientation
    // Gives the system time to move the screens before the test ends.
    RunLoop.current.run(until: .now.addingTimeInterval(2))
    XCTAssertEqual(hinge.angle, posture.angle, accuracy: 0.01)
    XCTAssertEqual(XCUIDevice.shared.orientation, posture.orientation)
  }

  /// Goes to the home screen and pages to the icon named by `HONOME_HOME_ICON` (the name under
  /// the icon): from the first page, to the right until the icon is on the screen.
  func testShowHomeIcon() throws {
    let name = ProcessInfo.processInfo.environment["HONOME_HOME_ICON"]
    try XCTSkipIf(name == nil, "run by the screenshot tool with HONOME_HOME_ICON")
    let springboard = XCUIApplication(bundleIdentifier: "com.apple.springboard")
    // The first press leaves any app; the second goes to the first page.
    XCUIDevice.shared.press(.home)
    RunLoop.current.run(until: .now.addingTimeInterval(1))
    XCUIDevice.shared.press(.home)
    RunLoop.current.run(until: .now.addingTimeInterval(1))
    let icon = springboard.icons[name ?? ""]
    XCTAssertTrue(icon.waitForExistence(timeout: 10), "no icon named \(name ?? "")")
    for _ in 0..<10 where !icon.isHittable {
      springboard.swipeLeft()
      RunLoop.current.run(until: .now.addingTimeInterval(1))
    }
    XCTAssertTrue(icon.isHittable, "the icon \(name ?? "") is on no page")
  }
}
