import AppKit
import SwiftUI

/// A decorative placeholder. The containing view supplies the real loading message once, outside these shapes.
struct BruhsSkeleton: View {
    var width: CGFloat?
    var height: CGFloat = 12
    var radius: CGFloat = 3
    @Environment(\.accessibilityReduceMotion) private var reduceMotion

    var body: some View {
        SkeletonSurface(radius: radius, animates: !reduceMotion)
            .frame(width: width, height: height)
            .allowsHitTesting(false)
            .accessibilityHidden(true)
    }
}

private struct SkeletonSurface: NSViewRepresentable {
    let radius: CGFloat
    let animates: Bool

    func makeNSView(context: Context) -> SkeletonView { SkeletonView(radius: radius, animates: animates) }
    func updateNSView(_ view: SkeletonView, context: Context) { view.setAnimates(animates) }
}

/// Core Animation fades the highlight without waking SwiftUI for every frame of a long disk scan.
final class SkeletonView: NSView {
    private let highlight = CALayer()
    private var animates: Bool
    private static let epoch = CACurrentMediaTime()
    static let pulseKey = "skeleton-pulse"

    init(radius: CGFloat, animates: Bool) {
        self.animates = animates
        super.init(frame: .zero)
        wantsLayer = true
        layer?.cornerRadius = radius
        layer?.masksToBounds = true
        highlight.name = "Skeleton highlight"
        layer?.addSublayer(highlight)
        setAccessibilityElement(false)
        paint()
    }

    required init?(coder: NSCoder) { fatalError("SkeletonView is created in code") }

    override func layout() {
        super.layout()
        CATransaction.begin()
        CATransaction.setDisableActions(true)
        highlight.frame = bounds
        CATransaction.commit()
    }

    override func viewDidMoveToWindow() {
        super.viewDidMoveToWindow()
        updatePulse()
    }

    override func viewDidChangeEffectiveAppearance() {
        super.viewDidChangeEffectiveAppearance()
        paint()
    }

    func setAnimates(_ value: Bool) {
        guard value != animates else { return }
        animates = value
        updatePulse()
    }

    private func paint() {
        CATransaction.begin()
        CATransaction.setDisableActions(true)
        effectiveAppearance.performAsCurrentDrawingAppearance {
            layer?.backgroundColor = BruhsNSColor.hairline.cgColor
            highlight.backgroundColor = BruhsNSColor.hairline.cgColor
        }
        CATransaction.commit()
    }

    private func updatePulse() {
        highlight.removeAnimation(forKey: Self.pulseKey)
        guard animates, window != nil else { return }
        let pulse = CABasicAnimation(keyPath: "opacity")
        pulse.fromValue = 0.15
        pulse.toValue = 0.85
        // A slow breath signals an indeterminate wait without a moving sheen across a large map.
        pulse.duration = 1
        pulse.autoreverses = true
        pulse.repeatCount = .infinity
        pulse.timingFunction = CAMediaTimingFunction(name: .easeInEaseOut)
        pulse.beginTime = highlight.convertTime(Self.epoch, from: nil)
        highlight.add(pulse, forKey: Self.pulseKey)
    }
}
