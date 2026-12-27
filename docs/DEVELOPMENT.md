# Development guide

## Local browser prototype

Use Node.js 24 and npm to exercise the prototype. It has no runtime or development packages. The marketing site in `website/` has its own package and commands. Native testing uses installed clients and persistent pairing. [Native product requirements](PRODUCT.md)

```powershell
npm.cmd start
npm.cmd test
```

Run the first command on Windows and open `http://127.0.0.1:4173`. Use **Open phone preview** from the pairing controls to exercise the phone view with the server bound to loopback. Copy the pairing code into that view. Run tests in a second terminal or after stopping the server.

For a physical phone, stop the loopback server and run `npm.cmd run start:lan` on Windows. Open the LAN address shown in the Windows pairing panel in iPhone Safari or Android Chrome while connected to the same trusted Wi-Fi, then enter the desktop's pairing code. If the phone cannot connect, check Windows' private-network firewall setting and whether the Wi-Fi network isolates connected devices. Use the loopback preview if LAN access is unavailable. The LAN server uses HTTP and is intended for a trusted private network. Keep it off public networks.

Class setups and session state are stored in `.lunlo/state.json`, which Git ignores. Set `LUNLO_PORT` if the default port is occupied or `LUNLO_DATA_DIR` to use a separate data directory. A server restart generates a new pairing code. The PC must remain running for the phone and desktop to stay in sync.

The end-to-end walkthrough is to save a class and an HTTPS resource on Windows, queue it from the phone, choose **Ready** on the PC, then start and end a timer from the phone. Check that the first task and unchanged Windows tabs are visible, a second Ready cannot consume the same preparation, and the timer converges on both views. Save a resume note and confirm it survives a restart. Run the same walkthrough separately on physical iPhone and Android devices before claiming real-device verification.

## Graphify

Generate a local source graph after structural changes. Code-only extraction uses AST analysis and zero model calls. Generated graph files stay local.

```powershell
$env:GRAPHIFY_NO_AUTO_REFRESH = '1'
uv run --no-project --with graphifyy==0.9.123 graphify extract . --code-only
uv run --no-project --with graphifyy==0.9.123 graphify cluster-only . --no-label
uv run --no-project --with graphifyy==0.9.123 graphify query "How does the Ready action open the saved study link?"
```


## Windows prerequisites for future app work

- Git and GitHub authentication.
- A supported Node.js LTS release and npm. Use npm workspaces when TypeScript packages are introduced; avoid adding another package manager without a concrete need.
- Rust stable/Cargo, Visual Studio C++ Build Tools, Windows SDK, and WebView2 requirements specified by the current Tauri guide.
- Chrome and Edge test profiles with the development extension installed.

At planning time Node and npm were available; Rust and Cargo were not available in the inspected shell. Verify installation and PATH before native work. These are environment observations, not portable prerequisites already fulfilled for every contributor. Do not install system tooling as a side effect of editing docs.

## iOS prerequisites

- Access to a Mac capable of running the selected Xcode version.
- A physical iPhone for Screen Time verification; simulators are insufficient acceptance evidence for shields.
- Apple signing setup and individual authorization in development.
- Family Controls distribution entitlement for the app and relevant extensions before distribution, plus TestFlight/App Store review readiness.

Choose minimum OS versions and exact tool versions during platform feasibility, then record and pin the supported matrix. Do not introduce a dependency on the latest iOS speech API without checking the intended minimum OS.

## Future native application layout

This is a map for later scaffolding; these application directories do not exist yet.

```text
apps/desktop/       Tauri, React/TypeScript, native commands
apps/extension/     Manifest V3 Chrome/Edge extension
apps/ios/           SwiftUI app and Screen Time extensions
apps/android/       Planned Android client
packages/contracts/ Versioned schemas and TypeScript contracts
supabase/           Reviewed migrations and server endpoints
docs/               Product, architecture, reliability, and decisions
```

Swift clients must validate the same versioned wire contract; TypeScript types alone do not ensure interoperability. Create adapters rather than copying unchecked assumptions between languages.

## When scaffolding begins

Pin dependencies and commit the chosen lockfile. Supply real install, development, lint, type-check, test, and build commands in this guide as they become available. Add CI only for runnable checks. Provide placeholder-only environment examples when configuration becomes necessary; keep secrets and native signing material untracked.

Provision separate development services only under an implementation task that authorizes them. Prepare schema migrations, ownership policies, and cross-account tests together. Review current [Tauri prerequisites](https://v2.tauri.app/start/prerequisites/) and [Supabase documentation](https://supabase.com/docs) before implementing.

## Verification by platform

| Work | Minimum evidence |
| --- | --- |
| Documentation | Working relative links and consistency with accepted product decisions |
| Shared contracts | Valid/invalid payload and compatibility tests across clients |
| Desktop | Windows build plus actual approved launch, replay, and unlock behavior |
| Extension | Chrome and Edge navigation, reconnection, and cleanup checks |
| iPhone | Xcode build plus physical-device authorization, expiration, and escape checks |
| Shared service | Ownership isolation, durable recovery, and integration checks |

Do not report a platform verified when only its documentation, frontend preview, or another platform's build was checked.
