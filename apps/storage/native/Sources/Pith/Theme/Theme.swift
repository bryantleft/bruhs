import AppKit
import Charts
import Observation
import PithCore
import SwiftUI
import UniformTypeIdentifiers

// Pith's own pieces of the bruhs theme: macOS owns the chrome (menu bar item, glass, toolbars,
// menus, alerts, Settings), bruhs owns the content. The tokens, the type roles and the shared
// pieces come from the BruhsTheme package (packages/swift), which BruhsTheme.swift re-exports.

/// The View menu's Bigger and Smaller Text. macOS has no Dynamic Type, so Pith scales its own type roles; the window
/// chrome, menus and alerts follow the system as they always do.
@MainActor @Observable final class TextSize {
    static let shared = TextSize()
    /// Steps either side of the default, as Mail and Notes offer. Past 1.4 the panel no longer fits under the menu bar.
    static let steps: [Double] = [0.85, 1, 1.15, 1.3, 1.4]
    private(set) var scale: Double

    private init() {
        let saved = UserDefaults.standard.double(forKey: Setting.textScale.rawValue)
        scale = Self.steps.contains(saved) ? saved : 1
    }

    var canGrow: Bool { scale < Self.steps[Self.steps.count - 1] }
    var canShrink: Bool { scale > Self.steps[0] }

    func step(_ direction: Int) {
        guard let index = Self.steps.firstIndex(of: scale) else { return reset() }
        set(Self.steps[min(Self.steps.count - 1, max(0, index + direction))])
    }

    func reset() { set(1) }

    private func set(_ value: Double) {
        scale = value
        UserDefaults.standard.set(value, for: .textScale)
    }

    /// A point size at the current scale.
    func size(_ points: CGFloat) -> CGFloat { (points * scale).rounded(.toNearestOrAwayFromZero) }
}

extension MemoryPressure {
    /// Never colour alone: pair with `symbol` and `label`.
    var tint: Color {
        switch self {
        case .normal: BruhsColor.statusNormal
        case .warning: BruhsColor.statusWarning
        case .critical: BruhsColor.statusCritical
        case .unknown: BruhsColor.textTertiary
        }
    }
}

/// Memory pressure as symbol, colour and word together, so it reads without colour. Paused, it says so in a neutral
/// tone: a stale reading must never look healthy.
struct StatusChip: View {
    let pressure: MemoryPressure
    var paused = false
    var body: some View {
        Label {
            Text(paused ? "Paused" : pressure.label).foregroundStyle(paused ? BruhsColor.textSecondary : BruhsColor.text)
        } icon: {
            Image(systemName: paused ? "pause.circle" : pressure.symbol).foregroundStyle(paused ? BruhsColor.textTertiary : pressure.tint)
        }
        .font(BruhsType.control)
        .help(paused ? "Monitoring is paused, so there's no current reading." : "Memory pressure: how easily macOS can meet memory demand. Cached files in RAM are useful, not a problem.")
        .accessibilityElement(children: .combine)
        .accessibilityLabel(paused ? "Memory pressure paused" : "Memory pressure \(pressure.label)")
    }
}

extension ThermalPressure {
    var symbol: String { self >= .critical ? "thermometer.high" : "thermometer.medium" }
    var tint: Color { self >= .critical ? BruhsColor.statusCritical : self >= .serious ? BruhsColor.statusWarning : BruhsColor.textTertiary }
}

/// Shown only while macOS slows the Mac to cool it: symbol, colour and word, like memory pressure.
struct ThermalChip: View {
    let thermal: ThermalPressure
    var body: some View {
        Label {
            Text(thermal.label).foregroundStyle(BruhsColor.text)
        } icon: {
            Image(systemName: thermal.symbol).foregroundStyle(thermal.tint)
        }
        .font(BruhsType.control)
        .help("The Mac is \(thermal.label.lowercased()), so macOS is slowing it down to cool it. Apps run slower until it cools.")
        .accessibilityElement(children: .combine)
        .accessibilityLabel("Thermal state \(thermal.label)")
    }
}

/// Low Power Mode is on, which slows the Mac on purpose.
struct LowPowerChip: View {
    var body: some View {
        Label("Low Power", systemImage: "leaf")
            .font(BruhsType.control)
            .foregroundStyle(BruhsColor.textSecondary)
            .help("Low Power Mode is on, so macOS runs the Mac slower to save energy.")
            .accessibilityLabel("Low Power Mode on")
    }
}

/// A figure led by its name, as in "Peak 40%": the name in the tertiary tone, the value in data type. Several sit in a
/// row with space between them rather than a separator character.
struct LabeledFigure: View {
    let label: String
    let value: String
    /// A measured value crossfades when its text changes; nil keeps a statistic still.
    var amount: Double? = nil
    var animates = true
    var duration = ReadingMotion.standard

