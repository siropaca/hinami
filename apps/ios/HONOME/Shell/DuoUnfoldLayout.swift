import UIKit

/// Relays out the system tabs when iOS 27.2.x moves a closed iPhone Duo to the book posture.
/// First seen on the maker's iOS 27.2.1 device. In the 27.2 simulator, the window resized but
/// the tab controller kept the outer screen's side band and gave the page a screen-height
/// bottom inset. A layout pass on that controller fixed both. The 27.3 simulator lays out on
/// its own. Remove this workaround when iOS 27.2.x is no longer supported.
@MainActor
enum DuoUnfoldLayout {
  /// Invalidates the native tab controller once the new scene geometry is in place.
  static func refreshTabs() {
    guard #available(iOS 27.2, *) else { return }
    if #available(iOS 27.3, *) { return }

    DispatchQueue.main.async {
      for case let scene as UIWindowScene in UIApplication.shared.connectedScenes {
        guard scene.effectiveGeometry.interfaceOrientation.isLandscape,
          scene.traitCollection.horizontalSizeClass == .regular,
          let root = scene.keyWindow?.rootViewController,
          let view = tabController(in: root)?.viewIfLoaded
        else { continue }
        view.setNeedsLayout()
        view.layoutIfNeeded()
      }
    }
  }

  /// Finds the system controller that backs the SwiftUI TabView in this window.
  private static func tabController(in controller: UIViewController) -> UITabBarController? {
    if let tabs = controller as? UITabBarController { return tabs }
    return controller.children.lazy.compactMap(tabController(in:)).first
  }
}
