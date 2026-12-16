import Foundation
import HONOMEDiagnostics

/// Where the app keeps its files on the phone, under Application Support/HONOME. They can be
/// taken to the Mac with `xcrun devicectl device copy from --domain-type appDataContainer`.
nonisolated enum AppFiles {
  /// The folder of the app's files.
  static let folder = URL.applicationSupportDirectory.appending(
    path: "HONOME", directoryHint: .isDirectory)

  /// The builds opened on this phone (BuildHistory.json).
  static var buildHistory: BuildHistoryStore {
    BuildHistoryStore(file: folder.appending(path: "BuildHistory.json"))
  }

  /// The reports MetricKit delivered (Diagnostics/): the newest alone are kept (DiagnosticStore).
  static var diagnostics: DiagnosticStore {
    DiagnosticStore(folder: folder.appending(path: "Diagnostics", directoryHint: .isDirectory))
  }
}