    var body: some View {
        HStack(alignment: .firstTextBaseline, spacing: 4) {
            Text(label).font(BruhsType.note).foregroundStyle(BruhsColor.textTertiary)
            if amount != nil {
                FlowText(value, face: BruhsType.captionFace, color: BruhsNSColor.textSecondary, animates: animates, duration: duration)
            } else {
                Text(verbatim: value).font(BruhsType.caption).foregroundStyle(BruhsColor.textSecondary)
            }
        }
        .lineLimit(1)
        .fixedSize()
        .accessibilityElement(children: .combine)
    }
}

/// Marks a process macOS won't let Pith read. Its figures are left empty, so this says why once per row.
struct ProtectedMark: View {
    var body: some View {
        Image(systemName: "lock.fill")
            .font(.system(size: 9, weight: .semibold))
            .foregroundStyle(BruhsColor.textTertiary)
            .help("Protected by macOS, so Pith can't read its CPU, memory or disk activity")
            .accessibilityLabel("Protected by macOS")
    }
}

/// The app's icons, every one drawn by macOS: Pith shows icons of real things on this Mac and bundles none of Apple's
/// art (native/README.md).
enum Icons {
    /// This Mac's known places, found once.
    static let places = KnownPlaces.current()
    /// One store, so every view and the disk map share each drawing.
    static let store = IconStore(renderer: SystemIconRenderer(places: places, symbolColor: BruhsNSColor.textSecondary))

    /// Makes the store off the main thread before the first icon needs it, since finding the places asks
    /// LaunchServices for a few apps.
    static func prepare() {
        Task.detached(priority: .utility) { _ = store }
    }
}

/// App icons by executable path, by the rule the Disk tab's app icons follow (`KnownPlaces.appIconSource`). An app on
/// the startup disk, outside the locations macOS guards, gets its own icon, the icon store's `item` key for the bundle;
/// any other app the generic application icon, running or not; anything else the generic executable icon, so
/// command-line tools and daemons still have a consistent mark. Activity shows NSWorkspace's image as it is: it draws
/// itself in each row's appearance. File lookups run in the background, with a generic icon while they finish, so a slow
/// macOS icon lookup cannot stop the live readings. The path rule is checked at every use, as the disks can change.
@MainActor @Observable final class AppIconCache {
    static let shared = AppIconCache()
    /// File icons can block inside macOS. A dedicated queue keeps them out of Swift's sampler executor too.
    private static let lookupQueue = DispatchQueue(label: "app.bruhs.pith.activity-icons", qos: .utility)
    private var icons: [IconKey: NSImage] = [:]
    @ObservationIgnored private var loading: [IconKey: Task<NSImage?, Never>] = [:]
    @ObservationIgnored private let lookup: @Sendable (IconKey) -> NSImage?
    @ObservationIgnored private lazy var executable = NSWorkspace.shared.icon(for: .unixExecutable)
    @ObservationIgnored private lazy var application = NSWorkspace.shared.icon(for: .applicationBundle)

    init(lookup: @escaping @Sendable (IconKey) -> NSImage? = { SystemIconRenderer.image(for: $0) }) {
        self.lookup = lookup
    }

    func icon(for path: String) -> NSImage {
        switch Icons.places.appIconSource(for: path) {
        case .executable: return executable
        case .application: return application
        case .bundle(let bundle):
            let key = IconKey.item(bundle)
            if let cached = icons[key] { return cached }
            if loading[key] == nil {
                let lookup = lookup
                let task = Task<NSImage?, Never> {
                    await withCheckedContinuation { continuation in
                        Self.lookupQueue.async { continuation.resume(returning: lookup(key)) }
                    }
                }
                loading[key] = task
                Task { [weak self] in
                    let image = await task.value
                    guard let self else { return }
                    icons[key] = image ?? application
                    loading[key] = nil
                }
            }
            return application
        }
    }

    /// Native cells wait without blocking layout, and check their represented path before applying the result.
    func loadedIcon(for path: String) async -> NSImage {
        let immediate = icon(for: path)
        guard case .bundle(let bundle) = Icons.places.appIconSource(for: path),
              let task = loading[.item(bundle)] else { return immediate }
        let image = await task.value
        // A mount can change while an icon loads. Apply the same path policy before showing the result.
        guard Icons.places.appIconSource(for: path) == .bundle(bundle) else { return icon(for: path) }
        return image ?? application
    }
}

extension IconAppearance {
    /// The light or dark half of a SwiftUI view's colour scheme, which its icons are drawn in.
    init(_ colorScheme: ColorScheme) {
        self = colorScheme == .dark ? .dark : .light
    }
}

