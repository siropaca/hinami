import XCTest

/// How the shell takes the phone's turns and the iPhone Duo's folds (ADR-0005,
/// docs/stages/0/spec.md "OS とのやり取り"): the iPhone stays upright, the Duo's inner screen turns
/// like a book, and the chosen tab stays when the Duo is opened or closed.
@MainActor
final class DeviceTests: XCTestCase {
  func testPhoneStaysUpright() throws {
    try XCTSkipIf(XCUIDevice.shared.hinge != nil, "a phone without a hinge")
    let app = HONOMEApp.launch()
    XCTAssertTrue(app.tabButton(String(localized: .tabsDays)).waitForExistence(timeout: 10))
    addTeardownBlock { @MainActor in
      XCUIDevice.shared.orientation = .portrait
    }
    XCUIDevice.shared.orientation = .landscapeLeft
    let window = app.windows.firstMatch
    XCTAssertTrue(
      waitFor { window.frame.height > window.frame.width },
      "the window turned: \(window.frame)")
    attachScreenshot("held on its side")
  }

  /// Opens and closes the iPhone Duo with 好み chosen. Held as the outer screen is held, the
  /// opened inner screen is a book (wider than tall); turned on its side, it stands upright.
  func testDuoKeepsTheTabAndTurnsLikeABook() throws {
    try XCTSkipUnless(XCUIDevice.shared.hinge != nil, "an iPhone Duo")
    let hinge = try XCTUnwrap(XCUIDevice.shared.hinge)
    addTeardownBlock { @MainActor in
      XCUIDevice.shared.orientation = .portrait
      XCUIDevice.shared.hinge?.angle = 180
    }
    hinge.angle = 180
    XCUIDevice.shared.orientation = .portrait
    let app = HONOMEApp.launch()
    let window = app.windows.firstMatch
    let taste = String(localized: .tabsTaste)
    XCTAssertTrue(app.tabButton(taste).waitForExistence(timeout: 10))
    app.tabButton(taste).tap()
    XCTAssertTrue(
      waitFor { window.frame.width > window.frame.height }, "not a book: \(window.frame)")
    attachScreenshot("book")

    hinge.angle = 0
    XCTAssertTrue(waitFor { app.tabButton(taste).isSelected }, "closed")
    attachScreenshot("closed")
    hinge.angle = 180
    XCTAssertTrue(waitFor { app.tabButton(taste).isSelected }, "opened")
    XCTAssertTrue(
      waitFor { window.frame.width > window.frame.height }, "not a book: \(window.frame)")

    XCUIDevice.shared.orientation = .landscapeLeft
    XCTAssertTrue(
      waitFor { window.frame.height > window.frame.width }, "did not stand: \(window.frame)")
    XCTAssertTrue(app.tabButton(taste).isSelected, "turned")
    attachScreenshot("open upright")
  }

  /// Keeps a screenshot of the screen in the test's result, to look at the shell on each form.
  /// - Parameter name: The name of the screenshot.
  private func attachScreenshot(_ name: String) {
    RunLoop.current.run(until: .now.addingTimeInterval(1))
    let attachment = XCTAttachment(screenshot: XCUIScreen.main.screenshot())
    attachment.name = name
    attachment.lifetime = .keepAlways
    add(attachment)
  }

  /// Waits for a condition the UI comes to.
  /// - Parameters:
  ///   - timeout: How long to wait, in seconds.
  ///   - condition: The condition.
  /// - Returns: Whether it came true in time.
  private func waitFor(timeout: TimeInterval = 5, _ condition: @escaping () -> Bool) -> Bool {
    let deadline = Date.now.addingTimeInterval(timeout)
    while Date.now < deadline {
      if condition() { return true }
      RunLoop.current.run(until: .now.addingTimeInterval(0.2))
    }
    return condition()
  }
}
