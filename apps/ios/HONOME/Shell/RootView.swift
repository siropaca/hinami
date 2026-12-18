import HONOMEShell
import SwiftUI

/// A window of the app: the tabs, or the launch screen when the development build is launched to
/// show it. Each window keeps its own place (ShellModel) and writes it to the
/// scene's storage, so that it comes back after the system ends the app in the background.
struct RootView: View {
  /// How the window starts. A window that starts on a pattern (the development build's `-route`)
  /// shows it, leaves the stored place alone, and does not move.
  let start: WindowStart
  @State private var model: ShellModel
  @SceneStorage("shell") private var stored: Data?
  @Environment(\.horizontalSizeClass) private var horizontalSizeClass
  @Environment(\.verticalSizeClass) private var verticalSizeClass

  /// Makes a window.
  /// - Parameter start: How the window starts.
  init(start: WindowStart) {
    self.start = start
    _model = State(initialValue: ShellModel(selectedTab: start.tab))
  }

  var body: some View {
    Group {
      if start.screen == .launchScreen {
        LaunchScreen()
      } else {
        MainTabs(model: model)
      }
    }
    .environment(\.showsPaperGrain, start.showsGrain)
    .transaction { transaction in
      if start.isPattern { transaction.disablesAnimations = true }
    }
    .onAppear(perform: restore)
    .onChange(of: model.selectedTab) { save() }
    .onChange(of: model.paths) { save() }
    // Read once the window is first laid out too: a phone held on its side as the app opens has
    // no size class to change from, and would otherwise open on its side.
    .onChange(of: horizontalSizeClass, initial: true) { old, new in
      Orientation.update()
      if old == .compact && new == .regular {
        DuoUnfoldLayout.refreshTabs()
      }
    }
    .onChange(of: verticalSizeClass, initial: true) { Orientation.update() }
    .developerScreen(shownAtLaunch: start.showsDeveloperScreen)
    .marksPatternShown()
  }

  /// Takes back the place the window was in, unless it starts on a pattern.
  private func restore() {
    guard !start.isPattern, let stored else { return }
    model.restore(from: stored)
  }

  /// Writes the place to the scene's storage, unless the window started on a pattern.
  private func save() {
    guard !start.isPattern else { return }
    stored = model.encoded()
  }
}

#Preview("As the window opens") {
  RootView(start: .asLeft)
}
