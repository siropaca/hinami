import Foundation
import Testing

@testable import HONOMEDiagnostics

@Suite("Diagnostic store")
struct DiagnosticStoreTests {
  let older = Date(timeIntervalSince1970: 1_800_000_000)

  /// A folder of its own for a test, deleted after it.
  private func withFolder(_ body: (URL) throws -> Void) throws {
    let folder = FileManager.default.temporaryDirectory.appending(path: UUID().uuidString)
    defer { try? FileManager.default.removeItem(at: folder) }
    try body(folder)
  }

  @Test("reports are written at once and listed newest first, by when they happened")
  func saveAndList() throws {
    try withFolder { folder in
      let store = DiagnosticStore(folder: folder)
      #expect(try store.reports().isEmpty)
      let newer = older.addingTimeInterval(60)
      // A crash that came first but happened later is listed first.
      let crash = try store.save(Data("{\"b\":2}".utf8), kind: "crash", occurredAt: newer)
      try store.save(Data("{\"a\":1}".utf8), kind: "hang", occurredAt: older)
      let reports = try store.reports()
      #expect(reports.map(\.kind) == ["crash", "hang"])
      #expect(reports.first?.occurred == newer)
      #expect(try Data(contentsOf: crash.file) == Data("{\"b\":2}".utf8))
    }
  }

  @Test("the folder keeps the newest reports up to its limit")
  func limit() throws {
    try withFolder { folder in
      let store = DiagnosticStore(folder: folder, limit: 3)
      for minute in [4, 0, 2, 1, 3] {
        try store.save(
          Data("{}".utf8), kind: "hang", occurredAt: older.addingTimeInterval(Double(minute) * 60))
      }
      let kept = try store.reports().map(\.occurred)
      #expect(kept == [4, 3, 2].map { older.addingTimeInterval(Double($0) * 60) })
      let files = try FileManager.default.contentsOfDirectory(atPath: folder.path)
      #expect(files.count == 3)
    }
  }

  @Test("the folder is left out of the phone's backup")
  func backup() throws {
    try withFolder { folder in
      try DiagnosticStore(folder: folder).save(Data("{}".utf8), kind: "crash", occurredAt: older)
      let values = try folder.resourceValues(forKeys: [.isExcludedFromBackupKey])
      #expect(values.isExcludedFromBackup == true)
    }
  }

  @Test("a folder that cannot be read is an error, not an empty list")
  func unreadableFolder() throws {
    try withFolder { folder in
      // A file where the folder should be.
      try Data().write(to: folder)
      #expect(throws: (any Error).self) { try DiagnosticStore(folder: folder).reports() }
    }
  }
}
