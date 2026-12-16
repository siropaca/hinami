import HONOMEShell

/// Which pattern to open, read from the launch argument `-route "<path>"` of the development build
/// (docs/stages/0/tech.md "パターンを id で開く方法"). The path is written as in the spec mock and
/// in `stage.json` (`/taste?grain=0`). Of its query, `grain` is read; `device`, `theme` and
/// `text` are read past, as the screenshot tool sets them on the simulator itself; any other key
/// is refused, so that a misspelt key does not quietly give a screenshot of another pattern.
public struct LaunchRoute: Equatable, Sendable {
  /// The screen to open.
  public enum Screen: Equatable, Sendable {
    /// The first page of a tab: `/`, `/taste`, `/friends`, `/search`.
    case tab(TabKey)
    /// The paper alone, as the launch screen shows it: `/launch`.
    case launch
    /// The development screen over the first page of 日々: `/developer`. Not a pattern of a
    /// stage; it lets an agent open the screen on the simulator without the icon's quick action.
    case developer
  }

  /// What is wrong with a route.
  public enum ParseError: Error, Equatable, CustomStringConvertible {
    /// `-route` is given without a path after it.
    case missingPath
    /// The path names no screen.
    case unknownPath(String)
    /// The query has a key that is neither read nor read past.
    case unknownKey(String)
    /// A query value that is read is not one it can take.
    case badValue(key: String, value: String)

    public var description: String {
      switch self {
      case .missingPath: "-route needs a path, as in -route /taste"
      case .unknownPath(let path): "-route \(path) names no screen"
      case .unknownKey(let key):
        "-route: \(key) is not a key of a pattern (device, theme, text, grain)"
      case .badValue(let key, let value): "-route: \(key)=\(value) is not 0 or 1"
      }
    }
  }

  /// The screen to open.
  public var screen: Screen
  /// Whether the paper shows its grain (`grain=0` turns it off).
  public var showsGrain: Bool

  /// Makes a route.
  /// - Parameters:
  ///   - screen: The screen to open.
  ///   - showsGrain: Whether the paper shows its grain.
  public init(screen: Screen, showsGrain: Bool = true) {
    self.screen = screen
    self.showsGrain = showsGrain
  }

  /// The keys of the query that the simulator, not the app, takes care of.
  private static let keysReadPast: Set<String> = ["device", "theme", "text"]

  /// The paths and the screens they open.
  private static let screens: [String: Screen] = [
    "/": .tab(.days),
    "/taste": .tab(.taste),
    "/friends": .tab(.friends),
    "/search": .tab(.search),
    "/launch": .launch,
    "/developer": .developer,
  ]

  /// Reads a path written as in `stage.json`.
  /// - Parameter text: The path, with its query if any (`/taste?grain=0`).
  /// - Returns: The route.
  /// - Throws: `ParseError` when the path names no screen, the query has another key, or a value
  ///   is not one it can take.
  public static func parse(_ text: String) throws(ParseError) -> LaunchRoute {
    let parts = text.split(separator: "?", maxSplits: 1, omittingEmptySubsequences: false)
    let path = parts.first.map(String.init) ?? ""
    guard let screen = screens[path] else { throw .unknownPath(text) }
    var route = LaunchRoute(screen: screen)
    let query = parts.count > 1 ? parts[1] : ""
    for pair in query.split(separator: "&") {
      let entry = pair.split(separator: "=", maxSplits: 1, omittingEmptySubsequences: false)
      let key = String(entry[0])
      let value = entry.count > 1 ? String(entry[1]) : ""
      if keysReadPast.contains(key) { continue }
      guard key == "grain" else { throw .unknownKey(key) }
      switch value {
      case "0": route.showsGrain = false
      case "1": route.showsGrain = true
      default: throw .badValue(key: key, value: value)
      }
    }
    return route
  }

  /// Finds `-route "<path>"` among the launch arguments.
  /// - Parameter arguments: The process's arguments.
  /// - Returns: The route, or nil when there is no `-route`.
  /// - Throws: `ParseError` when the route cannot be read.
  public static func find(in arguments: [String]) throws(ParseError) -> LaunchRoute? {
    guard let path = try path(in: arguments) else { return nil }
    return try parse(path)
  }

  /// Finds the path given to `-route` among the launch arguments, as it is written.
  /// - Parameter arguments: The process's arguments.
  /// - Returns: The path (`/taste?grain=0`), or nil when there is no `-route`.
  /// - Throws: `ParseError.missingPath` when `-route` has no path after it.
  public static func path(in arguments: [String]) throws(ParseError) -> String? {
    guard let index = arguments.firstIndex(of: "-route") else { return nil }
    let next = arguments.index(after: index)
    guard next < arguments.endIndex else { throw .missingPath }
    return arguments[next]
  }

  /// How the window starts on this route.
  public var windowStart: WindowStart {
    switch screen {
    case .tab(let tab): WindowStart(screen: .tab(tab), showsGrain: showsGrain)
    case .launch: WindowStart(screen: .launchPaper, showsGrain: showsGrain)
    case .developer:
      WindowStart(screen: .tab(.days), showsGrain: showsGrain, showsDeveloperScreen: true)
    }
  }
}
