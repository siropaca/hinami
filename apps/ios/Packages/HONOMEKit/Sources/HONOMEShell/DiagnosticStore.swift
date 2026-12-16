import Foundation

/// Where the reports MetricKit delivers (crashes, hangs) are kept on the phone, one JSON file each
/// (docs/stages/0/tech.md "落ちたときの報告"). A report is written as soon as it comes, so that it
/// is not lost when the build ends again before a screen is up. 段 0 has no server to send them to;
/// they are read on the development screen or taken to the Mac.
public struct DiagnosticStore: Sendable {
  /// One report on the phone.
  public struct Report: Equatable, Sendable, Identifiable {
    /// The file.
    public let file: URL
    /// When the report came.
    public let received: Date
    /// What it reports (crash, hang, ...).
    public let kind: String

    public var id: URL { file }
  }

  /// The folder of the reports.
  public let folder: URL

  /// Makes a store.
  /// - Parameter folder: The folder of the reports.
  public init(folder: URL) {
    self.folder = folder
  }

  /// Writes a report.
  /// - Parameters:
  ///   - data: The report as JSON.
  ///   - kind: What it reports, a word without spaces (crash, hang).
  ///   - date: When it came.
  /// - Returns: The report.
  /// - Throws: When the file cannot be written.
  @discardableResult
  public func save(_ data: Data, kind: String, at date: Date) throws -> Report {
    try FileManager.default.createDirectory(at: folder, withIntermediateDirectories: true)
    let stamp = Self.stamp(date)
    let file = folder.appending(path: "\(stamp)-\(kind)-\(UUID().uuidString).json")
    try data.write(to: file, options: .atomic)
    return Report(file: file, received: date, kind: kind)
  }

  /// The reports on the phone, newest first.
  /// - Returns: The reports; none when the folder is not there yet.
  public func reports() -> [Report] {
    let names = (try? FileManager.default.contentsOfDirectory(atPath: folder.path)) ?? []
    return names.compactMap { name in
      let parts = name.split(separator: "-", maxSplits: 2)
      guard name.hasSuffix(".json"), parts.count == 3,
        let received = Self.date(of: String(parts[0]))
      else { return nil }
      return Report(file: folder.appending(path: name), received: received, kind: String(parts[1]))
    }
    .sorted { $0.received > $1.received }
  }

  /// The time in a file's name: UTC to the millisecond, so that the names sort by time.
  private static func stamp(_ date: Date) -> String {
    String(Int64((date.timeIntervalSince1970 * 1000).rounded()))
  }

  /// Reads the time in a file's name.
  private static func date(of stamp: String) -> Date? {
    Int64(stamp).map { Date(timeIntervalSince1970: Double($0) / 1000) }
  }
}
