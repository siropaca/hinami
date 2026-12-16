import Foundation

/// A build of the app: its number (CFBundleVersion, the count of commits on main) and the commit
/// it was made from (HONOMECommit), set by the install tool (docs/stages/0/tech.md "版を作って入れる
/// 道具").
public struct BuildInfo: Codable, Equatable, Sendable {
  /// The build number.
  public var number: String
  /// The commit the build was made from.
  public var commit: String

  /// The Info.plist key of the commit.
  public static let commitKey = "HONOMECommit"

  /// Makes a build.
  /// - Parameters:
  ///   - number: The build number.
  ///   - commit: The commit.
  public init(number: String, commit: String) {
    self.number = number
    self.commit = commit
  }

  /// Reads the build from an Info.plist.
  /// - Parameter info: The Info.plist (Bundle.main.infoDictionary).
  /// - Returns: The build; a value that is missing is read as an empty text.
  public init(info: [String: Any]) {
    number = info["CFBundleVersion"] as? String ?? ""
    commit = info[Self.commitKey] as? String ?? ""
  }
}

/// The builds of the app that were opened on this phone, kept on the phone as JSON
/// (docs/stages/0/tech.md "上書きの確かめ"). After a new build is installed over the old one, the
/// old one's row is still there, which shows that the app was overwritten and its data kept.
public struct BuildHistory: Codable, Equatable, Sendable {
  /// A build and when it was first opened.
  public struct Entry: Codable, Equatable, Sendable {
    /// The build.
    public var build: BuildInfo
    /// When it was first opened.
    public var firstOpened: Date
  }

  /// When the app was first opened on this phone.
  public var firstOpened: Date
  /// The builds, in the order they were first opened.
  public var entries: [Entry]

  /// The history of an app opened for the first time.
  /// - Parameters:
  ///   - build: The build opened.
  ///   - date: When.
  /// - Returns: The history.
  public static func first(_ build: BuildInfo, at date: Date) -> BuildHistory {
    BuildHistory(firstOpened: date, entries: [Entry(build: build, firstOpened: date)])
  }

  /// The history after the app is opened: a row is added when the build differs from the last
  /// one opened.
  /// - Parameters:
  ///   - build: The build opened.
  ///   - date: When.
  /// - Returns: The history.
  public func opening(_ build: BuildInfo, at date: Date) -> BuildHistory {
    guard entries.last?.build != build else { return self }
    var history = self
    history.entries.append(Entry(build: build, firstOpened: date))
    return history
  }
}

/// Where the build history is kept: a JSON file in the app's Application Support.
public struct BuildHistoryStore: Sendable {
  /// What recording an opening did.
  public struct Recording: Equatable, Sendable {
    /// The history as written.
    public var history: BuildHistory
    /// Where a history that could not be read was moved to before a new one was started, if one
    /// was.
    public var setAside: URL?
  }

  /// The file.
  public let file: URL

  /// Makes a store.
  /// - Parameter file: The file.
  public init(file: URL) {
    self.file = file
  }

  /// Reads the history.
  /// - Returns: The history, or nil when the app has not written one yet.
  /// - Throws: When the file is there but cannot be read, or is not a history.
  public func read() throws -> BuildHistory? {
    guard FileManager.default.fileExists(atPath: file.path) else { return nil }
    return try Self.decoder.decode(BuildHistory.self, from: Data(contentsOf: file))
  }

  /// Records that the app was opened, and writes the history. A file that is there but is not a
  /// history (cut short, or written by another version) is moved aside under a name with the
  /// time, and a new history is started: otherwise every later opening would fail on it, and
  /// the history would stop for good. The file is kept, to be taken to the Mac and looked at.
  /// - Parameters:
  ///   - build: The build opened.
  ///   - date: When.
  /// - Returns: The history as written, and where an unreadable one was moved to.
  /// - Throws: When the file cannot be read (other than not being a history) or written.
  @discardableResult
  public func recordOpening(_ build: BuildInfo, at date: Date) throws -> Recording {
    var setAside: URL?
    let past: BuildHistory?
    do {
      past = try read()
    } catch is DecodingError {
      setAside = try moveAside(at: date)
      past = nil
    }
    let history = past?.opening(build, at: date) ?? .first(build, at: date)
    try FileManager.default.createDirectory(
      at: file.deletingLastPathComponent(), withIntermediateDirectories: true)
    try Self.encoder.encode(history).write(to: file, options: .atomic)
    return Recording(history: history, setAside: setAside)
  }

  /// Moves the file aside, beside itself, under its name with the time
  /// (`BuildHistory.unreadable-20261216T114800Z.json`).
  /// - Parameter date: The time in the name.
  /// - Returns: Where the file was moved to.
  /// - Throws: When it cannot be moved.
  private func moveAside(at date: Date) throws -> URL {
    let stamp = date.formatted(
      .verbatim(
        "\(year: .defaultDigits)\(month: .twoDigits)\(day: .twoDigits)T\(hour: .twoDigits(clock: .twentyFourHour, hourCycle: .zeroBased))\(minute: .twoDigits)\(second: .twoDigits)Z",
        timeZone: .gmt, calendar: Calendar(identifier: .gregorian)))
    let name = file.deletingPathExtension().lastPathComponent
    var target = file.deletingLastPathComponent().appending(
      path: "\(name).unreadable-\(stamp).\(file.pathExtension)")
    // Two in the same second keep both files.
    var count = 1
    while FileManager.default.fileExists(atPath: target.path) {
      count += 1
      target = file.deletingLastPathComponent().appending(
        path: "\(name).unreadable-\(stamp)-\(count).\(file.pathExtension)")
    }
    try FileManager.default.moveItem(at: file, to: target)
    return target
  }

  /// Writes JSON that reads well when taken to the Mac (`xcrun devicectl device copy from`).
  private static var encoder: JSONEncoder {
    let encoder = JSONEncoder()
    encoder.outputFormatting = [.prettyPrinted, .sortedKeys]
    encoder.dateEncodingStrategy = .iso8601
    return encoder
  }

  /// Reads the JSON the encoder writes.
  private static var decoder: JSONDecoder {
    let decoder = JSONDecoder()
    decoder.dateDecodingStrategy = .iso8601
    return decoder
  }
}