/// A map item's or place's icon as macOS draws it, which the icon store renders for this view's appearance and
/// display: switching between light and dark draws it again. It's decorative, since the name beside it says what it is.
struct SystemIconView: View {
    let key: IconKey
    var size: CGFloat = 16
    @Environment(\.colorScheme) private var colorScheme
    @Environment(\.displayScale) private var displayScale
    /// The last icon shown. It stays while the same icon draws for another appearance, so it doesn't blink.
    @State private var shown: (key: IconKey, icon: RenderedIcon)?

    private var request: IconRequest {
        IconRequest(key, size: IconSize(points: size, scale: displayScale), appearance: IconAppearance(colorScheme))
    }

    var body: some View {
        let request = request
        let icon = Icons.store.cachedIcon(for: request) ?? shown.flatMap { $0.key == key ? $0.icon : nil }
        ZStack {
            if let icon {
                Image(decorative: icon.image, scale: CGFloat(icon.size.scale)).resizable().interpolation(.high)
            }
        }
        .frame(width: size, height: size)
        .accessibilityHidden(true)
        .task(id: request) {
            if let icon = await Icons.store.icon(for: request) { shown = (request.key, icon) }
        }
    }
}

struct AppIconView: View {
    let executable: String
    var size: CGFloat = 16
    var body: some View {
        Image(nsImage: AppIconCache.shared.icon(for: executable))
            .resizable()
            .interpolation(.high)
            .frame(width: size, height: size)
            .accessibilityHidden(true)
    }
}

/// A glanceable 0–100% trend over the session window: fixed axes, no labels, gaps stay gaps.
struct MiniTrend: View {
    struct Point: Identifiable {
        let time: Double
        let value: Double
        let segment: Int
        var id: Double { time }
    }

    let points: [Point]
    let window: ClosedRange<Double>
    var height: CGFloat = 56
    var tint: Color = BruhsColor.accent
    var fill: Color = BruhsColor.chartFill
    /// A ranked range to shade, as the Activity chart does, so figures for it read against the right stretch.
    var highlight: ClosedRange<Double>?
    var label: String

    /// Splits samples into segments wherever a gap is longer than `maxGap` seconds.
    static func points(_ samples: [(time: Double, value: Double?)], maxGap: Double) -> [Point] {
        var result: [Point] = []
        var segment = 0
        var previous: Double?
        for sample in samples {
            guard let value = sample.value else { previous = nil; continue }
            if let previous, sample.time - previous > maxGap { segment += 1 } else if previous == nil, !result.isEmpty { segment += 1 }
            result.append(Point(time: sample.time, value: min(100, max(0, value)), segment: segment))
            previous = sample.time
        }
        return result
    }

    var body: some View {
        Chart {
            // Conditionals inside a Chart builder need macOS 27's conformances, so the optional mark is a 0- or 1-element ForEach.
            ForEach(highlight.map { [$0] } ?? [], id: \.self) { range in
                RectangleMark(xStart: .value("Start", range.lowerBound), xEnd: .value("End", range.upperBound))
                    .foregroundStyle(BruhsColor.selection)
            }
            // The baseline spans the whole window, so a young session's first samples read as the latest
            // stretch of the timeline rather than a stray mark.
            RuleMark(y: .value("Zero", 0))
                .foregroundStyle(BruhsColor.hairline)
                .lineStyle(StrokeStyle(lineWidth: 1))
            ForEach(points) { point in
                AreaMark(x: .value("Time", point.time), yStart: .value("Zero", 0), yEnd: .value("Value", point.value), series: .value("Segment", point.segment))
                    .foregroundStyle(fill)
                LineMark(x: .value("Time", point.time), y: .value("Value", point.value), series: .value("Segment", point.segment))
                    .foregroundStyle(tint)
                    .lineStyle(StrokeStyle(lineWidth: 1.5, lineJoin: .round))
            }
        }
        .chartXScale(domain: window)
        .chartYScale(domain: 0...100)
        .chartXAxis(.hidden)
        .chartYAxis(.hidden)
        .frame(height: height)
        .transaction { $0.animation = nil }
        .accessibilityLabel(label)
    }
}

/// Used-versus-total capacity, e.g. the startup disk.
struct CapacityBar: View {
    let used: Double
    var body: some View {
        GeometryReader { proxy in
            ZStack(alignment: .leading) {
                Capsule().fill(BruhsColor.hairline)
                Capsule().fill(BruhsColor.textTertiary).frame(width: proxy.size.width * min(1, max(0, used)))
            }
        }
        .frame(height: 6)
        .accessibilityHidden(true)
    }
}
