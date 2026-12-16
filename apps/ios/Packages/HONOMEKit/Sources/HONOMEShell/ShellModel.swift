import Foundation
import Observation
import SwiftUI

/// Where a window (a scene) is: the tab chosen and the pages opened in each tab. It is held
/// outside the NavigationStack and the NavigationSplitView, so that the iPhone Duo, opened or
/// closed, lays out the same place again (docs/design/layouts.md "開いても閉じても、いまの場所は
/// そのまま"), and written to the scene's storage so that it comes back after the system ends the
/// app in the background (docs/stages/0/tech.md "状態"). A window opened anew starts on 日々.
@MainActor
@Observable
public final class ShellModel {
  /// The tab chosen.
  public var selectedTab: TabKey
  /// The pages opened in each tab, from its first page. Empty in 段 0, whose tabs have one page.
  public var paths: [TabKey: NavigationPath]

  /// Makes the model of a window.
  /// - Parameters:
  ///   - selectedTab: The tab chosen.
  ///   - paths: The pages opened in each tab.
  public init(selectedTab: TabKey = .days, paths: [TabKey: NavigationPath] = [:]) {
    self.selectedTab = selectedTab
    self.paths = paths
  }

  /// The pages opened in a tab, to hand to its NavigationStack.
  /// - Parameter tab: The tab.
  /// - Returns: A binding to the tab's path.
  public func path(of tab: TabKey) -> Binding<NavigationPath> {
    Binding(
      get: { self.paths[tab] ?? NavigationPath() },
      set: { self.paths[tab] = $0 }
    )
  }

  /// What is written to the scene's storage.
  private struct Snapshot: Codable {
    var selectedTab: TabKey
    var paths: [TabKey: NavigationPath.CodableRepresentation]
  }

  /// The state as written to the scene's storage. A tab whose pages cannot be written (a page
  /// that is not Codable) is written without its pages, alone: the tab chosen and the other tabs'
  /// pages still come back.
  /// - Returns: The data.
  public func encoded() -> Data {
    let encoder = JSONEncoder()
    var codable: [TabKey: NavigationPath.CodableRepresentation] = [:]
    for (tab, path) in paths where !path.isEmpty {
      guard let representation = path.codable, (try? encoder.encode(representation)) != nil
      else { continue }
      codable[tab] = representation
    }
    if let data = try? encoder.encode(Snapshot(selectedTab: selectedTab, paths: codable)) {
      return data
    }
    // Each path was written alone above, so this is not reached; the tab is still kept.
    return (try? encoder.encode(Snapshot(selectedTab: selectedTab, paths: [:]))) ?? Data()
  }

  /// Takes back the state written by `encoded()`. Data it cannot read (written by another build)
  /// is passed over, and the window starts on 日々.
  /// - Parameter data: The data from the scene's storage.
  public func restore(from data: Data) {
    guard let snapshot = try? JSONDecoder().decode(Snapshot.self, from: data) else { return }
    selectedTab = snapshot.selectedTab
    paths = snapshot.paths.mapValues { NavigationPath($0) }
  }
}
