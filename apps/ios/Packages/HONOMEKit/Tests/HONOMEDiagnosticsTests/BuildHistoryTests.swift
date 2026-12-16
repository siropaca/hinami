import Foundation
import Testing

@testable import HONOMEDiagnostics

@Suite("Build history")
struct BuildHistoryTests {
  let first = BuildInfo(number: "41", commit: "aaaaaaa")
  let second = BuildInfo(number: "42", commit: "bbbbbbb")
  let day1 = Date(timeIntervalSince1970: 1_800_000_000)
  let day2 = Date(timeIntervalSince1970: 1_800_086_400)

  @Test("opening the same build again adds no row")
  func sameBuild() {
    let history = BuildHistory.first(first, at: day1).opening(first, at: day2)
    #expect(history.entries.count == 1)
    #expect(history.entries[0].firstOpened == day1)
  }

  @Test("a build installed over the old one adds its row and keeps the old one")
  func overwrite() {
    let history = BuildHistory.first(first, at: day1).opening(second, at: day2)
    #expect(history.firstOpened == day1)
    #expect(history.entries.map(\.build) == [first, second])
    #expect(history.entries[1].firstOpened == day2)
  }

  @Test("the build is read from the Info.plist")
  func info() {
    let build = BuildInfo(info: ["CFBundleVersion": "42", "HONOMECommit": "bbbbbbb"])
    #expect(build == second)
    #expect(BuildInfo(info: [:]) == BuildInfo(number: "", commit: ""))
  }

  @Test("the store keeps the history across openings")
  func store() throws {
    let folder = FileManager.default.temporaryDirectory.appending(path: UUID().uuidString)
    defer { try? FileManager.default.removeItem(at: folder) }
    let store = BuildHistoryStore(file: folder.appending(path: "BuildHistory.json"))
    #expect(try store.read() == nil)
    try store.recordOpening(first, at: day1)
    let recording = try store.recordOpening(second, at: day2)
    #expect(recording.setAside == nil)
    let history = try #require(try store.read())
    #expect(history.entries.map(\.build) == [first, second])
    #expect(history.firstOpened == day1)
  }

  @Test("a history that cannot be read is moved aside, and a new one is started")
  func unreadable() throws {
    let folder = FileManager.default.temporaryDirectory.appending(path: UUID().uuidString)
    defer { try? FileManager.default.removeItem(at: folder) }
    try FileManager.default.createDirectory(at: folder, withIntermediateDirectories: true)
    let file = folder.appending(path: "BuildHistory.json")
    let broken = Data("{\"firstOpened\":".utf8)
    try broken.write(to: file)
    let store = BuildHistoryStore(file: file)
    #expect(throws: DecodingError.self) { try store.read() }

    let recording = try store.recordOpening(second, at: day2)
    let aside = try #require(recording.setAside)
    #expect(aside.lastPathComponent == "BuildHistory.unreadable-20270116T080000Z.json")
    #expect(try Data(contentsOf: aside) == broken)
    #expect(recording.history == .first(second, at: day2))
    #expect(try store.read() == .first(second, at: day2))

    // The next opening goes on with the new history.
    let next = try store.recordOpening(first, at: day2.addingTimeInterval(60))
    #expect(next.setAside == nil)
    #expect(next.history.entries.map(\.build) == [second, first])
  }

  @Test("two unreadable histories in the same second are both kept")
  func unreadableTwice() throws {
    let folder = FileManager.default.temporaryDirectory.appending(path: UUID().uuidString)
    defer { try? FileManager.default.removeItem(at: folder) }
    try FileManager.default.createDirectory(at: folder, withIntermediateDirectories: true)
    let file = folder.appending(path: "BuildHistory.json")
    let store = BuildHistoryStore(file: file)
    try Data("1".utf8).write(to: file)
    let one = try #require(try store.recordOpening(first, at: day1).setAside)
    try Data("2".utf8).write(to: file)
    let two = try #require(try store.recordOpening(first, at: day1).setAside)
    #expect(one != two)
    #expect(try Data(contentsOf: one) == Data("1".utf8))
    #expect(try Data(contentsOf: two) == Data("2".utf8))
  }
}
