# Lunlo study routines

Plan the whole study period on the phone, then work through it from Windows. The phone home opens to today's routine, its total planned time, and the named paired PC's delivery status.

## Spaces, sessions, and routines

| Item | What it contains |
| --- | --- |
| Study space | A reusable class name, default first task, and optional approved study links. |
| Study session | One study space, a specific first action for this run, and an editable duration. |
| Routine | An ordered list of study sessions and optional breaks, with an optional planned start. |

## Build a routine before getting home

1. Open **Today's routine**. Continue a draft or add the first study session. The title and total stay visible while editing.
2. Pick an existing study space or choose **New study space** from the same picker. Enter a name, first task, and any HTTPS links. **Save and add** saves the space for future routines and returns it to the current editor with a suggested duration. Local files and applications are registered from Windows.
3. Add the other subjects, edit durations, add a break if wanted, and reorder the list. Keep a direct way to move a session earlier or later alongside drag handles. Show the next action on the row and let per-session task edits stay with that routine. Saved spaces retain their defaults.
4. Choose a planned start if clock ranges would help. With no start selected, show minutes and the total. Keep clock times labeled as estimates and update them when the order or durations change.
5. Let the app save and sync complete revisions as the student edits. Show **Saved on this phone** offline, **Waiting for PC** after the service accepts the latest revision, and **Synced to [PC]** when Windows acknowledges it. Offer phone reminders at the planned start and five minutes before. [Connected study specification](CONNECTED_STUDY.md)

| Example when planning to start at 5:00 PM | Time | First action |
| --- | --- | --- |
| Chemistry | 25 min, 5:00–5:25 | Review chapter six |
| Break | 5 min, 5:25–5:30 | |
| History | 35 min, 5:30–6:05 | Outline the causes |
| Calculus | 20 min, 6:05–6:25 | Solve problems 1–5 |

That routine is 1 hour 25 minutes including the break. The clock ranges help the student plan their evening. Timers begin when the student actually starts the corresponding block.

## Work through the plan on Windows

Select **Ready** on the phone or the paired PC to start the first block on Windows. A study block opens its approved resources and shows the first task. Put the current timer and upcoming session next to the task. When a timer ends, show **Next session** or **Start break** on Windows. A student can stay with the current task or deliberately advance. Preserve unrelated tabs and open work. Show failed and uncertain launch results on the affected session.

Treat a running routine as a snapshot. Edits before Ready sync a newer plan revision. Editing a draft while a routine is running leaves the running order and its resources stable. If the PC slept through a planned time, show the synced plan when it reconnects and wait for the student’s **Ready** action.

The first build works as a shared timer after device pairing. Optional phone protection can require one foreground phone confirmation and keeps a fixed end time while the student advances study sessions from Windows.

## Review the phone concept

The first routine walkthrough shows sample data and the earlier manual delivery flow. The connected study specification defines automatic sync and Ready on both devices. Open the [clickable phone walkthrough](../design/study-routine/review.html) or the [editable Pencil canvas](../design/study-routine/study-routine.pen).

- [Routine home, composer, and new study space](../design/study-routine/home-composer-new-space.png)
- [Add a block, adjust timing and order, and confirm PC receipt](../design/study-routine/add-edit-and-received.png)
- [Reorder blocks, large Android text, and PC offline](../design/study-routine/reorder-large-text-and-offline.png)

## What to build and verify first

- Build the phone composer end to end with local draft save, session editing, and inline creation of a new study space.
- Connect one persistent phone–PC pair and sync one routine revision. Prove durable acknowledgment, reconnect, duplicate handling, and revocation.
- Verify **Ready** and **Next session** for two different workspaces with approved resources. Add the break and test the full three-subject walkthrough on both phone platforms.
- Prove native restriction expiry and escape on physical devices as a separate capability.

Try **Use last routine** next if students repeatedly build the same sequence. Preserve the old order and durations as a new editable draft. Test whether it saves setup time before adding recurring schedules.

The [research report](../storm-reports/lunlo-study-routines.md) explains the product decisions. The [proposed routine contract](ROUTINE_CONTRACT.md) defines delivery and execution, and the [acceptance matrix](ROUTINE_QA.md) lists pending checks.
