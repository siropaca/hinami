import HONOMEShell
import SwiftUI

/// A window of the app: the tabs, or the paper alone when the development build is launched to
/// show the launch screen. Each window keeps its own place (ShellModel) and writes it to the
/// scene's storage, so that it comes back after the system ends the app in the background.
struct RootView: View {
  /// The route the development build was launched with, if any. A window opened by a route
  /// shows the route's screen, leaves the stored place alone, and does not move.
  let route: LaunchRoute?
  @State private var model: ShellModel
  @SceneStorage("shell") private var stored: Data?
  @Environment(\.horizontalSizeClass) private var horizontalSizeClass
  @Environment(\.verticalSizeClass) private var verticalSizeClass

  /// Makes a window.
  /// - Parameter route: The route of the launch, if any.
  init(route: LaunchRoute?) {
    self.route = route
    var tab = TabKey.days
    if case .tab(let routed)? = route?.screen { tab = routed }
    _model = State(initialValue: ShellModel(selectedTab: tab))
  }

  var body: some View {
    Group {
      if route?.screen == .launch {
        LaunchPaper()
      } else {
        MainTabs(model: model)
      }
    }
    .environment(\.showsPaperGrain, route?.showsGrain ?? true)
    .transaction { transaction in
      if route != nil { transaction.disablesAnimations = true }
    }
    .onAppear(perform: restore)
    .onChange(of: model.selectedTab) { save() }
    .onChange(of: model.paths) { save() }
    .onChange(of: horizontalSizeClass) { Orientation.update() }
    .onChange(of: verticalSizeClass) { Orientation.update() }
    .developerScreen(shownAtLaunch: route?.screen == .developer)
  }

  /// Takes back the place the window was in, unless a route says where to be.
  private func restore() {
    guard route == nil, let stored else { return }
    model.restore(from: stored)
  }

  /// Writes the place to the scene's storage, unless the window was opened by a route.
  private func save() {
    guard route == nil else { return }
    stored = model.encoded()
  }
}
