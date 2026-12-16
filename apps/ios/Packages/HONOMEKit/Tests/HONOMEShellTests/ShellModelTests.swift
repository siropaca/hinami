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
    model.path(of: .library).wrappedValue.append("a page")
    let restored = ShellModel()
    restored.restore(from: model.encoded())
    #expect(restored.selectedTab == .search)
    #expect(restored.path(of: .library).wrappedValue.count == 1)
    #expect(restored.path(of: .days).wrappedValue.isEmpty)
  }

  @Test("data it cannot read leaves the window on 日々")
  func unreadable() {
    let model = ShellModel()
    model.restore(from: Data("not json".utf8))
    #expect(model.selectedTab == .days)
  }

  /// A page that cannot be written to the scene's storage.
  private struct UnwritablePage: Hashable {
    let name: String
  }

  @Test("a tab whose pages cannot be written loses its pages alone")
  func unwritablePath() {
    let model = ShellModel()
    model.selectedTab = .search
    model.path(of: .library).wrappedValue.append(UnwritablePage(name: "a page"))
    model.path(of: .friends).wrappedValue.append("a page")
    let restored = ShellModel()
    restored.restore(from: model.encoded())
    #expect(restored.selectedTab == .search)
    #expect(restored.path(of: .library).wrappedValue.isEmpty)
    #expect(restored.path(of: .friends).wrappedValue.count == 1)
  }
}
