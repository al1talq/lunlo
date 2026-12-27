# Architecture decisions

The installed phone app and Windows companion communicate through an authenticated shared service. The [browser prototype](BROWSER_PROTOTYPE.md) exercises the study flow in development.

## Planned native components

| Component | Responsibility | Technology |
| --- | --- | --- |
| iPhone app | Preparation, voice input, local selection, shields, local expiration | SwiftUI; Speech; Family Controls, Managed Settings, Device Activity |
| Android app | Preparation, timer, and optional native protection after feasibility | Platform-specific implementation to be evaluated |
| Windows companion | Workspace authoring, local resource registry, unlock detection, launch ledger, timer | Tauri, React/TypeScript, narrowly scoped Rust commands |
| Browser extension | Tab grouping, navigation restrictions, study-video surfaces | Manifest V3; Chrome and Edge |
| Shared service | Authentication, persistent pairing, durable preparations and sessions, acknowledgments, reconciliation | Supabase Auth, Postgres, Realtime |
| Intent endpoint | Convert a transcript into a validated draft referencing saved workspace IDs | Server-side model adapter; provider/model selected in its implementation issue |

```mermaid
flowchart LR
    Phone[iPhone or Android app] <-->|Authenticated state| Cloud[Auth + durable session service]
    Cloud <-->|Authenticated state| Desktop[Windows companion]
    Desktop <-->|Native messaging| Extension[Chrome / Edge extension]
    Desktop --> Resources[Approved apps and local files]
    Phone --> Shields[Platform-specific phone controls]
    Extension --> Browser[Study tabs and website restrictions]
```

## Boundaries

- The database is the source of shared desired state. Realtime notifications trigger fetching and reconciliation; they are not a durable job queue.
- Native executors own observed state and report acknowledgments. The service never assumes execution succeeded because a message was delivered.
- Windows owns local launch mappings. The browser extension receives approved URL resources and focus policy through a registered native messaging host. Restrict its allowed extension origins and validate messages in the extension worker and native host.
- The phone owns opaque Screen Time selections. Do not serialize these selections to Windows or interpret them on the server.
- The companion's native bridge exposes specific operations, not a generic shell. Remote resource IDs resolve only through a local, user-created registry.
- Authenticate each installed client and use platform credential storage. Require both account ownership and an active, approved device pair before accepting device-targeted actions.

## Persistent device pairing

Each installation registers an opaque device ID. The phone displays eligible Windows devices on the same authenticated account. Approving the named PC stores a pairing in the service. The installed apps reuse that association until it is removed, and refresh their session and current state when connectivity returns.

Treat pairing and connectivity as separate state. Submit preparations durably so the phone can go offline after the request is acknowledged. On startup or reconnect, the Windows companion checks that the pairing remains active, fetches the current preparation, and applies only eligible work. Unpairing cancels undelivered work for that relationship and prevents a stale installation from executing it on reconnect.

## Primary flows

1. The phone saves study space metadata and approved URLs. Windows registers local-only resources and represents them remotely with opaque IDs and labels.
2. The phone saves each edit locally and synchronizes complete immutable revisions of the timed routine to the paired PC.
3. Windows reconciles current state on startup and reconnect. **Ready** on either device claims the eligible revision. **Next session** on Windows advances the run one block at a time. Windows records launch intent before opening resources and reports per-resource results.
4. **Ready** can request optional phone protection. The phone applies supported protection after any foreground confirmation and reports its observed state once local expiry is armed. The companion reports browser policy independently.
5. Each client expires its restrictions locally. Shared end/cancel events reconcile when connections return.

See [contracts](CONTRACTS.md) for shared state vocabulary, the [proposed routine contract](ROUTINE_CONTRACT.md) for handoff, and [reliability and privacy](RELIABILITY_AND_PRIVACY.md) for recovery rules.

## Decisions and remaining evidence

- Use SwiftUI for the native iPhone Screen Time boundary. Evaluate Android permissions, cleanup, and distribution on physical Android devices before implementing app protection.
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
