import AppKit
import Foundation
import Testing
@testable import BruhsTheme

/// The type roles hold global state, the scale and the fonts, so these run one at a time and in order.
@MainActor @Suite(.serialized) struct TypeTests {
    /// The theme's own font files, beside this package in the monorepo.
    static let fonts = URL(filePath: #filePath).deletingLastPathComponent().appending(path: "../../../ui/fonts").standardized

    @Test func withoutMonaspaceDataIsTheSystemsMonospacedFace() {
        #expect(!BruhsFonts.isAvailable)
        #expect(BruhsType.dataFace.fontName == NSFont.monospacedSystemFont(ofSize: 12.5, weight: .regular).fontName)
    }

    @Test func theAppsScaleReachesEveryRole() {
        let before = BruhsType.scale
        defer { BruhsType.scale = before }
        BruhsType.scale = { $0 * 2 }
        #expect(BruhsType.dataFace.pointSize == 25)
        #expect(BruhsType.readoutFace.pointSize == 60)
        #expect(BruhsType.bodyFace.pointSize == 26)
        // A face for a menu is drawn at the size macOS gives it, so the scale leaves it alone.
        #expect(BruhsType.monaspaceFace(11).pointSize == 11)
    }

    @Test func monaspaceRegistersFromTheFolderTheAppNames() {
        BruhsFonts.register(folder: Self.fonts)
        #expect(BruhsFonts.isAvailable)
        #expect(BruhsType.dataFace.familyName == BruhsFonts.Family.neon.rawValue)
    }
}
