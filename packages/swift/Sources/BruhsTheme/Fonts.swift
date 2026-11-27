import AppKit
import CoreText
import SwiftUI

/// Monaspace for an app's numbers and data. An app ships the theme's font files and names the folder they are in, which
/// registers them for this process so SwiftUI and AppKit can use them by family name.
public enum BruhsFonts {
    public enum Family: String, Sendable {
        case neon = "Monaspace Neon Var"
        case argon = "Monaspace Argon Var"
        case krypton = "Monaspace Krypton Var"
    }

    @MainActor public private(set) static var isAvailable = false

    /// Registers every Monaspace `woff2` in `folder`, once. Without the files, data falls back to the system's
    /// monospaced font, and `isAvailable` says so.
    @MainActor public static func register(folder: URL?) {
        guard !isAvailable else { return }
        let files = folder.flatMap { try? FileManager.default.contentsOfDirectory(at: $0, includingPropertiesForKeys: nil) } ?? []
        for url in files where url.pathExtension == "woff2" && url.lastPathComponent.hasPrefix("Monaspace") {
            var error: Unmanaged<CFError>?
            if !CTFontManagerRegisterFontsForURL(url as CFURL, .process, &error), let error = error?.takeRetainedValue() {
                NSLog("BruhsTheme: could not register \(url.lastPathComponent): \(error.localizedDescription)")
            }
        }
        isAvailable = NSFont(name: "MonaspaceNeonVar-Regular", size: 12) != nil
        if !isAvailable {
            NSLog("BruhsTheme: Monaspace is not in \(folder?.path ?? "the folder given"), so data falls back to the system monospaced font.")
        }
    }
}

extension Font {
    @MainActor public static func monaspace(_ family: BruhsFonts.Family = .neon, size: CGFloat, weight: Font.Weight = .regular) -> Font {
        BruhsFonts.isAvailable
            ? .custom(family.rawValue, size: size).weight(weight)
            : .system(size: size, weight: weight, design: .monospaced)
    }
}
