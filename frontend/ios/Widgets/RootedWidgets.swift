//  Rooted Home Screen and Lock Screen widget.
//
//  NOT YET COMPILED. This file is the source for a Widget Extension target that has to be added in Xcode on a Mac:
//  see docs/WIDGET_SETUP.md. It shows today's check-in and water at a glance, and a tap opens the Quick log.
//  The app writes a small JSON summary into the shared App Group (RootedHeartPlugin.setWidgetData); this reads it.

import SwiftUI
import WidgetKit

struct RootedToday: Codable {
    var day: String = ""
    var checkedIn: Bool = false
    var waterMl: Double = 0
    var waterGoalMl: Double = 2000
    var next: String = ""
    var done: Int = 0
}

struct RootedEntry: TimelineEntry {
    let date: Date
    let today: RootedToday
}

struct RootedProvider: TimelineProvider {
    private func load() -> RootedToday {
        guard let json = UserDefaults(suiteName: "group.app.rooted.health")?.string(forKey: "today"),
              let data = json.data(using: .utf8),
              var today = try? JSONDecoder().decode(RootedToday.self, from: data) else { return RootedToday() }
        // Yesterday's summary shouldn't be shown as today's.
        let fmt = DateFormatter()
        fmt.locale = Locale(identifier: "en_US_POSIX")
        fmt.dateFormat = "yyyy-MM-dd"
        if today.day != fmt.string(from: Date()) { today = RootedToday(waterGoalMl: today.waterGoalMl) }
        return today
    }

    func placeholder(in context: Context) -> RootedEntry { RootedEntry(date: Date(), today: RootedToday(checkedIn: true, waterMl: 750, next: "Walk after lunch")) }
    func getSnapshot(in context: Context, completion: @escaping (RootedEntry) -> Void) { completion(RootedEntry(date: Date(), today: load())) }
    func getTimeline(in context: Context, completion: @escaping (Timeline<RootedEntry>) -> Void) {
        let next = Calendar.current.startOfDay(for: Date().addingTimeInterval(86_400))
        completion(Timeline(entries: [RootedEntry(date: Date(), today: load())], policy: .after(next)))
    }
}

struct RootedWidgetView: View {
    @Environment(\.widgetFamily) var family
    let entry: RootedEntry

    var body: some View {
        let t = entry.today
        let fraction = min(1, t.waterMl / max(1, t.waterGoalMl))
        VStack(alignment: .leading, spacing: 6) {
            Text("ROOTED").font(.caption2).fontWeight(.heavy).foregroundColor(.secondary)
            Text(t.checkedIn ? "Checked in today" : "How are you today?").font(.headline).lineLimit(2)
            if family != .systemSmall, !t.next.isEmpty {
                Text("Next: \(t.next)").font(.subheadline).foregroundColor(.secondary).lineLimit(1)
            }
            Spacer(minLength: 0)
            ProgressView(value: fraction).tint(.green)
            Text(String(format: "%.1f of %.1f L water", t.waterMl / 1000, t.waterGoalMl / 1000)).font(.caption).foregroundColor(.secondary)
        }
        .padding()
        .widgetURL(URL(string: "rooted://quick"))
    }
}

@main
struct RootedWidgets: Widget {
    var body: some WidgetConfiguration {
        StaticConfiguration(kind: "RootedToday", provider: RootedProvider()) { entry in
            RootedWidgetView(entry: entry)
        }
        .configurationDisplayName("Rooted today")
        .description("Your check-in and water at a glance. Tap to log in a few seconds.")
        .supportedFamilies([.systemSmall, .systemMedium])
    }
}
