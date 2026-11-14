import SwiftUI

struct DiskMapSkeleton: View {
    let title: String
    var detail: String?

    var body: some View {
        VStack(alignment: .leading, spacing: 16) {
            VStack(alignment: .leading, spacing: 4) {
                Text(title).font(BruhsType.label).foregroundStyle(BruhsColor.text)
                if let detail {
                    Text(detail).font(BruhsType.note).foregroundStyle(BruhsColor.textSecondary)
                }
            }
            .layoutPriority(1)
            .accessibilityElement(children: .combine)
            HStack(alignment: .top, spacing: 20) {
                GeometryReader { proxy in
                    ForEach(Array(tiles.enumerated()), id: \.offset) { _, tile in
                        BruhsSkeleton(height: max(0, proxy.size.height * tile.height - 3), radius: 4)
                            .frame(width: max(0, proxy.size.width * tile.width - 3))
                            .position(x: proxy.size.width * tile.midX, y: proxy.size.height * tile.midY)
                    }
                }
                VStack(alignment: .leading, spacing: 20) {
                    sidebarSection(headingWidth: 76, rows: 5)
                    sidebarSection(headingWidth: 100, rows: 4)
                }
                .frame(width: 272)
            }
            .accessibilityHidden(true)
        }
        .padding(16)
        .frame(maxWidth: .infinity, maxHeight: .infinity, alignment: .topLeading)
        .accessibilityIdentifier("disk-map-loading")
    }

    private func sidebarSection(headingWidth: CGFloat, rows: Int) -> some View {
        VStack(alignment: .leading, spacing: 14) {
            BruhsSkeleton(width: headingWidth, height: 10)
            ForEach(0..<rows, id: \.self) { row in
                HStack(spacing: 8) {
                    BruhsSkeleton(width: 16, height: 16, radius: 4)
                    BruhsSkeleton(width: [112.0, 144, 88, 124, 104][row], height: 10)
                    Spacer(minLength: 8)
                    BruhsSkeleton(width: 40, height: 10)
                }
            }
        }
    }

    private let tiles: [CGRect] = [
        CGRect(x: 0, y: 0, width: 0.57, height: 0.62),
        CGRect(x: 0, y: 0.62, width: 0.34, height: 0.38),
        CGRect(x: 0.34, y: 0.62, width: 0.23, height: 0.38),
        CGRect(x: 0.57, y: 0, width: 0.43, height: 0.35),
        CGRect(x: 0.57, y: 0.35, width: 0.25, height: 0.4),
        CGRect(x: 0.82, y: 0.35, width: 0.18, height: 0.22),
        CGRect(x: 0.82, y: 0.57, width: 0.18, height: 0.18),
        CGRect(x: 0.57, y: 0.75, width: 0.43, height: 0.25),
    ]
}

struct CleanupSkeleton: View {
    var body: some View {
        VStack(alignment: .leading, spacing: 16) {
            VStack(alignment: .leading, spacing: 4) {
                Text("Looking for cleanup opportunities…").font(BruhsType.label).foregroundStyle(BruhsColor.text)
                Text("Reading metadata only. Your files stay in place.")
                    .font(BruhsType.note).foregroundStyle(BruhsColor.textSecondary)
            }
            .accessibilityElement(children: .combine)
            ScrollView {
                VStack(spacing: 0) {
                    ForEach([180.0, 132, 208], id: \.self) { width in
                        HStack(alignment: .top, spacing: 12) {
                            BruhsSkeleton(width: 14, height: 14)
                            VStack(alignment: .leading, spacing: 10) {
                                HStack {
                                    BruhsSkeleton(width: width, height: 13)
                                    Spacer()
                                    BruhsSkeleton(width: 64, height: 12)
                                }
                                BruhsSkeleton(width: width + 144, height: 9)
                                BruhsSkeleton(width: width + 72, height: 10)
                            }
                        }
                        .padding(.vertical, 18)
                        Divider().overlay(BruhsColor.hairline)
                    }
                }
            }
            .allowsHitTesting(false)
            .accessibilityHidden(true)
        }
        .padding(16)
        .frame(maxWidth: .infinity, maxHeight: .infinity, alignment: .topLeading)
        .accessibilityIdentifier("cleanup-loading")
    }
}

struct LoadingStatus: View {
    let title: String

    var body: some View {
        HStack(spacing: 10) {
            BruhsSkeleton(width: 64, height: 10)
            Text(title).font(BruhsType.body).foregroundStyle(BruhsColor.textSecondary)
                .fixedSize(horizontal: false, vertical: true)
        }
        .accessibilityElement(children: .combine)
    }
}
