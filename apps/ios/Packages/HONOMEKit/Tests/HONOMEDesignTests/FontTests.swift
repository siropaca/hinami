import CoreText
import Foundation
import Testing

@testable import HONOMEDesign

@Suite("Fonts")
struct FontTests {
  @Test("the bundled fonts are in the module, with their license")
  func bundled() throws {
    #expect(
      BundledFonts.files.map(\.lastPathComponent).sorted() == [
        "CormorantGaramond_500Medium.ttf", "CormorantGaramond_600SemiBold.ttf",
      ])
    let folder = try #require(Bundle.module.url(forResource: "Fonts", withExtension: nil))
    let names = try FileManager.default.contentsOfDirectory(atPath: folder.path)
    #expect(names.contains { $0.hasSuffix(".txt") && $0.contains("LICENSE") })
  }

  @Test("every role finds its font by its name", arguments: FontRole.allCases)
  func found(role: FontRole) throws {
    BundledFonts.register()
    guard let name = role.fontName else {
      // The system font.
      return
    }
    let font = CTFontCreateWithName(name as CFString, 17, nil)
    // CoreText falls back to another font for a name it does not know; the font found must be
    // the one named.
    #expect(CTFontCopyPostScriptName(font) as String == name)
  }
}
