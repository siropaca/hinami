#if INTERNAL
  import Observation
  import UIKit

  /// The quick action on the development build's icon (a long press on it) that opens the
  /// development screen. The entry stays off every screen of the app and every screenshot.
  enum QuickActions {
    /// The type of the quick action.
    static let developer = "developer"

    /// Puts the quick action on the icon.
    /// - Parameter application: The app.
    static func install(on application: UIApplication) {
      application.shortcutItems = [
        UIApplicationShortcutItem(
          type: developer, localizedTitle: String(localized: .Development.open),
          localizedSubtitle: nil, icon: UIApplicationShortcutIcon(systemImageName: "hammer"))
      ]
    }

    /// The configuration of a window, with the scene delegate that takes the quick action.
    /// SwiftUI still makes the window.
    /// - Parameter session: The window's session.
    /// - Returns: The configuration.
    static func sceneConfiguration(for session: UISceneSession) -> UISceneConfiguration {
      let configuration = UISceneConfiguration(name: nil, sessionRole: session.role)
      configuration.delegateClass = QuickActionSceneDelegate.self
      return configuration
    }
  }

  /// Whether the development screen is asked for, by the quick action or the launch route.
  @Observable
  final class DeveloperScreenRequest {
    /// The one request of the app.
    static let shared = DeveloperScreenRequest()
    /// Whether the screen is shown.
    var isShown = false
  }

  /// Takes the quick action, at launch or while the app runs.
  final class QuickActionSceneDelegate: NSObject, UIWindowSceneDelegate {
    func scene(
      _ scene: UIScene, willConnectTo session: UISceneSession,
      options connectionOptions: UIScene.ConnectionOptions
    ) {
      if let item = connectionOptions.shortcutItem { take(item) }
    }

    func windowScene(
      _ windowScene: UIWindowScene, performActionFor shortcutItem: UIApplicationShortcutItem
    ) async -> Bool {
      take(shortcutItem)
    }

    /// Opens the development screen for its quick action.
    /// - Parameter item: The quick action.
    /// - Returns: Whether it was taken.
    @discardableResult
    private func take(_ item: UIApplicationShortcutItem) -> Bool {
      guard item.type == QuickActions.developer else { return false }
      DeveloperScreenRequest.shared.isShown = true
      return true
    }
  }
#endif
