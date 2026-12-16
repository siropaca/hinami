import XCTest

/// What VoiceOver reads on the shell (docs/stages/0/spec.md "読み上げのラベル", tech.md "テスト"):
/// the tabs by their names though they show symbols alone, the ＋ with its label and hint, the
/// logo as ほのめ, and the heading of 日々 that is read out only. The words are the app's own,
/// from its String Catalog (packages/copy), compiled into this bundle too.
@MainActor
final class ReadOutTests: XCTestCase {
  /// The tabs' names, in the order of the bar.
  private let tabNames = [
    String(localized: .tabsDays), String(localized: .tabsTaste),
    String(localized: .tabsFriends), String(localized: .tabsSearch),
  ]

  func testTabsAreReadByTheirNames() {
    let app = HONOMEApp.launch()
    XCTAssertTrue(app.tabButton(tabNames[0]).waitForExistence(timeout: 10))
    for name in tabNames {
      let tab = app.tabButton(name)
      XCTAssertTrue(tab.exists, "no tab is read as \(name)")
      tab.tap()
      XCTAssertTrue(tab.isSelected, "\(name) is not chosen after a tap")
    }
  }

  func testAddButtonIsReadAndDoesNothing() {
    let app = HONOMEApp.launch()
    let add = app.buttons[String(localized: .stripAdd)]
    XCTAssertTrue(add.waitForExistence(timeout: 10))
    add.tap()
    XCTAssertTrue(add.isHittable, "something covered the ＋ after a tap")
    XCTAssertFalse(app.sheets.firstMatch.exists)
  }

  func testLogoIsReadAsItsReading() {
    let app = HONOMEApp.launch()
    XCTAssertTrue(app.images[String(localized: .logo)].waitForExistence(timeout: 10))
  }

  func testEachFirstPageHasItsHeading() {
    let app = HONOMEApp.launch()
    XCTAssertTrue(app.tabButton(tabNames[0]).waitForExistence(timeout: 10))
    let titles = [
      String(localized: .titlesDays), String(localized: .titlesTaste),
      String(localized: .titlesFriends), String(localized: .titlesSearch),
    ]
    for (name, title) in zip(tabNames, titles) {
      app.tabButton(name).tap()
      let heading = app.scrollViews.descendants(matching: .any)[title]
      XCTAssertTrue(heading.waitForExistence(timeout: 5), "no heading \(title) on \(name)")
    }
  }

  /// Walks VoiceOver through the first page of 日々 and checks what it speaks: the logo, the
  /// heading, the ＋ and the tabs, and not the strip's words, which the ＋'s hint says again (the
  /// tests' own queries still find the hidden words, so only VoiceOver can tell). The speech is
  /// attached to the result, to read in the test report.
  func testVoiceOverSpeech() throws {
    let app = HONOMEApp.launch()
    XCTAssertTrue(app.tabButton(tabNames[0]).waitForExistence(timeout: 10))
    let voiceOver = XCUIDevice.shared.voiceOverService
    try voiceOver.enable()
    addTeardownBlock { @MainActor in
      try? XCUIDevice.shared.voiceOverService.disable()
    }
    // VoiceOver starts on the first element; then it moves through the rest.
    var spoken = [try voiceOver.currentSpeech().utterance]
    for _ in 0..<16 {
      let output = try voiceOver.moveForward()
      if spoken.last == output.utterance { break }
      spoken.append(output.utterance)
    }
    let attachment = XCTAttachment(string: spoken.joined(separator: "\n"))
    attachment.name = "VoiceOver"
    attachment.lifetime = .keepAlways
    add(attachment)
    let all = spoken.joined(separator: "\n")
    for expected in [String(localized: .logo), String(localized: .titlesDays)] + tabNames {
      XCTAssertTrue(all.contains(expected), "VoiceOver did not speak \(expected):\n\(all)")
    }
    XCTAssertTrue(all.contains(String(localized: .stripAdd)), "the ＋ was not spoken:\n\(all)")
    XCTAssertFalse(all.contains(String(localized: .stripEmpty)), "the strip's words were spoken")
  }
}

extension XCUIApplication {
  /// A tab's button, wherever the OS puts the tabs: in the tab bar on a phone, in the band at the
  /// side of the iPhone Duo's screen (which is not a tab bar to the tests).
  /// - Parameter name: The tab's name.
  /// - Returns: The button.
  func tabButton(_ name: String) -> XCUIElement {
    buttons[name].firstMatch
  }
}

/// Launching the app for a test.
enum HONOMEApp {
  /// Launches the app on the first page of 日々. The development build opens where `-route`
  /// says, without the place the last run left; the app of every day reads past it, and the
  /// tests choose their tab by tapping it.
  /// - Parameter arguments: More launch arguments.
  /// - Returns: The app.
  @MainActor
  static func launch(_ arguments: [String] = []) -> XCUIApplication {
    let app = XCUIApplication()
    app.launchArguments = ["-route", "/"] + arguments
    app.launch()
    return app
  }
}
