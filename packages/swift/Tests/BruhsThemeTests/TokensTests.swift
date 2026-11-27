import AppKit
import Testing
@testable import BruhsTheme

@Suite struct TokensTests {
    @Test func rolesFollowTheAppearance() {
        func resolved(_ name: NSAppearance.Name) -> NSColor? {
            var color: NSColor?
            NSAppearance(named: name)?.performAsCurrentDrawingAppearance { color = BruhsNSColor.canvas.usingColorSpace(.displayP3) }
            return color
        }
        let dark = resolved(.darkAqua), light = resolved(.aqua)
        #expect(dark != nil && light != nil)
        #expect(dark != light)
    }

    @Test func scalesAreTheTheme() {
        #expect(BruhsRadius.grape == 8)
        #expect(BruhsMotion.standard == 0.25)
    }
}
