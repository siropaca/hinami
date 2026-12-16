/// The four tabs, in the order of the tab bar (docs/ux/navigation.md "タブ"). The raw values are
/// the keys of packages/copy (`tabs.days`) and the paths of the spec mock (`/taste`).
public enum TabKey: String, CaseIterable, Codable, CodingKeyRepresentable, Hashable, Sendable {
  case days
  case taste
  case friends
  case search
}
