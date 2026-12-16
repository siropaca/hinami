import Foundation
import HONOMEDiagnostics
import MetricKit
import os

/// Takes the reports MetricKit delivers (crashes, hangs) and writes each to the phone where it is
/// received, before the next is taken (docs/stages/0/tech.md "落ちたときの報告"). No outside SDK
/// is used. A report carries the build number (`applicationBuildVersion`) that ties it to the
/// build's dSYM.
final class DiagnosticReceiver {
  private let manager: MetricManager
  private let listening: Task<Void, Never>

  /// Starts taking the reports.
  /// - Parameter store: Where to write them.
  init(store: DiagnosticStore) {
    let manager = MetricManager()
    self.manager = manager
    // A child of the launch, at its priority: a report delivered at launch is written then, not
    // left to a background task that may not run before the build ends again.
    listening = Task {
      await Self.receive(from: manager, into: store)
    }
  }

  deinit {
    listening.cancel()
  }

  /// Writes each report as it comes, off the main actor.
  /// - Parameters:
  ///   - manager: Where the reports come from.
  ///   - store: Where to write them.
  @concurrent
  nonisolated private static func receive(
    from manager: MetricManager, into store: DiagnosticStore
  ) async {
    for await report in manager.diagnosticReports {
      write(report, to: store)
    }
  }

  /// Writes a report as JSON, named by when what it reports happened.
  /// - Parameters:
  ///   - report: The report.
  ///   - store: Where to write it.
  nonisolated private static func write(_ report: DiagnosticReport, to store: DiagnosticStore) {
    let encoder = JSONEncoder()
    encoder.outputFormatting = [.prettyPrinted, .sortedKeys]
    encoder.dateEncodingStrategy = .iso8601
    do {
      try store.save(
        encoder.encode(report), kind: kind(of: report.result),
        occurredAt: report.timeRange.start)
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
