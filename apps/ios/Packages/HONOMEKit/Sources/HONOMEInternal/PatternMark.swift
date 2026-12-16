import Foundation

/// The mark the development build leaves once it has drawn the pattern `-route` opened, for the
/// screenshot tool (apps/ios/Scripts/shoot-ios.ts) to wait for (docs/stages/0/tech.md
/// "パターンを id で開く方法"). The launch screen shows the paper alone, as the pattern `/launch`
/// does, so the tool cannot tell from the pixels whether the app has drawn yet: it removes the
/// mark, opens the app, waits for the mark, and then for the screen to stop changing.
public enum PatternMark {
  /// The mark's file, in the folder of the app's files (Application Support/HONOME).
  public static let fileName = "PatternShown.txt"

  /// Writes the mark: the path the pattern was opened at, so that the tool can tell it from a
  /// mark another opening left.
  /// - Parameters:
  ///   - path: The path given to `-route`, as it is written.
  ///   - folder: The folder of the app's files.
  /// - Throws: When the file cannot be written.
  public static func write(path: String, in folder: URL) throws {
    try FileManager.default.createDirectory(at: folder, withIntermediateDirectories: true)
    try Data("\(path)\n".utf8).write(to: folder.appending(path: fileName), options: .atomic)
  }
}
