# Development guide

## Current state

This repository is docs-only. There are no package manifests, dependencies, app entrypoints, CI builds, or services to start. Read the [product](PRODUCT.md), [architecture](ARCHITECTURE.md), and [roadmap](ROADMAP.md) before scaffolding.

```powershell
git clone https://github.com/al1talq/lunlo.git
cd lunlo
git status
git switch -c docs/your-change
```

The current local checkout is expected at `C:\Users\alial\Projects\lunlo`. Open that folder in your editor or start your coding agent from it so repository instructions and relative paths apply. In PowerShell, use `npm.cmd` if execution policy prevents the npm PowerShell shim from running.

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

## Future monorepo layout

This is a map for later scaffolding; these application directories do not exist yet.

```text
apps/desktop/       Tauri, React/TypeScript, native commands
apps/extension/     Manifest V3 Chrome/Edge extension
apps/ios/           SwiftUI app and Screen Time extensions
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
