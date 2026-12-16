/// Which ways a window may turn (ADR-0005): the iPhone and the iPhone Duo's outer screen stay
/// upright, and the Duo's inner screen turns as the OS turns it, so that it opens like a book. A
/// window that is compact in either direction stays upright. A phone held on its side is compact
/// in height, so it does not turn even where it is wide enough to be regular in width (Pro Max).
public enum WindowOrientations: Equatable, Sendable {
  /// Upright alone.
  case upright
  /// Upright and on either side, as the OS turns it.
  case uprightAndSides

  /// The ways a window may turn, from its size classes.
  /// - Parameters:
  ///   - compactWidth: Whether the window is compact in width; nil before it has a scene.
  ///   - compactHeight: Whether the window is compact in height; nil before it has a scene.
  public init(compactWidth: Bool?, compactHeight: Bool?) {
    // Before the scene is known, the Info.plist's own orientations stand; the window reads
    // them again once it is laid out (RootView).
    guard let compactWidth, let compactHeight else {
      self = .uprightAndSides
      return
    }
    self = compactWidth || compactHeight ? .upright : .uprightAndSides
  }
}
