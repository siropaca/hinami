import SwiftUI

/// HONOME (ほのめ): the record of what one eats and drinks, one item at a time.
@main
struct HONOMEApp: App {
  @UIApplicationDelegateAdaptor(AppDelegate.self) private var appDelegate
  /// Takes MetricKit's reports from the first moment of the app, so that a build that ends
  /// before its first screen still hands over the report on the next opening.
  private let diagnostics: DiagnosticReceiver

  init() {
    diagnostics = DiagnosticReceiver(store: AppFiles.diagnostics)
    BuildRecorder.recordOpening()
    if LaunchOptions.start.isPattern {
      // A pattern opened for a screenshot settles at once (docs/stages/0/tech.md).
      UIView.setAnimationsEnabled(false)
    }
  }

  var body: some Scene {
    WindowGroup {
      RootView(start: LaunchOptions.start)
    }
  }
}
