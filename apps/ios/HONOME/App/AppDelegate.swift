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

/// Which way a window may turn (ADR-0005): the iPhone and the iPhone Duo's outer screen stay
/// upright, and the Duo's inner screen turns as the OS turns it, so that it opens like a book.
/// The Info.plist allows upright and both sides; a window that is compact in either direction
/// takes upright alone. A phone held on its side is compact in height, so it does not turn even
/// where it is wide enough to be regular in width (Pro Max).
enum Orientation {
  /// The orientations a window may take.
  /// - Parameter traits: The traits of the window's scene; nil before it has one.
  /// - Returns: Upright alone on a phone's screen, upright and both sides on the Duo's inner
  ///   screen and before the scene is known.
  static func supported(by traits: UITraitCollection?) -> UIInterfaceOrientationMask {
    guard let traits else { return .allButUpsideDown }
    let compact = traits.horizontalSizeClass == .compact || traits.verticalSizeClass == .compact
    return compact ? .portrait : .allButUpsideDown
  }

  /// Asks every window to read its orientations again, when the size classes change (the Duo
  /// opened or closed).
  static func update() {
    for scene in UIApplication.shared.connectedScenes {
      guard let windowScene = scene as? UIWindowScene else { continue }
      for window in windowScene.windows {
        window.rootViewController?.setNeedsUpdateOfSupportedInterfaceOrientations()
      }
    }
  }
}
