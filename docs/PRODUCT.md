# Product specification

The local browser MVP implements the manual study handoff and focus timer. The native v1 journey below is the target.

## Audience and purpose

Self-directed high-school and college students with an iPhone or Android phone, a personal Windows computer, and permission to install a companion and browser extension. Initial validation should use one phone and one computer per account. Managed school computers and family-supervision accounts are outside initial support.

Promise: tell Lunlo what you plan to study, then sit down ready to begin. Focus on the transition into studying and the first academic action. Do not treat app engagement, timer minutes, or reduced scrolling as proof of better grades.

## Local MVP

On a trusted LAN, a Windows browser creates and edits class setups with saved HTTPS links and a first task. The student pairs the browser on their iPhone or Android phone with a code, queues a class, and chooses **Ready** on Windows. Ready opens the first approved link, and the remaining links can be opened individually. The student starts and ends a shared timer from the phone and can save a resume note. Native controls, voice, cross-network handoff, and local app or file launches are future work. [Local MVP contract](LOCAL_MVP.md)

## Planned native journey

### Set up once

Sign in on both devices using email one-time codes. On Windows, create a named class workspace, choose a supported browser profile, save resource links, register app/file launch targets locally, and write a first task. On iPhone, request microphone/speech permissions only when voice is used and request individual Screen Time authorization when enabling phone protection. On Android, evaluate a separate, user-authorized native approach and verify its device and distribution constraints before enabling app restrictions. Select distracting apps on the phone when protection is available.

### Prepare

Choose a workspace by button, text, or push-to-talk on the phone. Capture a task and duration; suggest 25 minutes when omitted. v1 focus durations are 15–120 minutes, pending confirmation in the Screen Time feasibility spike. Display a preparation summary before queuing it. Ambiguous class names require clarification. Missing speech permission or interpretation failure offers manual selection.

Preparation does not block anything. Keep at most one pending preparation per selected computer; explicitly replacing it cancels the earlier request. Pending preparation expires at the end of its creation day in the student's chosen time zone, stored as an absolute timestamp.

### Return

With opt-in unlock preparation enabled, launch the pending workspace once after Windows unlocks. A Ready button launches while already unlocked. A sleeping or disconnected computer waits until it reconnects; Lunlo does not wake the PC remotely. Group study links in the registered browser profile, launch approved native resources, and show the first task and per-resource results. Leave unrelated windows and tabs alone.

Opening a link does not guarantee successful login or access to its content. An installed app's behavior may differ from another app's; report unsupported launch behavior rather than promising every application.

### Focus

After preparation, start focus in the foreground phone app. Apply supported protection and register local expiration before acknowledging success. Coordinate the computer timer and supported-browser restrictions through the shared session. Starting from Windows requests a phone confirmation; until the phone acknowledges, show phone protection as pending.

If a device cannot join, offer a clearly labeled single-device session rather than silently reporting full protection. Once acknowledged, each device uses the same absolute end time. Do not extend focus due to reconnects.

### Finish

Unblock locally at the scheduled end time. An early-exit action on the phone shows a confirmation and then ends the session immediately; a reason is optional. A desktop early-exit request ends desktop restrictions and prompts the phone; display phone unblocking as pending until acknowledged. Provide a direct phone escape even when offline. Existing permissions can be revoked by the device owner; do not advertise tamper-proof enforcement.

Keep a short optional resume note. During a session, keep the task and timer visible on the computer and minimize reasons to return to the phone.

## v1 boundaries

Include saved workspaces, approved launches, synchronized session state, phone app shields, supported-browser website restrictions, voice preparation, and resume notes.

On desktop, deny YouTube Shorts routes and hide feed/recommendation surfaces while permitting saved study videos. Test client-side navigation and treat feed hiding as maintained presentation behavior. iPhone v1 shields selected apps as units; do not promise selective blocking of Reels within Instagram or Shorts within the native YouTube app.

Defer assignment imports, autonomous resource discovery, tutoring, grading, social feeds, leaderboards, billing, a Mac client, system-wide Windows app blocking, automatic phone-down detection, and arbitrary window arrangement.

## Acceptance

- A saved class setup can be requested remotely and launched exactly once during normal operation without duplicate side effects on message replay.
- The student can immediately identify the first task and any resources that failed to open.
- Preparation works without voice or phone-blocking permission.
- Every device shows requested versus confirmed protection truthfully.
- Scheduled expiration and local early exit work without network access.
- The next session can begin from the saved resume note.

See the [roadmap](ROADMAP.md) for beta measurement and [reliability specification](RELIABILITY_AND_PRIVACY.md) for recovery from crashes.
