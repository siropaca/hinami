import XCTest

/// What VoiceOver reads on the shell (docs/stages/0/spec.md "読み上げのラベル", tech.md "テスト"):
/// the tabs by their names though they show symbols alone, the ＋ with its label and hint, the
/// logo as ほのめ, and the heading of 日々 that is read out only. The words are the app's own,
/// from its String Catalog (packages/copy), compiled into this bundle too.
@MainActor
final class ReadOutTests: XCTestCase {
  private let tabNames = HONOMEApp.tabNames

  func testTabsAreReadByTheirNames() {
    let app = HONOMEApp.launch()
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

  /// Walks VoiceOver through the first page of 日々, from its first element to its last, and
  /// checks what it speaks: the logo, the heading, the ＋ and the tabs, and not the strip's words,
  /// which the ＋'s hint says again (the tests' own queries still find the hidden words, so only
  /// VoiceOver can tell). The heading 日々 is checked on its own line, read with the heading's
  /// trait: the tab of the same name would speak 日々 without it. The speech is attached to the
  /// result, to read in the test report.
  func testVoiceOverSpeech() throws {
    let app = HONOMEApp.launch()
    let voiceOver = XCUIDevice.shared.voiceOverService
    try voiceOver.enable()
    addTeardownBlock { @MainActor in
      try? XCUIDevice.shared.voiceOverService.disable()
    }
    XCTAssertTrue(app.wait(for: .runningForeground, timeout: 5))
    let spoken = try Self.speakAll(voiceOver)
    let attachment = XCTAttachment(string: spoken.joined(separator: "\n"))
    attachment.name = "VoiceOver"
    attachment.lifetime = .keepAlways
    add(attachment)
    let all = spoken.joined(separator: "\n")
    for expected in [String(localized: .logo), String(localized: .stripAdd)] + tabNames {
      XCTAssertTrue(all.contains(expected), "VoiceOver did not speak \(expected):\n\(all)")
    }
    let heading = String(localized: .titlesDays)
    XCTAssertTrue(
      spoken.contains { Self.isHeading($0, named: heading) },
      "VoiceOver did not speak \(heading) as a heading:\n\(all)")
    XCTAssertFalse(all.contains(String(localized: .stripEmpty)), "the strip's words were spoken")
  }

  /// What VoiceOver says for a heading after its name, in the languages the simulators are set
  /// to (the maker's in Japanese, CI's in English).
  private static let headingTraits: Set<String> = ["見出し", "Heading"]

  /// Whether a line VoiceOver spoke is a heading of a name: the name, then the heading's trait,
  /// and nothing else (a tab of the same name adds "タブ" and its place in the bar).
  /// - Parameters:
  ///   - utterance: The line.
  ///   - name: The heading's name.
  /// - Returns: Whether it reads as the heading.
  private static func isHeading(_ utterance: String, named name: String) -> Bool {
    let words = utterance.split { $0 == " " || $0 == "," || $0 == "、" }.map(String.init)
    return words.count == 2 && words[0] == name && headingTraits.contains(words[1])
  }

  /// Everything VoiceOver speaks on the screen, from the first element to the last. VoiceOver
  /// starts wherever it lands (and first says that it is on), so it is moved back to the first
  /// element before it walks forward.
  /// - Parameter voiceOver: VoiceOver, turned on.
  /// - Returns: The lines it spoke, one for each element.
  /// - Throws: When VoiceOver cannot be moved.
  private static func speakAll(_ voiceOver: XCUIVoiceOverService) throws -> [String] {
    let most = 24
    var last = try voiceOver.currentSpeech().utterance
    for _ in 0..<most {
      let output = try voiceOver.moveBackward()
      if output.utterance == last { break }
      last = output.utterance
    }
    var spoken = [last]
    for _ in 0..<most {
      let output = try voiceOver.moveForward()
      if output.utterance == spoken.last { break }
      spoken.append(output.utterance)
    }
    return spoken
  }
}
