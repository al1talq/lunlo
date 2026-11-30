# Proposed routine contract

## Author and send

The phone saves reusable spaces with a title, a default task, and optional ordered, labeled HTTPS links. Reject links containing credentials. A routine contains ordered, timed study blocks that reference saved space revisions and may include timed breaks. An optional planned start appears in the schedule. Windows **Ready** starts the routine.

**Send** captures one immutable routine revision, including the block order, durations, planned start, and each study block’s task and links. The handoff identifies the account, phone, target PC, active pairing, routine revision, and operation. Edits after Send require a new revision and explicit Send.

The phone approves a named Windows PC on the same account without a pairing code. The pairing survives restarts and network changes. Either app can revoke it. Reapproval creates a new pairing ID.

## Delivery and replacement

- **Saved on this phone** means the draft is stored locally and Send has yet to be confirmed.
- **Pending send** means the student confirmed Send while offline. The phone retries on reconnect with the original operation ID and deadline.
- **Waiting for PC** means the service accepted the handoff and is waiting for the PC to acknowledge it. Show the PC’s last known connectivity.
- **Received on PC** means Windows acknowledged the stored revision. It remains eligible for Ready.

At Send confirmation, set expiry to the end of the student’s local study day and record the time zone and UTC deadline. A planned start must precede that deadline. Reconnect and retries preserve the original deadline. Windows reconciles current state and validates the pairing before claiming a handoff or taking another routine action.

Keep one queued handoff per PC. Explicit replacement names the expected handoff and revision under the same active pairing. Atomically cancel the old handoff and queue the replacement. Only an unclaimed, unexpired handoff under an active pairing is eligible. Revocation invalidates queued handoffs, and reapproval accepts only new sends under the new pairing ID.

## Ready and Next

Windows **Ready** claims the queued revision and starts its first block. A study block displays its captured task and saved links and requests a launch for any links it has. A break starts its timer. Leave unrelated windows and tabs alone.

Windows **Next** can deliberately finish the current block early or proceed after its timer expires. It starts exactly one following block. The routine ends when the final block expires or is deliberately finished early. Persist each started block’s absolute deadline across restart and reconnect.

Validate device identity, active pairing, target PC, revision, and transition eligibility before applying an action. Next includes the expected current block. Replaying an operation ID with the same payload returns the recorded result. Reusing that ID with a different payload returns a conflict. Windows records launch intent before opening links and reports outcomes for each link. After a crash, report an uncertain launch as `unknown` and leave the link available for manual use.

## Native focus protection

A routine allows one optional native protection start for the whole routine. It requires platform authorization and an explicit foreground action on the phone. Report protection as applied after the device confirms enforcement and registers its own fixed local end time.

Ready, Next, study block expiry, and breaks leave that protection deadline fixed. The phone clears protection at the deadline or on explicit local early exit, including while offline. When a device learns the pairing was revoked, it clears associated protection and rejects further routine actions under that pairing.
