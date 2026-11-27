import SwiftUI

/// A short tag in a rounded box: a kind, a version or a count. It's the web theme's soft badge in its neutral tone, so a
/// category reads as its own element instead of text joined by a separator.
public struct BruhsBadge: View {
    let text: String
    /// Set counts and versions in Monaspace, like other data.
    var isData: Bool

    public init(text: String, isData: Bool = false) {
        self.text = text
        self.isData = isData
    }

    public var body: some View {
        Text(verbatim: text)
            .font(isData ? BruhsType.dataSmall : BruhsType.note)
            .foregroundStyle(BruhsColor.textSecondary)
            .lineLimit(1)
            .fixedSize()
            .padding(.horizontal, 6)
            .padding(.vertical, 2)
            .background(BruhsColor.text.opacity(0.06), in: RoundedRectangle(cornerRadius: BruhsRadius.grape, style: .continuous))
            .overlay(RoundedRectangle(cornerRadius: BruhsRadius.grape, style: .continuous).strokeBorder(BruhsColor.hairline, lineWidth: 1))
    }
}
