/// How a window of the app starts. The app of every day always starts as the person left it
/// (`asLeft`); the development build can start on a pattern of a stage, for its screenshot
/// (LaunchRoute, in HONOMEInternal).
public struct WindowStart: Equatable, Sendable {
  /// What a window shows.
  public enum Screen: Equatable, Sendable {
    /// The tabs, with one chosen.
    case tab(TabKey)
    /// The launch screen: the lockup of the logo on the paper, as the system shows it while
    /// the app starts.
    case launchScreen
  }

  /// What to show, or nil to take back the place the window was in.
  public var screen: Screen?
  /// Whether the paper shows its grain.
  public var showsGrain: Bool
  /// Whether the development screen is shown over the window at once.
  public var showsDeveloperScreen: Bool

  /// Makes a start.
  /// - Parameters:
  ///   - screen: What to show, or nil to take back the place the window was in.
  ///   - showsGrain: Whether the paper shows its grain.
  ///   - showsDeveloperScreen: Whether the development screen is shown at once.
  public init(screen: Screen? = nil, showsGrain: Bool = true, showsDeveloperScreen: Bool = false) {
    self.screen = screen
    self.showsGrain = showsGrain
    self.showsDeveloperScreen = showsDeveloperScreen
  }

  /// As the person left it: the place the window was in, or 日々 in a window opened anew.
  public static let asLeft = WindowStart()

  /// Whether the window opens on a pattern: it shows it at once and still, and leaves the place
  /// the window was in alone.
  public var isPattern: Bool { screen != nil }

  /// The tab to start on, before the place the window was in is taken back.
  public var tab: TabKey {
    if case .tab(let tab)? = screen { return tab }
    return .days
  }
}
