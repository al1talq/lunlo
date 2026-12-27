# Proposed shared contracts

The PC preview has a separate [local bridge contract](WINDOWS.md#local-bridge-v1). The [local phone protocol](PHONE.md#local-contract-v1) exposes a limited projection of saved spaces. The browser cannot submit launch targets. The shared contracts below remain planned.

Status: design vocabulary for implementation. These are not deployed APIs, generated types, or a finalized database migration. The contracts issue must turn them into versioned schemas before client integration.

## Entities

| Entity | Minimum shared information | Device-local information |
| --- | --- | --- |
| Workspace | ID, owner, revision, class label, default first task, resource descriptors | Windows app registrations and file paths |
| Resource descriptor | ID, label, kind (`url`, `app`, `file`); HTTPS URL for a URL resource; target device for local resources | Executable path, validated launch configuration, local file path |
| Preparation | ID, owner, target desktop, workspace revision, task, duration, creation and expiration timestamps, lifecycle | Launch ledger |
| Session | ID, owner, preparation reference, task, participating devices, start/end timestamps, lifecycle | Installed block rules, opaque Screen Time selection, expiration mechanism |
| Device status | ID, owner, platform, last contact, supported capabilities | Credentials and OS permissions |
| Acknowledgment | Operation ID, device ID, applied revision, observed result, timestamp; per-resource results for preparation | Detailed local diagnostic context |
| Resume note | Workspace ID, short user-authored text, update timestamp | None required |

Use opaque IDs and UTC timestamps. Save the student's time-zone identifier for end-of-day preparation expiry. A device ID must belong to the authenticated owner. Resource descriptors never carry shell commands, credential-bearing URLs, or Windows paths.

## Operations

- **Save workspace:** create/update descriptors; increment revision. Local launch targets must already be registered on the selected Windows computer.
- **Prepare workspace:** capture a revision and a confirmed task/duration for a selected desktop. Reject stale revisions for confirmation rather than silently substituting a changed setup.
- **Report preparation:** record resource results (`opened`, `failed`, `skipped`, `unknown`) and a ready/partial/failure outcome. Opened means a launch request succeeded; it does not certify authenticated page contents.
- **Start session:** coordinate an absolute interval and participants. Record observed protection separately from requested participation.
- **End session:** persist an idempotent termination request; each device acknowledges its local cleanup.
- **Save resume note:** attach the student's next step to the workspace.

## State vocabulary

Preparations: `queued`, `launching`, `ready`, `partial`, `failed`, `cancelled`, `expired`.

Sessions: `starting`, `active`, `ending`, `ended`, `cancelled`.

Per-device protection: `pending`, `applied`, `failed`, `unknown`, `cleared`. Never infer `applied` from session lifecycle alone. A disconnected device's last observation must be marked stale; it cannot claim current protection indefinitely.

## Validation and trust

Validate identity, ownership, operation ID, revision, target capabilities, expiry, and allowed resource kinds before side effects. Use unique operation IDs, durable acknowledgments, and local execution records to make replay safe. Reject arbitrary native commands and unregistered URI schemes.

The intent adapter receives a transcript and minimal saved workspace metadata. Its output is a draft workspace ID, task text, duration, and clarification requirement. Unknown IDs or invalid durations cannot be executed. Manual input goes through the same validation. No provider credentials or privileged backend keys belong in clients.

Detailed limits and serialization belong to the contracts implementation issue; retain these behavioral boundaries when making those choices.
