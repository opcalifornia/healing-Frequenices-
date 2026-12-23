import Foundation
import Capacitor
import HealthKit
import WatchConnectivity
import WidgetKit

/// Bridges the Rooted web app to the Rooted Apple Watch app.
///
/// Web -> watch: start or stop a breathing workout on the watch, and send a haptic cue for each breath phase.
/// Watch -> web: a "heartSample" event with the live heart rate (beats per minute) and a "watchState" event.
///
/// Heart rate comes from a workout session running on the watch (HKWorkoutSession), which is the only way to get
/// readings every few seconds. Health data stays on the devices; nothing here uploads anything.
@objc(RootedHeartPlugin)
public class RootedHeartPlugin: CAPPlugin, CAPBridgedPlugin, WCSessionDelegate {
    public let identifier = "RootedHeartPlugin"
    public let jsName = "RootedHeart"
    public let pluginMethods: [CAPPluginMethod] = [
        CAPPluginMethod(name: "status", returnType: CAPPluginReturnPromise),
        CAPPluginMethod(name: "requestAuthorization", returnType: CAPPluginReturnPromise),
        CAPPluginMethod(name: "startWatchSession", returnType: CAPPluginReturnPromise),
        CAPPluginMethod(name: "stopWatchSession", returnType: CAPPluginReturnPromise),
        CAPPluginMethod(name: "cue", returnType: CAPPluginReturnPromise),
        CAPPluginMethod(name: "requestHealthRead", returnType: CAPPluginReturnPromise),
        CAPPluginMethod(name: "readDailyHealth", returnType: CAPPluginReturnPromise),
        CAPPluginMethod(name: "setWidgetData", returnType: CAPPluginReturnPromise)
    ]

    private let health = HKHealthStore()
    private var wc: WCSession? { WCSession.isSupported() ? WCSession.default : nil }

