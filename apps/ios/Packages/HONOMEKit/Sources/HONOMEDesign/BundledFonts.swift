import CoreText
import Foundation
import os

/// The typefaces HONOME carries in its bundle (packages/design type.ts `bundledFonts`, copied
/// into Generated/Fonts by apps/ios/Scripts/gen-ios.ts with their license): registered with the
/// system for this process the first time a font of a text style is asked for, so that
/// `FontRole.fontName` finds them. Hiragino is built into iOS.
public enum BundledFonts {
  /// The fonts' files.
  public static var files: [URL] {
    let folder = Bundle.module.url(forResource: "Fonts", withExtension: nil)
    let names = folder.flatMap { try? FileManager.default.contentsOfDirectory(atPath: $0.path) }
    return (names ?? []).sorted().compactMap { name in
      name.hasSuffix(".ttf") || name.hasSuffix(".otf") ? folder?.appending(path: name) : nil
    }
  }

  /// Registers the fonts, once for the process. Safe to call from any thread, as often as asked.
  public static func register() {
    _ = registration
  }

  /// The registration, run once.
  private static let registration: Void = {
    for file in files {
      var error: Unmanaged<CFError>?
      if !CTFontManagerRegisterFontsForURL(file as CFURL, .process, &error) {
        let reason = error?.takeRetainedValue().localizedDescription ?? "unknown"
        Logger(subsystem: "HONOMEDesign", category: "fonts")
          .error("could not register \(file.lastPathComponent): \(reason)")
      }
    }
  }()
}
