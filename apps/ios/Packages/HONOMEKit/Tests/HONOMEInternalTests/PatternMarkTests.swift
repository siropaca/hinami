import Foundation
import Testing

@testable import HONOMEInternal

@Suite("Pattern mark")
struct PatternMarkTests {
  @Test("the mark holds the path the pattern was opened at, in a folder made for it")
  func write() throws {
    let folder = FileManager.default.temporaryDirectory.appending(path: UUID().uuidString)
    defer { try? FileManager.default.removeItem(at: folder) }
    try PatternMark.write(path: "/library?grain=0", in: folder)
    let file = folder.appending(path: PatternMark.fileName)
    #expect(try String(contentsOf: file, encoding: .utf8) == "/library?grain=0\n")
    try PatternMark.write(path: "/", in: folder)
    #expect(try String(contentsOf: file, encoding: .utf8) == "/\n")
  }
}
