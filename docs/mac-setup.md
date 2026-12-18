# Running TaskFlow on a Mac + iPhone

TaskFlow has native code (Swift module, widget, SQLite, Expo UI), so it runs as a **development build**, not in Expo Go. iOS has never been built for this project: expect to report a first round of build errors.

## 1. One-time Mac setup
1. **Xcode** from the App Store. Open it once and accept the license; let it install the iOS platform.
2. **Command line tools:** `xcode-select --install`
3. **Node 24 LTS** (the project uses Node 24): from nodejs.org, or `nvm install 24`.
4. **CocoaPods** (iOS native dependencies): `brew install cocoapods` (or `sudo gem install cocoapods`).
5. **Xcode → Settings → Accounts:** add your Apple ID.

## 2. Get the code running
```bash
unzip TaskFlow-source.zip && cd TaskFlow
npm ci                       # exact versions from package-lock.json
npx expo-doctor              # should report no issues
```

## 3. iPhone 13
1. Connect it by cable, unlock it, and tap **Trust** on the phone.
2. Turn on **Settings → Privacy & Security → Developer Mode** (the phone restarts).
3. Build and install:
   ```bash
   npx expo run:ios --device
   ```
   Pick the iPhone from the list. This generates `ios/`, runs `pod install`, builds with Xcode, installs the app, and starts Metro.
4. If it asks for a signing team, or fails on signing: open `ios/TaskFlow.xcworkspace` in Xcode, select the **TaskFlow** target → **Signing & Capabilities** → choose your team.
5. The first launch may say "Untrusted Developer": **Settings → General → VPN & Device Management** → trust your Apple ID.
6. Keep the Mac and iPhone on the **same Wi-Fi**: the app loads its JavaScript from Metro on the Mac.

## Known catches
- **Bundle ID taken.** `com.taskflow.app` may already be registered by someone else. If Xcode says it can't register it, change `ios.bundleIdentifier` in `app.json` to something unique (e.g. `com.yourname.taskflow`), then `npx expo prebuild -p ios --clean` and run again.
- **Free Apple ID ("Personal Team").** It cannot sign **App Groups** (used by the Today widget) or **Push Notifications** (added by expo-notifications). You'll see "Personal development teams do not support …". Send me the message: I'll add a build switch that leaves those two out for personal signing (local reminders keep working; the widget won't). A paid developer account needs no changes.
- **Free signing expires after 7 days:** reinstall with step 3.
- **Errors in our Swift** (`modules/taskflow-ios`) or the widget extension: send the first error lines with file:line. That code hasn't been compiled yet.

## What to try first
The Phase 12 test plan in `docs/phase-12-swift-integration.md` ("Mac test plan"), plus a walk through every screen: this is the app's first run on iOS.
