import CoreGraphics
import Testing

@testable import HONOMEDesign
@testable import HONOMEDomain

/// How each function reads a case's input and answers it, for the rules of every package
/// (packages/domain, packages/design). A case file whose function is not here fails, so cases
/// added for one language cannot go unrun in another.
private let readers: [String: @Sendable (JSONValue) throws -> JSONValue] = [
  "minuteOfDay": { input in
    .number(Double(minuteOfDay(hour: try input.int("hour"), minute: try input.int("minute"))))
  },
  "scaledSpace": { input in
    let ratio = try input.number("body") / input.number("defaultBody")
    return .number(
      Double(Tokens.Space.scaled(CGFloat(try input.number("space")), bodyRatio: CGFloat(ratio))))
  },
]

@Suite("Shared cases")
struct SharedCaseTests {
  @Test("the case files can be read")
  func readable() throws {
    let files = try SharedCases.load()
    #expect(!files.isEmpty, "there are shared cases to run")
  }

  @Test(
    "each file has a reader, is named after its function and keeps the shape",
    arguments: SharedCases.files)
  func fileShape(file: CaseFile) {
    #expect(readers[file.function] != nil, "no reader for \(file.function) (\(file.path))")
    #expect(file.path.hasSuffix("/\(file.function).json"), "named after another function")
    #expect(!file.usesIn, "a key is named \"in\"")
    let names = file.cases.map(\.name)
    #expect(Set(names).count == names.count, "two cases share a name")
  }

  @Test("the rule answers as the case expects", arguments: SharedCases.cases)
  func answers(sharedCase: SharedCase) throws {
    let read = try #require(readers[sharedCase.function])
    #expect(try read(sharedCase.input) == sharedCase.expected)
  }
}
