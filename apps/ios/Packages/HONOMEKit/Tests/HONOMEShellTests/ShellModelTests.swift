import Foundation
import Testing

@testable import HONOMEShell

@Suite("Shell model")
@MainActor
struct ShellModelTests {
  @Test("a new window opens on 日々")
  func startsOnDays() {
    #expect(ShellModel().selectedTab == .days)
  }

  @Test("the chosen tab and the pages come back from the scene's storage")
  func roundTrip() throws {
    let model = ShellModel()
    model.selectedTab = .search
    model.path(of: .taste).wrappedValue.append("a page")
    let data = try #require(model.encoded())
    let restored = ShellModel()
    restored.restore(from: data)
    #expect(restored.selectedTab == .search)
    #expect(restored.path(of: .taste).wrappedValue.count == 1)
    #expect(restored.path(of: .days).wrappedValue.isEmpty)
  }

  @Test("data it cannot read leaves the window on 日々")
  func unreadable() {
    let model = ShellModel()
    model.restore(from: Data("not json".utf8))
    #expect(model.selectedTab == .days)
  }
}
