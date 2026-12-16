import Foundation
import HONOMEDiagnostics
import os

/// Records each opening of the app in the build history (docs/stages/0/tech.md "上書きの確かめ").
enum BuildRecorder {
  /// The build that is running, from its Info.plist.
  static var current: BuildInfo {
    BuildInfo(info: Bundle.main.infoDictionary ?? [:])
  }

  /// Adds the running build to the history, if it is not the last one opened. A history that
  /// cannot be read is moved aside and a new one started (BuildHistoryStore).
  static func recordOpening() {
    do {
      let recording = try AppFiles.buildHistory.recordOpening(current, at: .now)
      if let setAside = recording.setAside {
        Logger.diagnostics.error(
          "the build history could not be read; moved to \(setAside.lastPathComponent)")
      }
    } catch {
      Logger.diagnostics.error("could not write the build history: \(error)")
    }
  }
}
