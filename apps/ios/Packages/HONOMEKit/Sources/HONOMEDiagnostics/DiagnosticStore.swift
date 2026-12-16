import Foundation

/// Where the reports MetricKit delivers (crashes, hangs) are kept on the phone, one JSON file each
/// (docs/stages/0/tech.md "落ちたときの報告"). A report is written as soon as it comes, so that it
/// is not lost when the build ends again before a screen is up. 段 0 has no server to send them to;
/// they are read on the development screen or taken to the Mac.
///
/// The folder keeps the newest reports alone (`limit`), so that a build that keeps hanging does
/// not fill the phone, and it is left out of the phone's backup: the reports are about this phone's
/// builds, and are of no use on another phone the backup is put back on.
public struct DiagnosticStore: Sendable {
  /// One report on the phone.
  public struct Report: Equatable, Sendable, Identifiable {
    /// The file.
    public let file: URL
    /// When what it reports happened (the start of the report's time range).
    public let occurred: Date
    /// What it reports (crash, hang, ...).
    public let kind: String

    public var id: URL { file }
  }

  /// The folder of the reports.
  public let folder: URL
  /// How many reports the folder keeps.
  public let limit: Int

  /// The number of reports kept unless a store says otherwise: enough for the reports of weeks of
  /// a build in use, at about a few hundred KB each.
  public static let defaultLimit = 50

  /// Makes a store.
  /// - Parameters:
  ///   - folder: The folder of the reports.
  ///   - limit: How many reports the folder keeps; the oldest go first.
  public init(folder: URL, limit: Int = defaultLimit) {
    precondition(limit > 0, "a store keeps at least one report")
    self.folder = folder
    self.limit = limit
  }

  /// Writes a report, then deletes the oldest reports beyond the limit.
  /// - Parameters:
  ///   - data: The report as JSON.
  ///   - kind: What it reports, a word without spaces or hyphens (crash, hang).
  ///   - date: When what it reports happened.
  /// - Returns: The report.
  /// - Throws: When the file cannot be written, or the folder cannot be made or kept in order.
  @discardableResult
  public func save(_ data: Data, kind: String, occurredAt date: Date) throws -> Report {
    precondition(!kind.contains("-") && !kind.contains(" "), "a kind is one word: \(kind)")
    try makeFolder()
    let file = folder.appending(path: "\(Self.stamp(date))-\(kind)-\(UUID().uuidString).json")
    try data.write(to: file, options: .atomic)
    for old in try reports().dropFirst(limit) {
      try FileManager.default.removeItem(at: old.file)
    }
    return Report(file: file, occurred: date, kind: kind)
  }

  /// The reports on the phone, newest first.
  /// - Returns: The reports; none when the folder is not there yet.
  /// - Throws: When the folder is there but cannot be read.
  public func reports() throws -> [Report] {
    let names: [String]
    do {
      names = try FileManager.default.contentsOfDirectory(atPath: folder.path)
    } catch CocoaError.fileReadNoSuchFile {
      return []
    }
    return names.compactMap { name in
      let parts = name.split(separator: "-", maxSplits: 2)
      guard name.hasSuffix(".json"), parts.count == 3,
        let occurred = Self.date(of: String(parts[0]))
      else { return nil }
      return Report(file: folder.appending(path: name), occurred: occurred, kind: String(parts[1]))
    }
    .sorted { ($0.occurred, $0.file.lastPathComponent) > ($1.occurred, $1.file.lastPathComponent) }
  }

  /// Makes the folder if it is not there, and leaves it out of the phone's backup.
  private func makeFolder() throws {
    try FileManager.default.createDirectory(at: folder, withIntermediateDirectories: true)
    var values = URLResourceValues()
    values.isExcludedFromBackup = true
    var folder = folder
    try folder.setResourceValues(values)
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
