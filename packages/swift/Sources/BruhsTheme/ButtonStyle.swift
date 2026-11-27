import SwiftUI

/// The Bruhs button tones for an app's content. Toolbars and menus keep standard controls.
public struct BruhsButtonStyle: ButtonStyle {
    public enum Tone: Sendable { case soft, ghost, softDanger }
    var tone: Tone
    /// The room around the label: the theme's own, or less where buttons sit side by side.
    var padding: EdgeInsets
    @Environment(\.isEnabled) private var isEnabled
    @State private var hovering = false

    public init(tone: Tone = .soft, padding: EdgeInsets = EdgeInsets(top: 5, leading: 10, bottom: 5, trailing: 10)) {
        self.tone = tone
        self.padding = padding
    }

    public func makeBody(configuration: Configuration) -> some View {
        configuration.label
            .font(BruhsType.control)
            .padding(padding)
            .foregroundStyle(foreground)
            .background(background(pressed: configuration.isPressed), in: RoundedRectangle(cornerRadius: BruhsRadius.grape, style: .continuous))
            .contentShape(RoundedRectangle(cornerRadius: BruhsRadius.grape, style: .continuous))
            .opacity(isEnabled ? 1 : 0.5)
            .onHover { hovering = $0 }
    }

    private var foreground: Color {
        switch tone {
        case .soft: BruhsColor.accentSoftText
        case .ghost: BruhsColor.text
        case .softDanger: BruhsColor.dangerSoftText
        }
    }

    private func background(pressed: Bool) -> Color {
        let lift = pressed ? 0.12 : hovering && isEnabled ? 0.06 : 0
        switch tone {
        case .soft: return BruhsColor.accentSoft.opacity(1 + lift * 4)
        case .softDanger: return BruhsColor.dangerSoft.opacity(1 + lift * 4)
        case .ghost: return BruhsColor.text.opacity(lift)
        }
    }
}

extension ButtonStyle where Self == BruhsButtonStyle {
    public static var bruhsSoft: BruhsButtonStyle { BruhsButtonStyle(tone: .soft) }
    public static var bruhsGhost: BruhsButtonStyle { BruhsButtonStyle(tone: .ghost) }
    public static var bruhsSoftDanger: BruhsButtonStyle { BruhsButtonStyle(tone: .softDanger) }
}
