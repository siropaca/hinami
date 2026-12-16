// swift-tools-version: 6.2
import PackageDescription

/// HONOME's local packages. HONOMEDesign holds the design tokens of packages/design, written by
/// apps/ios/Scripts/gen-ios.ts into Sources/HONOMEDesign/Generated, and the small code that
/// applies them. macOS is listed only so that `swift test` runs on the Mac.
let package = Package(
  name: "HONOMEKit",
  platforms: [.iOS("27.0"), .macOS("15.0")],
  products: [
    .library(name: "HONOMEDesign", targets: ["HONOMEDesign"])
  ],
  targets: [
    .target(name: "HONOMEDesign"),
    .testTarget(name: "HONOMEDesignTests", dependencies: ["HONOMEDesign"]),
  ]
)