    override public func load() {
        NotificationCenter.default.addObserver(self, selector: #selector(handleOpenUrl(_:)), name: .capacitorOpenURL, object: nil)
        guard let s = wc else { return }
        s.delegate = self
        s.activate()
    }

    // MARK: Daily health summary (sleep, steps, resting heart rate, HRV, exercise minutes)

    /// Read-only. Rooted never writes these and never sends them off the phone.
    private var dailyTypes: Set<HKObjectType> {
        var t = Set<HKObjectType>()
        let ids: [HKQuantityTypeIdentifier] = [.stepCount, .restingHeartRate, .heartRateVariabilitySDNN, .appleExerciseTime]
        for id in ids { if let q = HKQuantityType.quantityType(forIdentifier: id) { t.insert(q) } }
        if let sleep = HKObjectType.categoryType(forIdentifier: .sleepAnalysis) { t.insert(sleep) }
        return t
    }

    @objc func requestHealthRead(_ call: CAPPluginCall) {
        guard HKHealthStore.isHealthDataAvailable() else {
            call.reject("Health data isn't available on this device.")
            return
        }
        health.requestAuthorization(toShare: nil, read: dailyTypes) { granted, error in
            if let error = error { call.reject(error.localizedDescription) } else { call.resolve(["granted": granted]) }
        }
    }

    /// Resolves { days: { "2026-03-01": { steps, sleepHours, restingHr, hrv, exerciseMin } } } for the last `days` days.
    @objc func readDailyHealth(_ call: CAPPluginCall) {
        guard HKHealthStore.isHealthDataAvailable() else {
            call.reject("Health data isn't available on this device.")
            return
        }
        let count = max(1, min(730, call.getInt("days") ?? 30))
        let cal = Calendar.current
        let end = Date()
        guard let start = cal.date(byAdding: .day, value: -count, to: cal.startOfDay(for: end)) else {
            call.reject("Couldn't work out the dates.")
            return
        }
        let fmt = DateFormatter()
        fmt.calendar = Calendar(identifier: .gregorian)
        fmt.locale = Locale(identifier: "en_US_POSIX")
        fmt.dateFormat = "yyyy-MM-dd"

        var out: [String: [String: Double]] = [:]
        let lock = NSLock()
        let group = DispatchGroup()
        func put(_ day: String, _ key: String, _ value: Double) {
            lock.lock(); out[day, default: [:]][key] = value; lock.unlock()
        }
        let range = HKQuery.predicateForSamples(withStart: start, end: end, options: [])

        func daily(_ id: HKQuantityTypeIdentifier, _ unit: HKUnit, sum: Bool, _ key: String) {
            guard let type = HKQuantityType.quantityType(forIdentifier: id) else { return }
            group.enter()
            let query = HKStatisticsCollectionQuery(quantityType: type, quantitySamplePredicate: range, options: sum ? .cumulativeSum : .discreteAverage, anchorDate: start, intervalComponents: DateComponents(day: 1))
            query.initialResultsHandler = { _, results, _ in
                results?.enumerateStatistics(from: start, to: end) { stats, _ in
                    let quantity = sum ? stats.sumQuantity() : stats.averageQuantity()
                    if let v = quantity?.doubleValue(for: unit), v > 0 { put(fmt.string(from: stats.startDate), key, (v * 10).rounded() / 10) }
                }
                group.leave()
            }
            health.execute(query)
        }
        daily(.stepCount, .count(), sum: true, "steps")
        daily(.appleExerciseTime, .minute(), sum: true, "exerciseMin")
        daily(.restingHeartRate, HKUnit.count().unitDivided(by: .minute()), sum: false, "restingHr")
        daily(.heartRateVariabilitySDNN, HKUnit.secondUnit(with: .milli), sum: false, "hrv")

        if let sleepType = HKObjectType.categoryType(forIdentifier: .sleepAnalysis) {
            group.enter()
            let query = HKSampleQuery(sampleType: sleepType, predicate: range, limit: HKObjectQueryNoLimit, sortDescriptors: nil) { _, samples, _ in
                // day -> source -> hours, so a phone and a watch tracking the same night aren't added together.
                var asleep: [String: [String: Double]] = [:]
                var inBed: [String: [String: Double]] = [:]
                for case let s as HKCategorySample in samples ?? [] {
                    // 0 = in bed, 2 = awake; 1, 3, 4 and 5 are the asleep stages.
                    if s.value == 2 { continue }
                    let hours = s.endDate.timeIntervalSince(s.startDate) / 3600
                    if hours <= 0 || hours > 24 { continue }
                    // A stretch that starts before 6pm counts toward that day; later ones count toward the next morning.
                    let day = fmt.string(from: s.startDate.addingTimeInterval(6 * 3600))
                    let source = s.sourceRevision.source.bundleIdentifier
                    if s.value == 0 { inBed[day, default: [:]][source, default: 0] += hours } else { asleep[day, default: [:]][source, default: 0] += hours }
                }
                for (day, bySource) in inBed where asleep[day] == nil { asleep[day] = bySource }
                for (day, bySource) in asleep {
                    if let best = bySource.values.max(), best >= 0.5, best <= 18 { put(day, "sleepHours", (best * 10).rounded() / 10) }
                }
                group.leave()
            }
            health.execute(query)
        }
        group.notify(queue: .main) { call.resolve(["days": out]) }
    }

    // MARK: Home Screen widget

    /// The widget can't read the web app's storage, so the app hands it a small summary through the shared App Group.
    @objc func setWidgetData(_ call: CAPPluginCall) {
        guard let json = call.getString("json"), let shared = UserDefaults(suiteName: "group.app.rooted.health") else {
            call.reject("The shared App Group isn't set up. See docs/WIDGET_SETUP.md.")
            return
        }
        shared.set(json, forKey: "today")
        if #available(iOS 14.0, *) { WidgetCenter.shared.reloadAllTimelines() }
        call.resolve()
    }

    /// rooted://quick and friends: tell the web app which screen to open.
    @objc private func handleOpenUrl(_ notification: Notification) {
        guard let info = notification.object as? [String: Any], let url = info["url"] as? URL, url.scheme == "rooted" else { return }
        notifyListeners("openPath", data: ["path": "/" + (url.host ?? "") + url.path], retainUntilConsumed: true)
    }

    // MARK: Methods called from JavaScript

    @objc func status(_ call: CAPPluginCall) {
        call.resolve(statusDictionary())
    }

    @objc func requestAuthorization(_ call: CAPPluginCall) {
        guard HKHealthStore.isHealthDataAvailable(), let heart = HKQuantityType.quantityType(forIdentifier: .heartRate) else {
            call.reject("Health data isn't available on this device.")
            return
        }
        let read: Set<HKObjectType> = [heart]
        let share: Set<HKSampleType> = [HKObjectType.workoutType()]
        health.requestAuthorization(toShare: share, read: read) { granted, error in
            if let error = error { call.reject(error.localizedDescription) } else { call.resolve(["granted": granted]) }
        }
    }

    @objc func startWatchSession(_ call: CAPPluginCall) {
        guard let s = wc, s.isPaired, s.isWatchAppInstalled else {
            call.reject("Pair an Apple Watch and install the Rooted Watch app first.")
            return
        }
        let config = HKWorkoutConfiguration()
        config.activityType = .mindAndBody
        config.locationType = .indoor
        // Launches (or wakes) the Rooted Watch app, which starts the workout in WKApplicationDelegate.handle(_:).
        health.startWatchApp(with: config) { started, error in
            if let error = error { call.reject(error.localizedDescription) } else { call.resolve(["started": started]) }
        }
    }

    @objc func stopWatchSession(_ call: CAPPluginCall) {
        send(["type": "stop"])
        call.resolve()
    }

    /// kind: "in", "top", "hold", "out" or "rest". The watch taps your wrist for each one.
    @objc func cue(_ call: CAPPluginCall) {
        send(["type": "cue", "kind": call.getString("kind") ?? "in"])
        call.resolve()
    }

    // MARK: Helpers

    private func statusDictionary() -> [String: Any] {
        let s = wc
        return [
            "healthAvailable": HKHealthStore.isHealthDataAvailable(),
            "watchSupported": WCSession.isSupported(),
            "paired": s?.isPaired ?? false,
            "appInstalled": s?.isWatchAppInstalled ?? false,
            "reachable": s?.isReachable ?? false
        ]
    }

    private func send(_ message: [String: Any]) {
        guard let s = wc, s.activationState == .activated, s.isReachable else { return }
        s.sendMessage(message, replyHandler: nil, errorHandler: nil)
    }

    private func handle(_ message: [String: Any]) {
        switch message["type"] as? String {
        case "hr":
            if let bpm = message["bpm"] as? Double { notifyListeners("heartSample", data: ["bpm": bpm]) }
        case "state":
            var data = statusDictionary()
            if let running = message["running"] as? Bool { data["running"] = running }
            notifyListeners("watchState", data: data)
        default:
            break
        }
    }

    // MARK: WCSessionDelegate

    public func session(_ session: WCSession, activationDidCompleteWith activationState: WCSessionActivationState, error: Error?) {
        notifyListeners("watchState", data: statusDictionary())
    }

    public func sessionDidBecomeInactive(_ session: WCSession) {}

    public func sessionDidDeactivate(_ session: WCSession) {
        session.activate()
    }

    public func sessionReachabilityDidChange(_ session: WCSession) {
        notifyListeners("watchState", data: statusDictionary())
    }

    public func sessionWatchStateDidChange(_ session: WCSession) {
        notifyListeners("watchState", data: statusDictionary())
    }

    public func session(_ session: WCSession, didReceiveMessage message: [String: Any]) {
        handle(message)
    }

    public func session(_ session: WCSession, didReceiveMessage message: [String: Any], replyHandler: @escaping ([String: Any]) -> Void) {
        handle(message)
        replyHandler([:])
    }
}
