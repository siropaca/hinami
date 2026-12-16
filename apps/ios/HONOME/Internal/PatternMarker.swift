import SwiftUI

extension View {
  /// Leaves the mark of the pattern shown (PatternMark) once the window has drawn it, in the
  /// development build opened by `-route`, for the screenshot tool to wait for. The app of every
  /// day leaves none.
  /// - Returns: The view.
  func marksPatternShown() -> some View {
    #if INTERNAL
      modifier(PatternMarker())
    #else
      self
    #endif
  }
}

#if INTERNAL
  import HONOMEInternal
  import os

  /// Writes the mark of the pattern shown after the window's first frame.
  struct PatternMarker: ViewModifier {
    func body(content: Content) -> some View {
      content.onAppear {
        guard let path = LaunchOptions.routePath else { return }
        // The window appears as its first frame is laid out; the next turn of the main queue
        // comes once that frame has been handed to the system. The tool then waits for the
        // screen to stop changing.
        DispatchQueue.main.async {
          do {
            try PatternMark.write(path: path, in: AppFiles.folder)
          } catch {
            Logger.diagnostics.error("could not write the mark of the pattern shown: \(error)")
          }
        }
      }
    }
  }
#endif
