# Lunlo phone and Windows acceptance matrix

Physical-device checks are pending. Run the scenarios on iPhone and Android with a paired Windows PC.

| Check | Exercise | Expected result | Status |
| --- | --- | --- | --- |
| Ready and reminders | Plan a routine, enable both reminders, and observe the phone at five minutes before the planned start and at the start time. Tap a reminder and test **Ready** from the phone and from Windows. | The reminders show the planned time and open the plan. The routine starts once after Ready from either device. | Pending |
| Reminder permissions and edits | Deny notification permission, then allow it and move the planned start. Make another edit after the five-minute reminder would already have passed, then cancel the plan. | The plan and Ready remain usable when permission is denied. An edited plan replaces pending notifications, elapsed reminders are skipped, and cancel removes both reminders. | Pending |
| PC unavailable at Ready | Select phone Ready with the PC asleep or offline. Wait until the start request expires, then reconnect the PC. | The saved plan remains available. Windows launches resources only after a fresh Ready. | Pending |
| Stale or competing revisions | Save an edit on the phone while Windows has the previous revision. Try PC Ready after the newer service revision arrives. Then press Ready on both devices for the same revision. | Windows surfaces the newer plan for review. Competing starts for one revision return the same run. | Pending |
| Synchronized start and phone protection | Start from Windows, then confirm phone protection on the phone. Repeat with the phone offline, with confirmation delayed, and with confirmation timing out. | Both devices show the same session and fixed end time. Phone protection has a separate, truthful acknowledgment state. Offline or timed-out confirmation does not appear as acknowledged protection. | Pending |
| Duplicate and delayed Ready | Double-select Ready, then retry after delaying the response or reconnecting. | The session starts once. Retries preserve its start and end times and do not create a second session. | Pending |
| Instagram and browser Reels | Enable an authorized Instagram pause on the phone. Separately test Reels filtering in a supported desktop browser while opening other Instagram content and Reels in the phone app. | The phone pause applies to the whole Instagram app. Browser filtering applies to Reels surfaces in the supported browser and does not report the phone app as filtered. | Pending |
| Fixed expiry and early exit | Start a timed session, disconnect a device, and observe the scheduled end. In a separate run, choose early exit and confirm it. | The session ends at its original fixed expiry despite disconnect or reconnect. Confirmed early exit ends it promptly and the end state synchronizes when devices reconnect. | Pending |
| Planet button legibility and touch | Inspect the planet button at default and large text sizes. Operate it by touch on each phone. | Its label or meaning is clear, text and contrast remain legible, and the control is easy to tap without activating adjacent controls. | Pending |

## Evidence

| Evidence type | Check | Status |
| --- | --- | --- |
| Design concept | Visually inspected the two boards and exercised the 390 px Chrome walkthrough with both Ready paths, reminders, simulated sync and reconnect, and distinct phone protection controls. | Checked in concept |
| Physical devices | Record device models, OS versions, app builds, network conditions, timestamps, and results on a physical iPhone, Android phone, and Windows PC. Verify reminders, phone protection acknowledgment, touch access, fixed expiry, and early exit in each applicable configuration. | Pending |
