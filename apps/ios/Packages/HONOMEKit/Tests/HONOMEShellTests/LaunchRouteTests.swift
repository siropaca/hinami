import Testing

@testable import HONOMEShell

@Suite("Launch route")
struct LaunchRouteTests {
  @Test(
    "the paths of stage.json open their tabs",
    arguments: [
      ("/", TabKey.days), ("/taste", .taste), ("/friends", .friends), ("/search", .search),
    ])
  func tabs(path: String, tab: TabKey) throws {
    #expect(try LaunchRoute.parse(path) == LaunchRoute(screen: .tab(tab)))
  }

  @Test("grain=0 turns the grain off, and the values the simulator sets are read past")
  func query() throws {
    #expect(
      try LaunchRoute.parse("/?grain=0") == LaunchRoute(screen: .tab(.days), showsGrain: false))
    #expect(
      try LaunchRoute.parse("/?theme=dark&grain=0")
        == LaunchRoute(screen: .tab(.days), showsGrain: false))
    #expect(
      try LaunchRoute.parse("/taste?device=se&text=xxxl") == LaunchRoute(screen: .tab(.taste)))
  }

  @Test("the launch screen and the development screen")
  func otherScreens() throws {
    #expect(try LaunchRoute.parse("/launch").screen == .launch)
    #expect(try LaunchRoute.parse("/developer").screen == .developer)
  }

  @Test("a path that names no screen is refused")
  func unknown() {
    #expect(throws: LaunchRoute.ParseError.unknownPath("/app-icon")) {
      try LaunchRoute.parse("/app-icon")
    }
    #expect(throws: LaunchRoute.ParseError.badValue(key: "grain", value: "no")) {
      try LaunchRoute.parse("/?grain=no")
    }
  }

  @Test("the route is found among the launch arguments")
  func arguments() throws {
    #expect(try LaunchRoute.find(in: ["HONOME"]) == nil)
    #expect(
      try LaunchRoute.find(in: ["HONOME", "-route", "/search"])
        == LaunchRoute(screen: .tab(.search)))
    #expect(throws: LaunchRoute.ParseError.missingPath) {
      try LaunchRoute.find(in: ["HONOME", "-route"])
    }
  }
}
