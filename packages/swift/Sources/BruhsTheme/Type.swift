import AppKit
import SwiftUI

/// Type roles for an app's content. Numbers and data are Monaspace with tabular digits; names, labels, sentences and
/// controls use the system font so they sit naturally next to macOS chrome. Every role follows `scale`.
@MainActor public enum BruhsType {
    /// The app's text size: a point size at the size the user chose. macOS has no Dynamic Type, so an app that offers
    /// Bigger and Smaller Text sets this once, to a function that reads its own setting. Read inside a SwiftUI body, an
    /// observable setting redraws the view when it changes.
    public static var scale: @MainActor (CGFloat) -> CGFloat = { $0 }

    private static func size(_ points: CGFloat) -> CGFloat { scale(points) }
    /// The headline value in a panel, e.g. "17%".
    public static var readout: Font { .monaspace(size: size(30), weight: .medium) }
    public static var data: Font { .monaspace(size: size(12.5)) }
    public static var dataSmall: Font { .monaspace(size: size(11)) }
    /// A small figure under or beside content, e.g. a chart's axis times. Sentences use `note`.
    public static var caption: Font { .monaspace(size: size(11)) }
    /// The name heading a panel.
    public static var title: Font { .system(size: size(15), weight: .semibold) }
    public static var label: Font { .system(size: size(13), weight: .semibold) }
    public static var body: Font { .system(size: size(13)) }
    /// Names and labels in dense rows.
    public static var bodySmall: Font { .system(size: size(12)) }
    /// A short hint, description or sentence under or beside the content.
    public static var note: Font { .system(size: size(11)) }
    public static var sectionTitle: Font { .system(size: size(11), weight: .semibold) }
    /// Chips and buttons, which sit beside macOS's own controls.
    public static var control: Font { .system(size: size(12), weight: .medium) }

    /// The body font's metrics, for centering inline images on its letters at the current text size.
    public static var bodyFace: NSFont { .systemFont(ofSize: size(13)) }

    /// The AppKit faces of the monaspace roles, for figures Core Animation draws: the same family, size and weight, at
    /// the same text size, so a drawn figure measures as the role's text would.
    public static var readoutFace: NSFont { monaspaceFace(size(30), weight: .medium) }
    public static var dataFace: NSFont { monaspaceFace(size(12.5)) }
    public static var dataSmallFace: NSFont { monaspaceFace(size(11)) }
    public static var captionFace: NSFont { monaspaceFace(size(11)) }

    /// Monaspace Neon at `points` as given, not scaled, as for a figure in a menu, which macOS draws at its own size.
    public static func monaspaceFace(_ points: CGFloat, weight: NSFont.Weight = .regular) -> NSFont {
        let fallback = NSFont.monospacedSystemFont(ofSize: points, weight: weight)
        guard BruhsFonts.isAvailable else { return fallback }
        let descriptor = NSFontDescriptor(fontAttributes: [.family: BruhsFonts.Family.neon.rawValue, .traits: [NSFontDescriptor.TraitKey.weight: weight]])
        return NSFont(descriptor: descriptor, size: points) ?? fallback
    }
}
