// swift-tools-version: 6.0
import PackageDescription

// The Bruhs theme's native half for Mac apps: the generated tokens, the type roles and the pieces apps share. Pith, in
// apps/storage/native, is its first user and depends on it by path. Nothing specific to one app lives here.
let package = Package(
    name: "BruhsTheme",
    platforms: [.macOS(.v14)],
    products: [.library(name: "BruhsTheme", targets: ["BruhsTheme"])],
    targets: [
        .target(name: "BruhsTheme"),
        .testTarget(name: "BruhsThemeTests", dependencies: ["BruhsTheme"]),
    ]
)
