import Foundation
import HONOMEShell
import os

/// Records each opening of the app in the build history (docs/stages/0/tech.md "上書きの確かめ").
enum BuildRecorder {
  /// The build that is running, from its Info.plist.
  static var current: BuildInfo {
    BuildInfo(info: Bundle.main.infoDictionary ?? [:])
  }

  /// Adds the running build to the history, if it is not the last one opened.
  static func recordOpening() {
    do {
      try AppFiles.buildHistory.recordOpening(current, at: .now)
    } catch {
      Logger.diagnostics.error("could not write the build history: \(error)")
    }
  }
}
