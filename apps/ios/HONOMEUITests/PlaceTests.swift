import XCTest

/// The place a window was in comes back after the system ends the app in the background
/// (docs/stages/0/tech.md "状態"): the chosen tab is kept in the scene's storage.
@MainActor
final class PlaceTests: XCTestCase {
  func testChosenTabComesBack() {
    let app = XCUIApplication()
    app.launch()
    let taste = String(localized: .tabsTaste)
    XCTAssertTrue(app.tabButton(taste).waitForExistence(timeout: 10))
    app.tabButton(taste).tap()
    XCUIDevice.shared.press(.home)
    // The system writes the scene's storage when the app goes to the background.
    RunLoop.current.run(until: .now.addingTimeInterval(3))
    app.terminate()
    app.launch()
    XCTAssertTrue(app.tabButton(taste).waitForExistence(timeout: 10))
    XCTAssertTrue(app.tabButton(taste).isSelected, "the chosen tab did not come back")
  }
}
