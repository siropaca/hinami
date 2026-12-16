import HONOMEShell

#if INTERNAL
  import Foundation
  import HONOMEInternal
#endif

/// How the app's windows start. Only the development build (INTERNAL) reads the launch argument
/// `-route "<path>"` to start on a pattern (docs/stages/0/tech.md "パターンを id で開く方法"); the
/// app of every day always opens as the person left it, and does not carry the route's code
/// into its calls.
enum LaunchOptions {
  /// How a window starts.
  static let start: WindowStart = {
    #if INTERNAL
      do {
        return try LaunchRoute.find(in: ProcessInfo.processInfo.arguments)?.windowStart
          ?? .asLeft
      } catch {
        // A wrong path would quietly take a screenshot of another screen.
        fatalError("\(error)")
      }
    #else
      return .asLeft
    #endif
  }()

  #if INTERNAL
    /// The path given to `-route`, as it is written, or nil: the mark of the pattern shown holds
    /// it (PatternMarker).
    static let routePath: String? = try? LaunchRoute.path(in: ProcessInfo.processInfo.arguments)
  #endif
}
