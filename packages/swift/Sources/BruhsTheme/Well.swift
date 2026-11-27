import SwiftUI

extension View {
    /// A recessed content surface: one tone step plus a hairline ring, never a shadow.
    public func bruhsWell(radius: CGFloat = BruhsRadius.lychee) -> some View {
        background(BruhsColor.well, in: RoundedRectangle(cornerRadius: radius, style: .continuous))
            .overlay(RoundedRectangle(cornerRadius: radius, style: .continuous).strokeBorder(BruhsColor.hairline, lineWidth: 1))
    }
}
