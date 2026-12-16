import XCTest

/// How the shell takes the phone's turns and the iPhone Duo's folds (ADR-0005,
/// docs/stages/0/spec.md "OS とのやり取り"): the iPhone stays upright, the Duo's inner screen turns
/// like a book, and the chosen tab stays when the Duo is opened or closed. Folding the Duo needs
/// Xcode 27.3 or later (Hinge).
@MainActor
final class DeviceTests: XCTestCase {
  func testPhoneStaysUpright() throws {
    try XCTSkipIf(TestDevice.isDuo, "a phone, not an iPhone Duo")
    addTeardownBlock { @MainActor in
      XCUIDevice.shared.orientation = .portrait
    }
    XCUIDevice.shared.orientation = .portrait
    let app = HONOMEApp.launch()
    XCUIDevice.shared.orientation = .landscapeLeft
    let window = app.windows.firstMatch
    XCTAssertTrue(
      waitFor { window.frame.height > window.frame.width },
      "the window turned: \(window.frame)")
    attachScreenshot("held on its side")
  }

  /// A phone held on its side when the app opens still opens upright: the app's orientations are
  /// read before the window first lays out, not only when they change.
  func testPhoneOpensUprightWhenHeldOnItsSide() throws {
    try XCTSkipIf(TestDevice.isDuo, "a phone, not an iPhone Duo")
    addTeardownBlock { @MainActor in
      XCUIDevice.shared.orientation = .portrait
    }
    XCUIDevice.shared.orientation = .landscapeLeft
    RunLoop.current.run(until: .now.addingTimeInterval(1))
    let app = HONOMEApp.launch()
    let window = app.windows.firstMatch
    XCTAssertTrue(
      waitFor { window.frame.height > window.frame.width },
      "the window opened on its side: \(window.frame)")
    attachScreenshot("opened on its side")
  }

  /// Opens and closes the iPhone Duo with ライブラリ chosen. Held as the outer screen is held, the
  /// opened inner screen is a book (wider than tall); turned on its side, it stands upright.
  func testDuoKeepsTheTabAndTurnsLikeABook() throws {
    try XCTSkipUnless(TestDevice.isDuo, "an iPhone Duo")
    addTeardownBlock { @MainActor in
      XCUIDevice.shared.orientation = .portrait
      try? Hinge.setAngle(Hinge.open)
    }
    try Hinge.setAngle(Hinge.open)
    XCUIDevice.shared.orientation = .portrait
    let app = HONOMEApp.launch()
    let window = app.windows.firstMatch
    let library = String(localized: .tabsLibrary)
    app.tabButton(library).tap()
    XCTAssertTrue(
      waitFor { window.frame.width > window.frame.height }, "not a book: \(window.frame)")
    attachScreenshot("book")

    try Hinge.setAngle(Hinge.closed)
    XCTAssertTrue(waitFor { app.tabButton(library).isSelected }, "closed")
    attachScreenshot("closed")
    try Hinge.setAngle(Hinge.open)
    XCTAssertTrue(waitFor { app.tabButton(library).isSelected }, "opened")
    XCTAssertTrue(
      waitFor { window.frame.width > window.frame.height }, "not a book: \(window.frame)")

    XCUIDevice.shared.orientation = .landscapeLeft
    XCTAssertTrue(
      waitFor { window.frame.height > window.frame.width }, "did not stand: \(window.frame)")
    XCTAssertTrue(app.tabButton(library).isSelected, "turned")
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
}
