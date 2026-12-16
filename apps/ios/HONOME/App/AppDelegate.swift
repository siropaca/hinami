import HONOMEShell
import UIKit

/// The UIKit side of the app: the orientations a window takes, and, in the development build,
/// the quick action on its icon.
final class AppDelegate: NSObject, UIApplicationDelegate {
  func application(
    _ application: UIApplication,
    didFinishLaunchingWithOptions launchOptions: [UIApplication.LaunchOptionsKey: Any]? = nil
  ) -> Bool {
    #if INTERNAL
      QuickActions.install(on: application)
    #endif
    return true
  }

  #if INTERNAL
    func application(
      _ application: UIApplication,
      configurationForConnecting connectingSceneSession: UISceneSession,
      options: UIScene.ConnectionOptions
    ) -> UISceneConfiguration {
      QuickActions.sceneConfiguration(for: connectingSceneSession)
    }
  #endif

  func application(
    _ application: UIApplication, supportedInterfaceOrientationsFor window: UIWindow?
  ) -> UIInterfaceOrientationMask {
    Orientation.supported(by: window?.windowScene?.traitCollection)
  }
}

/// Which way a window may turn, as UIKit asks it. The rule is WindowOrientations (HONOMEShell),
/// where it is tested; this reads a window's size classes into it.
enum Orientation {
  /// The orientations a window may take.
  /// - Parameter traits: The traits of the window's scene; nil before it has one.
  /// - Returns: Upright alone on a phone's screen, upright and both sides on the Duo's inner
  ///   screen and before the scene is known.
  static func supported(by traits: UITraitCollection?) -> UIInterfaceOrientationMask {
    let orientations = WindowOrientations(
      compactWidth: traits.map { $0.horizontalSizeClass == .compact },
      compactHeight: traits.map { $0.verticalSizeClass == .compact })
    return switch orientations {
    case .upright: .portrait
    case .uprightAndSides: .allButUpsideDown
    }
  }

  /// Asks every window to read its orientations again: when it is first laid out, and when the
  /// size classes change (the Duo opened or closed).
  static func update() {
    for scene in UIApplication.shared.connectedScenes {
      guard let windowScene = scene as? UIWindowScene else { continue }
      for window in windowScene.windows {
        window.rootViewController?.setNeedsUpdateOfSupportedInterfaceOrientations()
      }
    }
  }
}
