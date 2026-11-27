import AppKit
import SwiftUI

/// Details beside the content, in a rounded card on `surface` with a hairline ring. The caller insets it from the
/// window's edges and the toolbar, so toolbar items never sit on it. The user resizes it by dragging its leading edge
/// and closes it with the button in its corner. It stands in for SwiftUI's inspector, which macOS 26 draws as a glass
/// panel joined to the window's edge, with one rounded corner that shows as a notch against the canvas.
public struct BruhsSidePanel<Content: View>: View {
    @Binding var width: Double
    let widths: ClosedRange<Double>
    let close: () -> Void
    var content: Content
    @State private var dragStart: Double?
    /// Whether this panel pushed the resize cursor, so it pops exactly once: on leaving the edge, when a drag that
    /// left the edge ends, or when the panel goes away mid-hover.
    @State private var cursorPushed = false
    @State private var hoveringEdge = false

    public init(width: Binding<Double>, widths: ClosedRange<Double>, close: @escaping () -> Void, @ViewBuilder content: () -> Content) {
        _width = width
        self.widths = widths
        self.close = close
        self.content = content()
    }

    private var shape: RoundedRectangle { RoundedRectangle(cornerRadius: BruhsRadius.lychee, style: .continuous) }

    public var body: some View {
        content
            .frame(width: min(widths.upperBound, max(widths.lowerBound, width)))
            .frame(maxHeight: .infinity)
            .background(BruhsColor.surface, in: shape)
            .clipShape(shape)
            .overlay(shape.strokeBorder(BruhsColor.hairline, lineWidth: 1).accessibilityHidden(true))
            .overlay(alignment: .topTrailing) {
                Button(action: close) { Image(systemName: "xmark") }
                    .buttonStyle(.bruhsGhost)
                    .padding(8)
                    .help("Close (Escape)")
                    .accessibilityLabel("Close")
            }
            .overlay(alignment: .leading) {
                // A wider target than the edge, centred on it. Global coordinates, because the edge moves while dragging.
                Color.clear
                    .frame(width: 9)
                    .contentShape(Rectangle())
                    .offset(x: -5)
                    .onHover { inside in
                        hoveringEdge = inside
                        if inside { pushCursor() } else if dragStart == nil { popCursor() }
                    }
                    .gesture(DragGesture(minimumDistance: 1, coordinateSpace: .global)
                        .onChanged { drag in
                            let start = dragStart ?? width
                            dragStart = start
                            width = min(widths.upperBound, max(widths.lowerBound, start - drag.translation.width))
                        }
                        .onEnded { _ in
                            dragStart = nil
                            if !hoveringEdge { popCursor() }
                        })
                    .onDisappear { popCursor() }
                    .accessibilityHidden(true)
            }
    }
}

extension BruhsSidePanel {
    private func pushCursor() {
        guard !cursorPushed else { return }
        NSCursor.resizeLeftRight.push()
        cursorPushed = true
    }

    private func popCursor() {
        guard cursorPushed else { return }
        NSCursor.pop()
        cursorPushed = false
    }
}
