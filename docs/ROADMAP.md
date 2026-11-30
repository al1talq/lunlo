# Roadmap

GitHub issues are the execution queue. This roadmap tracks the browser prototype and the installed app release gates.

## Browser prototype

The [browser prototype](BROWSER_PROTOTYPE.md) exercises class setup, Prepare, Ready, timer, and notes. The installed app milestone starts with persistent device pairing and carries those flows into the apps. [Handoff issue](https://github.com/al1talq/lunlo/issues/6)

## Milestone 1: Prove platform capabilities

1. Prove physical-iPhone selection, authorization, shields, local expiration, and early exit. Record supported OS/duration constraints and distribution entitlement steps.
2. Prove approved Windows link, file, and app launching on unlock/Ready, including replay and crash recovery. Confirm native toolchain prerequisites.
3. Prove Chrome/Edge native messaging, tab grouping, site restrictions, and cleanup after reconnect/restart.
Evaluate Android app protection, permission recovery, offline expiry, and early exit on a physical Android device. Check current distribution requirements before choosing an enforcement approach.

These independent investigations establish feasibility before building the complete interface. A feasibility result must include reproducible evidence and limitations; it is not a public-ready feature.

## Milestone 2: Connect the study flow

4. Version the shared contracts and define compatibility and validation fixtures.
5. Build authenticated device registration, one-time approval without a pairing code, durable synchronization, and reconnect reconciliation. Verify pairing persistence and revocation using installed clients. [Synchronization issue](https://github.com/al1talq/lunlo/issues/5)
6. Build phone-side study space creation and a routine composer with editable session durations. Synchronize phone edits to the paired Windows companion and prove **Ready** on both devices and **Next session** on Windows. Add opt-in phone reminders. [Connected study specification](CONNECTED_STUDY.md)
7. Integrate the phone protection request from PC Ready, any foreground phone confirmation, observed device status, local expiration, and early exit.

Exit gate for native integration: a student can build a multi-subject routine before arriving at their PC and advance it on Windows with no AI dependency. Verify the handoff and posted status through disconnect and reconnect on physical iPhone and Android devices.

## Milestone 3: Validate with students

8. Add short push-to-talk preparation and ambiguity handling, preserving manual fallback.
9. Prove supported-browser short-form restrictions, including Instagram Reels, and verify ordinary posts, messaging, and educational videos remain accessible.
10. Finish onboarding, permission recovery, privacy/account deletion, and public distribution readiness; run the student beta before public release.

## Student beta

Recruit approximately 10–15 consenting students for a two-week comparison. Record their usual routine before introducing prepared workspaces. Use the same definition of start delay: returning to an unlocked computer to a self-reported first academic action. Capture the return marker locally with permission; use a simple manual marker if it cannot be measured reliably.

Evaluate median within-student start delay, successful/partial resource launches, repeated voluntary use, early exits, and reports that setup felt helpful or distracting. Suggested beta goals are a 25% reduction in median start delay and at least 95% successful configured-resource launch attempts. These are hypotheses and release targets, not measured results or claims about grades.

Avoid continuous surveillance to measure productivity. Report missing data, small sample size, and self-report limits. Fix critical blocking, expiry, ownership, and duplicate-launch failures before expansion even if aggregate targets look good.

## Public release gate

Require real-device reliability evidence, Apple entitlements and distribution approval, signed Windows distribution, supported browser listings, truthful onboarding and privacy disclosures, deletion verification, support instructions, and a supported platform matrix. Keep beta access free; billing and pricing require a later product decision.

## GitHub execution index

| Issue | Milestone |
| --- | --- |
| [#1 Prove iPhone shields, local expiration, and early exit](https://github.com/al1talq/lunlo/issues/1) | 1 |
| [#2 Prove approved Windows resource launches and unlock recovery](https://github.com/al1talq/lunlo/issues/2) | 1 |
| [#3 Prove Chrome and Edge native messaging and restrictions](https://github.com/al1talq/lunlo/issues/3) | 1 |
| [#4 Version shared workspace, preparation, and session contracts](https://github.com/al1talq/lunlo/issues/4) | 2 |
| [#5 Implement authenticated durable cross-device synchronization](https://github.com/al1talq/lunlo/issues/5) | 2 |
| [#6 Build saved class setups and the preparation handoff](https://github.com/al1talq/lunlo/issues/6) | 2 |
| [#7 Integrate coordinated focus, device status, and early exit](https://github.com/al1talq/lunlo/issues/7) | 2 |
| [#8 Add brief voice preparation with manual fallback](https://github.com/al1talq/lunlo/issues/8) | 3 |
| [#9 Add study-friendly short-form restrictions in supported browsers](https://github.com/al1talq/lunlo/issues/9) | 3 |
| [#10 Prepare onboarding, student beta, and public release evidence](https://github.com/al1talq/lunlo/issues/10) | 3 |

Repository follow-up: [#11 private branch protection support](https://github.com/al1talq/lunlo/issues/11).
