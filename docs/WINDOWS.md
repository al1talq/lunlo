# Lunlo for Windows

**Your study space, ready.** Version 0.2.0 is a local x64 Windows preview. It works without a server or account. Websites still need connectivity and may require sign-in.

## Use it

1. Select an empty planet. Click **Create Space** or the selected planet. Save a subject, a first task and 15–120 minutes. Edit the same planet later to change or remove the space.
2. Open **Course materials**. Add an HTTPS address, a local document or a trusted Windows application. Use the pencil inside the list to rename, replace or remove one. An individual row opens just that item.
3. Choose **Enter space** and **Ready**. Review the launch results. Opened means Windows accepted the launch request. Check the destination window for login or access problems. For a missing file, replace it from Course materials. Retry an uncertain result only after checking open windows.
4. Optionally choose **Open on next unlock** inside Course materials and confirm. Keep Lunlo open in that space. This one-time request expires at local midnight. Leaving the space, editing it, changing materials, closing the app or using Ready cancels it. If a dialog is open or a save is pending at unlock, prepare manually.
5. **Start focus** begins the local timer separately. The Windows taskbar reflects progress. Reopening the app keeps the original deadline. **End early** asks for confirmation. Save a short next step to see it next time. Existing apps and documents stay open.

Select a planet in the bottom bar or use the arrow keys. The ring marks your selection. Use Ctrl+K for the list and Escape to back out. Settings includes reduced motion, contrast and larger text. The timer does not block websites or phone apps. Settings also offers an optional [phone browser handoff](PHONE.md). The default listener is PC-only. A separate device needs explicit private-network TLS setup. Voice, cloud sync, telemetry and automatic updates remain outside this preview.

## Local data

The app stores spaces, notes, approved target registrations and launch records in the Windows user's Electron data folder under `study-v1` (normally `%APPDATA%\Lunlo\study-v1`). Plain local JSON files rely on Windows account permissions. Avoid secret links and sensitive notes. App updates or file moves may require reselecting a target. Removing a space leaves originals untouched. Operation IDs and outcomes persist for replay protection. Uninstall may retain user data. For a complete reset, close Lunlo and remove only its study-v1 folder after backing up anything needed.

## Build and check

Tested on Windows x64, Node 24.19.0 and npm 11.17.0. The lockfile pins the desktop toolchain. The first install and package build need network access. No global Electron, Rust, database or cloud keys are required.

```powershell
npm.cmd ci
npm.cmd test
npm.cmd start
```

Close the development app before continuing. The Edge walkthrough uses Python 3.13 and Playwright 1.66.1 with installed Edge. The Electron checks use the repository's Playwright dependency and temporary profiles.

```powershell
python test/desktop_smoke.py
python test/desktop_navigation.py
node test/unlock.cjs
npm.cmd run dist
npm.cmd run test:packaged
Get-FileHash dist/Lunlo-Setup-0.2.0-x64.exe -Algorithm SHA256
```

The optional command `node test/windows-launch.cjs --open-test-materials` uses the .NET Framework C# compiler to build a temporary marker application. It actually opens that application, a scratch text file and https://example.org/ through Windows. It substitutes picker results and repeats operations across a restart. It never closes unrelated windows.

The per-user installer appears under `dist` and the unpacked executable under `dist/win-unpacked`. The package command disables publication. An unsigned build is for local evaluation. Use a trusted signing identity, review the [QA checklist](WINDOWS_QA.md), test installation, upgrade and uninstall in a disposable account, and obtain distribution approval before public release.

## Local bridge v1

The optional phone controls expose phoneOn(), phoneOff(), phonePoll(), phoneClaim(id) and phoneRelease() to the desktop UI. Windows confirms the queued ID before launching. The phone has no access to IPC.

Only the main frame at `lunlo://study/index.html` can invoke the isolated preload bridge. It serves a fixed list of bundled assets. The main process denies renderer navigation, downloads, external windows and permission requests. This bridge is separate from any remote protocol.

- `load()` reads versioned UI state or null. `save(state)` atomically writes JSON up to 8 MiB. The view validates saved state and rolls back rejected changes.
- `pick(kind)` uses a Windows file picker for file or app. `register(url)` accepts HTTPS without embedded credentials. Both return an opaque ID, kind and display label. A canceled picker returns null.
- `open(id, operationId)` accepts UUIDs only. The registry checks the saved target, claims the operation durably and reports opened, failed, skipped or unknown. Retry uses a fresh operation. Local paths stay outside the renderer.
- `forget(id)` removes one registration. `onUnlock(listener)` receives a signal without an Electron event or payload. Only an explicit one-time student request can trigger preparation.

The scene files, font and fallback views came from the user's Soft Orbit refined design. Third-party notices are in LICENSES. The packaging process also distributes Electron and Chromium notices.
