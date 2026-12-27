# Architecture decisions

The table describes the connected target. For the local Windows preview we chose Electron to reuse the existing JavaScript/WebGL scene and ship a reproducible x64 package on a host without Rust or Visual C++ build tools. The cost is a bundled Chromium runtime and a larger download. The [local design](WINDOWS.md) uses an isolated renderer, a scoped preload bridge and a native registry. Reassess Tauri before connected integration.

The [experimental browser handoff](PHONE.md) uses an opt-in listener in Electron and an in-memory queue. The phone can request a timer change but cannot launch materials. It is separate from the proposed account service below.

## Components

| Component | Responsibility | Technology |
| --- | --- | --- |
| iPhone app | Preparation, voice input, local selection, shields, local expiration | SwiftUI; Speech; Family Controls, Managed Settings, Device Activity |
| Windows companion | Workspace authoring, local resource registry, unlock detection, launch ledger, timer | Tauri, React/TypeScript, narrowly scoped Rust commands |
| Browser extension | Tab grouping, navigation restrictions, study-video surfaces | Manifest V3; Chrome and Edge |
| Shared service | Authentication, durable preparations/sessions, acknowledgments, reconciliation | Supabase Auth, Postgres, Realtime |
| Intent endpoint | Convert a transcript into a validated draft referencing saved workspace IDs | Server-side model adapter; provider/model selected in its implementation issue |

```mermaid
flowchart LR
    Phone[iPhone app] <-->|Authenticated state| Cloud[Auth + durable session service]
    Cloud <-->|Authenticated state| Desktop[Windows companion]
    Desktop <-->|Native messaging| Extension[Chrome / Edge extension]
    Desktop --> Resources[Approved apps and local files]
    Phone --> Shields[Local Screen Time controls]
    Extension --> Browser[Study tabs and website restrictions]
```

## Boundaries

- The database is the source of shared desired state. Realtime notifications trigger fetching and reconciliation; they are not a durable job queue.
- Native executors own observed state and report acknowledgments. The service never assumes execution succeeded because a message was delivered.
- Windows owns local launch mappings. The browser extension receives approved URL resources and focus policy through a registered native messaging host. Restrict its allowed extension origins and validate messages in the extension worker and native host.
- The phone owns opaque Screen Time selections. Do not serialize these selections to Windows or interpret them on the server.
- The companion's native bridge exposes specific operations, not a generic shell. Remote resource IDs resolve only through a local, user-created registry.
- Start with email-code authentication on each client. Use platform credential storage. Authorize all shared rows by account ownership; device selection alone is not authorization.

## Primary flows

1. Windows saves workspace metadata and URLs; local-only resource registrations are represented remotely by opaque IDs and labels.
2. iPhone creates a confirmed preparation referencing a workspace revision and a selected computer.
3. Windows reconciles pending state on startup, reconnect, unlock, or Ready. It persists its execution ledger before launching resources and reports per-resource results.
4. The foreground iPhone applies shields and schedules expiration, then creates/acknowledges the focus session. The companion applies browser policy and reports its own result.
5. Each client expires its restrictions locally. Shared end/cancel events reconcile when connections return.

See [contracts](CONTRACTS.md) for proposed state vocabulary and [reliability and privacy](RELIABILITY_AND_PRIVACY.md) for recovery rules.

## Decisions and remaining evidence

- Use native SwiftUI for the Screen Time boundary rather than making the mobile app a web wrapper.
- Use Tauri for the Windows UI with a small, allowlisted native surface.
- Support Chrome and Edge first; use existing authenticated browser profiles instead of embedding a new browser.
- Use Supabase for the shared service; build no live project in the documentation phase.
- Add voice after manual preparation and focus work. Model output produces a draft; it does not execute actions.
- Do not build custom school-platform integrations or an AI tutor for v1.
- Real-device Screen Time expiration, signing/distribution entitlement, extension reconnection, and crash recovery require feasibility evidence before launch claims.

## Official references

- [Apple Family Controls](https://developer.apple.com/documentation/familycontrols)
- [Family Controls distribution entitlement](https://developer.apple.com/documentation/familycontrols/requesting-the-family-controls-entitlement)
- [Background notification limitations](https://developer.apple.com/documentation/usernotifications/pushing-background-updates-to-your-app)
- [Apple Speech](https://developer.apple.com/documentation/speech)
- [Tauri prerequisites](https://v2.tauri.app/start/prerequisites/)
- [Tauri opener](https://v2.tauri.app/plugin/opener/)
- [Chrome tabs](https://developer.chrome.com/docs/extensions/reference/api/tabs)
- [Chrome native messaging](https://developer.chrome.com/docs/extensions/develop/concepts/native-messaging)
- [Chrome declarative request rules](https://developer.chrome.com/docs/extensions/reference/api/declarativeNetRequest)
- [Supabase authentication](https://supabase.com/docs/guides/auth)
- [Supabase Postgres Changes](https://supabase.com/docs/guides/realtime/postgres-changes)

Verify current documentation and supported OS/tool versions when scaffolding; this document does not pin uninstalled tooling.
