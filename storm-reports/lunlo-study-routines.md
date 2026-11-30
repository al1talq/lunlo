# Lunlo routine-first app research

Build a short planning flow that students can finish away from the PC. The phone assembles reusable study spaces into an ordered routine. The Windows companion takes over once the student sits down. One send can carry Chemistry, a break, History, and Calculus with different durations. The student advances from the computer.

This recommendation assumes that “multiple subjects at once” means planning them together and studying them in order. For timing, start with durations and an optional estimated start. The product question to test is whether that approach shortens setup and reduces trips back to the phone.

## Planning and starting work

Gollwitzer and Brandstätter found that specifying when and where to act could help people carry out difficult intentions in their studies. Lunlo can apply the idea in a narrow way by tying an arrival cue to one visible action, such as “When I sit down, open chapter six and answer question 1.” The study setup can include a resource and a concrete task. The student can edit that task for tonight without changing the reusable space. [Implementation intentions and effective goal pursuit](https://sparq.stanford.edu/sites/g/files/sbiybj19021/files/media/file/gollwitzer_brandstatter_1997_-_implementation_intentions_effective_goal_pursuit.pdf)

Structured already presents tasks on a visual timeline, and Sunsama combines estimated durations with placing tasks on a calendar. They provide precedents for ordering work and exposing total load. Lunlo's distinctive job is to connect the plan to the named Windows PC and make the first resource and task immediately available there. Begin with a compact ordered list, a total, and one send action. A full calendar becomes useful only if students need to plan around existing commitments. [Structured product listing](https://apps.apple.com/us/app/structured-daily-planner-todo/id1499198946) · [Sunsama timeboxing](https://help.sunsama.com/docs/getting-started/basics/timeboxing-the-basics/)

The cost of the first routine is the main uncertainty. Asking for a class, task, duration, and links for every session would create repeated setup. Make the picker show saved spaces with their default task already filled in, then suggest 25 minutes as an editable starting value. Let a student create a new space inside the picker with the minimum required information. Test whether a student understands when an edit applies to tonight versus the reusable space.

## Timing and transitions

Research on the planning fallacy found optimistic estimates of people's own task completion times. Show planned durations and optionally calculate estimated clock ranges. If someone starts late, the Windows timeline can reflect the actual start. Finishing a timer should open a choice to move on while keeping the current materials and task in view. [Buehler, Griffin, and Ross on task completion estimates](https://web.mit.edu/curhan/www/docs/Articles/biases/67_J_Personality_and_Social_Psychology_366%2C_1994.pdf)

Switching between laboratory tasks carries an observable time cost. That evidence provides a reason to keep each block's goal stable and put the next action in a predictable place. It gives no basis for a claim about grades. Let the student decide when to move on from Windows. A case with two subjects and one switch is enough to test whether automating the resource handoff helps. [Rubinstein, Meyer, and Evans on task switching](https://www.apa.org/pubs/journals/releases/xhp274763.pdf)

Break findings are mixed. Biwer and colleagues observed better mood measures and similar task completion with preset breaks in their study. Later, Smits and colleagues found no group differences in task completion, productivity, or flow across the break strategies they compared. Make breaks optional and adjustable. Use a 5-minute break as a suggestion if the student requests one, and avoid presenting 25/5 as a universal best schedule. [Biwer et al. on regulated study breaks](https://onlinelibrary.wiley.com/doi/pdfdirect/10.1111/bjep.12593) · [Smits et al. on self-regulated, Pomodoro, and Flowtime breaks](https://pmc.ncbi.nlm.nih.gov/articles/PMC12292963/)

## Interaction and accessibility

The home should answer three questions on first glance: what am I studying, how much time have I planned, and has my PC received it? The composer can reveal duration controls and optional clock times on demand. Use the planet art as a memory cue alongside a written class name and keep the card text easy to scan. A confirmation of the final subject order is useful when the student sends or replaces a plan.

Reordering is a core interaction. Design a **Move earlier** and **Move later** action as well as drag. Let rows grow and text wrap at large system text sizes. Keep the duration and readiness understandable through text and accessibility labels, even if color and artwork cannot carry meaning. Apple calls out adaptable text in its accessibility guidance, and W3C's dragging guidance provides a clear interaction pattern for an equivalent direct action. [Apple accessibility guidance](https://developer.apple.com/design/human-interface-guidelines/accessibility?changes=____5_8_2) · [W3C dragging movements guidance](https://www.w3.org/WAI/WCAG22/Understanding/dragging-movements.html)

## Product and platform boundary

Planning at school or on the move must work across network changes. Save a local draft first. Once sent, let the service store a stable revision so the PC can fetch it after sleep. Acknowledgment is what lets the phone distinguish **Waiting for PC** from **Received on PC**. The student's Ready action should be the moment approved resources start opening. This keeps a planned clock time useful even when actual arrival slips.

Separate the duration of each study block from native phone restrictions. Apple documents a 15-minute minimum for a monitored Device Activity interval, an end callback tied to device use, and best-effort delivery of background notifications. A short adjustable break is straightforward in the routine timer. Native protection needs its own foreground authorization, end time, and physical-device verification. Build the routine to work from Windows with the phone in a pocket after the optional one-time focus start. [Apple Device Activity interval minimum](https://developer.apple.com/documentation/deviceactivity/deviceactivitycenter/monitoringerror/intervaltooshort) · [Apple end callback](https://developer.apple.com/documentation/deviceactivity/deviceactivitymonitor/intervaldidend%28for%3A%29) · [Apple background notification delivery](https://developer.apple.com/documentation/usernotifications/pushing-background-updates-to-your-app)

## How to test the direction

1. Ask five consenting adult students to plan two subjects using a saved space and a new space. Have them change the second duration, insert an optional break, and predict when Windows will open a resource. Observe how long setup takes, which labels they understand unaided, and where they need help.
2. Give the same students a late-arrival scenario and a sleeping PC. Check whether they can recover from a pending handoff and start the first academic action from Windows. Count how many times they need the phone during study and ask whether the transition felt predictable.
3. Compare durations-only with optional start-time estimates. If most students can produce a useful routine without choosing a clock time, keep the time picker secondary. Try **Use last routine** only after observing repeated manual entry of the same sequence.
4. Keep the existing beta measure of time to the first academic action. Add first-plan creation time, successful routine delivery, and phone returns during a run. Try a follow-up run against each student's usual approach. Use the small study to guide interface changes while keeping timing, device enforcement, and learning outcomes separate.

The available research supports design hypotheses about cues, planning, and autonomy. Student outcomes, phone-to-PC reliability, and the usability of the installed apps still need direct evidence from Lunlo testing.

See the [native routine flow and build order](../docs/STUDY_ROUTINES.md).
