# Windows desktop QA

This plan covers local Ready and study sessions on Windows x64. It supplies partial
evidence for [#2](https://github.com/al1talq/lunlo/issues/2) and the local authoring
portion of [#6](https://github.com/al1talq/lunlo/issues/6). Keep unlock, phone
handoff, browser restrictions, signing and deployment as separate gates.

## Automated checks

From an integrated source checkout with Node, Python, Playwright and Edge available,
run these commands in PowerShell.

```powershell
node --test test/*.test.cjs
python test/desktop_smoke.py
```

For a separate integration checkout, use
`python test/desktop_smoke.py --root ..\leader`. The harness uses an ephemeral
headless Edge profile and serves UI files through the desktop host's asset handler
with Playwright request interception on a synthetic HTTPS origin.
It rejects external requests. The renderer calls the real Node store through a
test bridge, with a temporary data directory, synthetic PDF, cancelled app picker
and simulated launch callback. No OS application or website should open.
A nonzero exit requires investigation. Run with normal Python assertions enabled.

The Node renderer tests cover rejected writes, invalid session recovery and an
interrupted launch. The browser journey creates a space, edits materials, removes
the PDF from disk, checks partial Ready and reloads before starting focus. It
advances the browser clock seven minutes, checks the remaining time after reload,
cancels and confirms early exit, verifies the note, removes both materials and
reopens a second session after expiry. A fresh Node process checks saved state,
replays the original operations and tries the forgotten IDs with fresh requests.

## Manual release checks

Use a disposable Windows account with synthetic materials and an isolated browser
profile. Record the commit, artifact hash, OS build, architecture, display scaling,
test result and limitations. Keep paths, account details and document contents
out of reports. Preserve unrelated work throughout.

| Check | Procedure and required observation |
| --- | --- |
| Packaging | Install the candidate as a standard user. Start offline from its shortcut. Confirm local assets render, no seeded subjects appear and a second start cannot duplicate a launch. Check publisher/signature separately. |
| Navigation | Visit each empty planet with mouse and keyboard. Verify Create Space. At the smallest supported window and 150% scaling, check that fields and actions remain reachable, including with reduced motion. Cancel edits with Escape and verify focus returns. |
| Authoring | Try blank fields, then save a valid task. Rename the space and edit materials through Course materials. Cancel each picker and remove a saved material. Restart and confirm only committed edits remain. |
| Native Ready | Register an approved HTTPS link, disposable document and benign installed app. Keep a scratch window with unsaved text and an unrelated tab open. Press Ready twice rapidly. Check one launch per target, intact scratch text and tab, independent results and no running timer. An opened request cannot certify a login. |
| Partial failure | Move the test document before Ready. Verify its failure and continued processing of independent items. Re-register the moved document and explicitly retry. Check for accidental repeat launches of successful items. |
| Recovery | In a test build interrupt only the test process after ledger reservation and before acknowledgment. Replay the same operation. Require unknown and no automatic retry. Simulate a write failure and verify the UI never claims unsaved changes persisted. |
| Session | Start explicitly. Sleep and resume offline before the deadline, then reopen after it. Verify no deadline extension or repeat launches. Cancel an early exit, then confirm it. Save a note and verify it in the same space after a cold start. |
| Device boundaries | Check that the local timer makes no phone or browser protection claims. Test opt-in unlock, sleep/reconnect delivery and physical iPhone behavior separately when those capabilities exist. |

A renderer pass does not verify Electron preload, IPC, native dialogs, OS associations,
GPU behavior on other hardware, installer behavior or real device coordination.
Record those results independently, including any skipped steps.
