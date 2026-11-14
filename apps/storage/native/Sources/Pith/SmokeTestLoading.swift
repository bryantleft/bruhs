import AppKit
import PithCore
import SwiftUI

extension AppDelegate {
    func captureLoadingStates(_ fixture: LocalToolsFixture, scale: Double, look: String, appearance: NSAppearance.Name, folder: URL) async throws {
        let suffix = "\(Int(scale * 100))-\(look)"
        for width in [820.0, 1180.0] {
            let loadingDisk = DiskModel()
            loadingDisk.isScanning = true
            _ = try await captureUI(DiskView(model: loadingDisk, visible: true, webCreated: { _ in }),
                                    name: "disk-loading-\(Int(width))-\(suffix)", size: NSSize(width: width, height: 500), appearance: appearance, folder: folder)
        }
        let waiting = DiskMapSkeleton(title: "Mapping the startup disk", detail: "macOS is asking whether Pith may read some folders. Pith maps the rest meanwhile, and adds those once you answer.")
        _ = try await captureUI(waiting, name: "disk-loading-waiting-\(suffix)",
                                size: NSSize(width: 820, height: 440), appearance: appearance, folder: folder)
        let inspecting = CleanupModel()
        inspecting.root = fixture.root
        inspecting.inspection = .running
        _ = try await captureUI(CleanupView(disk: fixture.disk, model: inspecting, root: fixture.root, close: {}),
                                name: "cleanup-loading-\(suffix)", size: NSSize(width: 760, height: 600), appearance: appearance, folder: folder)
        let measuring = CleanupModel()
        measuring.root = fixture.root
        measuring.inspection = .ready(fixture.report)
        measuring.selected = Set(fixture.report.candidates.map(\.path))
        measuring.estimate = .running
        _ = try await captureUI(CleanupView(disk: fixture.disk, model: measuring, root: fixture.root, close: {}),
                                name: "cleanup-measuring-\(suffix)", size: NSSize(width: 760, height: 600), appearance: appearance, folder: folder)
        let pending = Updates(version: "0.0.1")
        _ = pending.flow.checking()
        _ = try await captureUI(UpdateView(updates: pending, close: {}), name: "update-checking-\(suffix)", size: nil, appearance: appearance, folder: folder)
        _ = pending.flow.found(UpdateOffer(version: "0.0.2"), userInitiated: true)
        pending.flow.downloadStarted()
        for knownSize in [false, true] {
            if knownSize { pending.flow.expect(1_000); pending.flow.received(400) }
            _ = try await captureUI(UpdateView(updates: pending, close: {}), name: "update-download-\(knownSize ? "measured" : "unknown")-\(suffix)",
                                    size: nil, appearance: appearance, folder: folder)
        }
        pending.flow.installing()
        _ = try await captureUI(UpdateView(updates: pending, close: {}), name: "update-installing-\(suffix)", size: nil, appearance: appearance, folder: folder)
    }

    func checkSkeletonMotion() async -> [String: Bool] {
        let shape = SkeletonView(radius: 3, animates: true)
        let window = NSWindow(contentRect: NSRect(x: -8000, y: -8000, width: 200, height: 40), styleMask: [.borderless], backing: .buffered, defer: false)
        window.isReleasedWhenClosed = false
        window.contentView = shape
        window.orderFrontRegardless()
        defer { window.orderOut(nil); window.contentView = nil }
        let pulses = await eventually {
            shape.layer?.sublayers?.first?.animation(forKey: SkeletonView.pulseKey) != nil
        }
        shape.setAnimates(false)
        let stops = await eventually {
            shape.layer?.sublayers?.first?.animationKeys()?.isEmpty != false
        }
        shape.setAnimates(true)
        let resumes = await eventually {
            shape.layer?.sublayers?.first?.animation(forKey: SkeletonView.pulseKey) != nil
        }
        window.contentView = nil
        let detaches = shape.layer?.sublayers?.first?.animationKeys()?.isEmpty != false
        return ["skeleton_pulses_in_render_server": pulses, "skeleton_stops_for_reduce_motion": stops,
                "skeleton_resumes_after_reduce_motion": resumes, "skeleton_stops_when_removed": detaches]
    }
}
