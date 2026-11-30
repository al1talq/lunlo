# Proposed routine contract

## Author and sync

The phone saves reusable spaces with a title, a default task, and optional ordered, labeled HTTPS links. Reject links containing credentials. A routine contains ordered, timed study blocks that reference saved space revisions and may include timed breaks. An optional planned start informs the schedule and reminders.

The phone approves a named Windows PC on the same account without a pairing code. The pairing survives restarts and network changes. Either app can revoke it. Reapproval creates a new pairing ID.

The phone saves edits locally and syncs each complete plan revision. A revision is immutable and includes the block order, durations, planned start, and each study block’s task and links. Record the local study date, time zone, and absolute end-of-day expiration at creation. A planned start must precede expiration. Edits to the same study day's plan and delivery retries preserve that deadline.

- **Saved on this phone** means the latest edit is durable locally.
- **Waiting for PC** means the service accepted the latest revision and is waiting for the PC to acknowledge it.
- **Synced to [PC]** means Windows acknowledged storing the latest revision. Show the PC’s connectivity separately. On Windows, show the last sync time with the displayed plan.

Keep one current plan per pair. Publish a newer revision against its expected predecessor, and retry the same payload and operation ID after transport failures. A superseded revision becomes ineligible for a new run. If Windows sees a newer service revision at Ready, refresh the displayed plan and ask the student to choose Ready again. Revocation invalidates undelivered revisions and pending actions. The new pairing starts with an empty queue.

## Ready and Next

**Ready** on either device requests a run for an exact revision under the active pairing. Phone Ready first syncs the latest complete revision. A start request expires after a short server-recorded deadline if Windows has yet to claim it. Windows claims an eligible revision before applying side effects and verifies that the request is still in time. On an expired or unreachable start, show the saved plan and offer Ready again.

Atomically create one run for competing Ready actions targeting the same revision while a start or run is active. Return that run’s ID and current result to both clients. Replaying the original operation returns its recorded result even after the run ends. A deliberate restart of a finished routine requires a fresh Ready action confirmed against the current state.

A study block displays its captured task and requests a launch for its approved resources. A break starts its timer. Windows records launch intent before requesting each open and reports each outcome. After a crash, report uncertain launches as `unknown` and leave resources available to open manually. Preserve unrelated tabs and windows.

Windows **Next** includes the expected current block and advances exactly once. Each started block keeps its absolute deadline through restart and reconnect. The final block’s end completes the run. Edits during a run preserve its captured order and resources.

## Native focus protection

If selected in the plan, Ready requests one protection start for the run. Bind that request to the account, pairing, target phone, run ID, and an absolute confirmation deadline. A notification may bring the student to Lunlo for authorization or confirmation. Opening Lunlo retrieves the same pending request. Replays and reconnects reuse the request and its deadlines.

The phone validates the pairing, run, and deadlines before applying supported protection. Show applied status after the phone reports that enforcement and local expiry are armed. Stamp one fixed protection end time for the run and preserve it through late confirmation, session changes, and retries. Use separate reported states for protection and the Windows timer. An elapsed deadline and confirmed cleanup are distinct observations.

Provide a local early exit and verify expiry while offline. After learning that the pairing was revoked, clear associated protection and reject new actions. Reconcile observed state on reconnect. [Native feasibility](FOCUS_FEASIBILITY.md)

## Reminders

Schedule opted-in phone notifications for the plan revision, replacing pending notifications when the planned time changes. Cancel pending reminders when the run starts or the plan is canceled. Skip elapsed reminders and open the current plan from an older notification. Notification delivery leaves run and protection state unchanged.
