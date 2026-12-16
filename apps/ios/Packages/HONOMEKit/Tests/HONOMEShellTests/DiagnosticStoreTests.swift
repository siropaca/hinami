import Foundation
import Testing

@testable import HONOMEShell

@Suite("Diagnostic store")
struct DiagnosticStoreTests {
  @Test("reports are written at once and listed newest first")
  func saveAndList() throws {
    let folder = FileManager.default.temporaryDirectory.appending(path: UUID().uuidString)
    defer { try? FileManager.default.removeItem(at: folder) }
    let store = DiagnosticStore(folder: folder)
    #expect(store.reports().isEmpty)
    let older = Date(timeIntervalSince1970: 1_800_000_000)
    let newer = older.addingTimeInterval(60)
    try store.save(Data("{\"a\":1}".utf8), kind: "hang", at: older)
    let crash = try store.save(Data("{\"b\":2}".utf8), kind: "crash", at: newer)
    let reports = store.reports()
    #expect(reports.map(\.kind) == ["crash", "hang"])
    #expect(reports.first?.received == newer)
    #expect(try Data(contentsOf: crash.file) == Data("{\"b\":2}".utf8))
  }
}
