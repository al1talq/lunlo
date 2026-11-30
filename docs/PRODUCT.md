# Product specification

Lunlo is an installed app on iPhone and Android with an installed Windows companion. The browser prototype exercises the manual handoff ahead of native implementation. [Browser prototype](BROWSER_PROTOTYPE.md)

## Audience and purpose

Self-directed high-school and college students with an iPhone or Android phone, a personal Windows computer, and permission to install a companion and browser extension. Initial validation should use one phone and one computer per account. Managed school computers and family-supervision accounts are outside initial support.

Promise: tell Lunlo what you plan to study, then sit down ready to begin. Focus on the transition into studying and the first academic action. Do not treat app engagement, timer minutes, or reduced scrolling as proof of better grades.

## Installed app MVP

Pair the two installed apps once. Create or choose study spaces on the phone, arrange timed sessions and optional breaks, and send the whole routine to the paired PC. Start with **Ready** in Windows and continue from there with **Next session**. Keep the current task, resources, timer, and optional resume note on the PC. Verify the flow separately on iPhone and Android. [Study routine specification](STUDY_ROUTINES.md)

## Planned native journey

### Set up once

Install both apps, sign in to the same Lunlo account, and approve the named Windows PC in the phone app. Pairing requires no code. Both apps retain the association across restarts and reconnect automatically when they regain connectivity, including across different networks. Show whether a paired PC is online or offline. Let the student remove the pair from either app.

On the phone, create a named study space, add study links, and write a first task. On Windows, choose a supported browser profile and register local app and file targets. On iPhone, request microphone and speech permissions when voice is used and individual Screen Time authorization when enabling phone protection. On Android, evaluate a separate user-authorized native approach and verify device and distribution constraints before enabling app restrictions.

### Prepare

Build an ordered routine on the phone. For each study session, choose or create a space, confirm a first task, and select a duration. Suggest 25 minutes and let the student change it. Show optional breaks, total duration, and estimated clock ranges if the student sets a planned start. Summarize the plan before sending it once to the paired PC. Native protection duration has a separate feasibility gate.

Preparation does not block anything. Keep one waiting plan per selected PC and require an explicit replacement. Store an absolute expiry at the end of the local study day at Send. Retain a local draft when the phone is offline and distinguish it from an acknowledged send.

### Return

In the installed MVP, **Ready** on Windows opens the first session's approved resources. If the PC sleeps or goes offline, keep the routine queued until the companion reconnects. Show per-resource results. Let the student start the next session or break from the PC when ready. Leave unrelated windows and tabs alone. Test opt-in unlock preparation after the manual routine works.

Opening a link does not guarantee successful login or access to its content. An installed app's behavior may differ from another app's; report unsupported launch behavior rather than promising every application.

### Focus

After preparation, students can choose phone protection once in the foreground app. Apply supported protection and register local expiration before acknowledging success. The Windows routine and per-session timer can run without that permission. If the student requests phone protection from Windows, show it as pending until the phone acknowledges it.

If a device cannot join, offer a clearly labeled single-device session rather than silently reporting full protection. Once acknowledged, each device uses the same absolute end time. Do not extend focus due to reconnects.

### Finish

Unblock locally at the scheduled end time. An early-exit action on the phone shows a confirmation and then ends the session immediately; a reason is optional. A desktop early-exit request ends desktop restrictions and prompts the phone; display phone unblocking as pending until acknowledged. Provide a direct phone escape even when offline. Existing permissions can be revoked by the device owner; do not advertise tamper-proof enforcement.

Keep a short optional resume note. During a session, keep the task and timer visible on the computer and minimize reasons to return to the phone.

## v1 boundaries

Include saved study spaces, multi-session routines, approved launches, synchronized session state, phone app shields, supported-browser website restrictions, voice preparation, and resume notes. Begin with the manual routine flow before introducing voice or restriction controls.

On desktop, deny YouTube Shorts routes and hide feed/recommendation surfaces while permitting saved study videos. Test client-side navigation and treat feed hiding as maintained presentation behavior. iPhone v1 shields selected apps as units; do not promise selective blocking of Reels within Instagram or Shorts within the native YouTube app.

Defer assignment imports, autonomous resource discovery, tutoring, grading, social feeds, leaderboards, billing, a Mac client, system-wide Windows app blocking, automatic phone-down detection, and arbitrary window arrangement.

## Acceptance

- A student can pair the installed apps without entering a pairing code. Launching either app again after a restart or network change reuses the approved pairing.
- Removing a device prevents it from submitting or applying further preparations. Queued work from a revoked pairing is ineligible on reconnect.
- A student can create a study space on the phone, put several subjects into a timed routine, send it once, and advance the blocks from Windows. Each eligible block launches at most once during normal operation and replay.
- The student can immediately identify the first task and any resources that failed to open.
- Preparation works without voice or phone-blocking permission.
- Every device shows requested versus confirmed protection truthfully.
- Scheduled expiration and local early exit work without network access.
- The next session can begin from the saved resume note.

See the [roadmap](ROADMAP.md) for beta measurement and [reliability specification](RELIABILITY_AND_PRIVACY.md) for recovery from crashes.
