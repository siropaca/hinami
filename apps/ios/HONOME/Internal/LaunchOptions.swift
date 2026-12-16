import Foundation
import HONOMEShell

/// What the app was launched to show. Only the development build (INTERNAL) reads the launch
/// argument `-route "<path>"` (docs/stages/0/tech.md "パターンを id で開く方法"); the app of every
/// day always opens as the person left it.
enum LaunchOptions {
  /// The route of the launch, or nil.
  static let route: LaunchRoute? = {
    #if INTERNAL
      do {
        return try LaunchRoute.find(in: ProcessInfo.processInfo.arguments)
      } catch {
        // A wrong path would quietly take a screenshot of another screen.
        fatalError("\(error)")
      }
    #else
      return nil
    #endif
  }()
}
