# Home Screen widget setup

The widget shows today's check-in and water, and a tap opens the Quick log. Its source is written but **has not been compiled**. It needs a Mac with Xcode.

## Steps
1. Open `frontend/ios/App/App.xcodeproj` in Xcode.
2. File → New → Target → **Widget Extension**. Name it `RootedWidgets`. Untick "Include Live Activity" and "Include Configuration App Intent".
3. Delete the Swift file Xcode generated and add `frontend/ios/Widgets/RootedWidgets.swift` to the new target.
4. Add the **App Groups** capability to both the App target and the widget target, with the group `group.app.rooted.health`. (If the bundle id changes, change this name in `RootedWidgets.swift` and in `RootedHeartPlugin.swift` to match.)
5. Build and run on an iPhone, then long-press the Home Screen, tap +, and add "Rooted today".

## How it works
- The app writes a small summary (checked in or not, water, the next thing on the plan) into the shared App Group whenever Home updates: `pushWidget` in `frontend/src/rooted/healthNative.ts`, `setWidgetData` in the plugin.
- The widget reads it, and shows an empty state if the summary is from an earlier day.
- A tap opens `rooted://quick`. The URL scheme is registered in `Info.plist`; the plugin passes the path to the web app, which opens the Quick log.

## Without the iPhone app
On Android, and on iPhone once the site is added to the Home Screen from a proper web address, a long-press on the app icon offers a **Quick log** shortcut (from `manifest.webmanifest`).

## Not done
- A Lock Screen version and an interactive "add a glass" button (needs iOS 17 App Intents).
- Checking that the layout looks right at each widget size. That needs a real build.
