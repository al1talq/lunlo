# Reliability and privacy

The [local phone preview](PHONE.md) shares all saved space names, tasks, durations and current handoff status with one paired browser until disconnected. No automatic pairing, cloud storage or OS protection is included. The connected release requirements follow.

Status: requirements to verify during implementation, not guarantees of existing software.

## Failure behavior

| Scenario | Required behavior |
| --- | --- |
| PC sleeping, locked, or disconnected | Persist pending preparation; launch only when eligible after unlock or Ready; show waiting state |
| Duplicate delivery or unlock | Reuse operation IDs and the local launch ledger; do not automatically relaunch completed resources |
| Crash during a native launch | Mark uncertain results unknown; ask for explicit retry instead of claiming exactly-once OS execution |
| Missing file or uninstalled app | Report the failed item, continue independent resources, offer remapping |
| School login expired | Preserve the link and let the student authenticate; do not collect credentials or claim content loaded |
| No microphone or interpretation failure | Offer typing and workspace selection |
| Screen Time permission denied/revoked | Keep preparation usable; show phone protection unavailable |
| Phone cannot acknowledge start | Show pending/unknown; offer explicit desktop-only focus |
| Connection drops during focus | Preserve local restrictions and absolute expiration; do not lengthen the session |
| Early exit from desktop, phone unreachable | Clear desktop restrictions and show phone cleanup pending; retain local phone escape and expiration |
| Restart after scheduled end | Clear expired restrictions before applying fetched session state |
| Extension absent or disabled | Mark browser protection unavailable, not active; guide re-enabling |
| Several app instances or devices | Only the targeted desktop executes; reconcile durable state and prevent concurrent duplicate launches |

There is no atomic transaction spanning a database and arbitrary OS app launches. A persistent ledger prevents ordinary duplicates, but a crash between launch and recording completion needs an honest unknown state. Local expiration and escape must be tested through process termination, restart, sleep, and internet loss.

## Protection limits

iOS individual authorization is controlled by the device owner. Blocking is not tamper-proof. Background push delivery is not guaranteed, so use foreground iPhone confirmation for starts and acknowledgments for remote cleanup. Use Device Activity and a persistent local end time rather than a foreground timer alone; prove real-device behavior in the first milestone.

Browser restrictions cover supported installed profiles only. They cannot stop switching to an unsupported browser. Preserve access to essential communication. iPhone app shields do not selectively distinguish educational and distracting content inside a third-party native app.

## Data minimization

- Keep phone selection tokens on iPhone and app/file paths on Windows.
- Sync only necessary workspace descriptors, task text, session state, device status, acknowledgments, and optional resume notes.
- Retain no raw voice recordings by default. Avoid logging transcript text, study-document contents, sensitive URLs, and personal file paths.
- Ask for explicit opt-in before collecting beta timing and reliability events. Never collect continuous browsing history, screenshots, or phone surveillance.
- Use platform credential storage and TLS. Server-only secrets stay on the backend; publishable client configuration does not grant authorization.
- Apply ownership checks and row-level security to every exposed shared table. Test cross-account denial, not just same-account success.
- Account deletion must revoke sessions, remove server-side user data, and clear reachable local state. Offline-device restrictions must still expire locally; deletion cannot depend on remote delivery.

Before public release, document actual collected data, retention periods, deletion behavior, permission explanations, and any model processing in the app's privacy disclosures. Revisit audience and onboarding if adding supervised child accounts or school-managed deployments.

## Release evidence

Keep source implementation, automated tests, physical-device checks, distribution approval, and live deployment evidence distinct. A successful Windows build does not verify iPhone shields. An acknowledgment is a device report of applied configuration, not proof of learning or an independent audit of OS enforcement.
