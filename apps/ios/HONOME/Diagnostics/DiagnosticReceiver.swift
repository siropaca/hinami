import Foundation
import HONOMEShell
import MetricKit
import os

/// Takes the reports MetricKit delivers (crashes, hangs) and writes each to the phone as soon as
/// it comes (docs/stages/0/tech.md "落ちたときの報告"). No outside SDK is used. A report carries the
/// build number (`applicationBuildVersion`) that ties it to the build's dSYM.
final class DiagnosticReceiver {
  private let manager: MetricManager
  private let listening: Task<Void, Never>

  /// Starts taking the reports.
  /// - Parameter store: Where to write them.
  init(store: DiagnosticStore) {
    let manager = MetricManager()
    self.manager = manager
    listening = Task.detached(priority: .utility) {
      for await report in manager.diagnosticReports {
        Self.write(report, to: store)
      }
    }
  }

  deinit {
    listening.cancel()
  }

  /// Writes a report as JSON.
  /// - Parameters:
  ///   - report: The report.
  ///   - store: Where to write it.
  nonisolated private static func write(_ report: DiagnosticReport, to store: DiagnosticStore) {
    let encoder = JSONEncoder()
    encoder.outputFormatting = [.prettyPrinted, .sortedKeys]
    encoder.dateEncodingStrategy = .iso8601
    do {
      try store.save(encoder.encode(report), kind: kind(of: report.result), at: .now)
    } catch {
      Logger.diagnostics.error("could not write a report: \(error)")
    }
  }

  /// What a report reports, as a word for its file's name.
  /// - Parameter result: The report's result.
  /// - Returns: The word.
  nonisolated private static func kind(of result: DiagnosticResult) -> String {
    switch result {
    case .crash: "crash"
    case .hang: "hang"
    case .cpuException: "cpuException"
    case .diskWriteException: "diskWriteException"
    case .appLaunch: "appLaunch"
    case .memoryException: "memoryException"
    @unknown default: "other"
    }
  }
}

extension Logger {
  /// The log of the reports and the build history.
  nonisolated static let diagnostics = Logger(
    subsystem: Bundle.main.bundleIdentifier ?? "HONOME", category: "diagnostics")
}
