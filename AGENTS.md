# Working on Lunlo

When the user repeats a project preference across requests, record it once in the relevant section of AGENTS.md. Update existing guidance when the user clarifies it.

## Read before changing behavior

Read README.md and docs/PRODUCT.md first. Then consult docs/ARCHITECTURE.md, docs/CONTRACTS.md, docs/RELIABILITY_AND_PRIVACY.md, and the linked issue. docs/ROADMAP.md defines implementation order.

The Windows app has a local implementation. See docs/WINDOWS.md for its scope. Do not provision cloud services, publish builds or claim additional functionality without authorization and evidence.

When coordinating the Lunlo team, use the existing Frontend, Backend, and Integration & QA terminals in Herdr. Follow the local team control board and preserve each worktree's unrelated edits. Do not spawn replacement agents.

## Product constraints

- Use the name Lunlo and tagline “Your study space, ready.”
- Build for self-directed students on iPhone and personal Windows computers first.
- Preparation must not activate phone blocking. Focus begins with a foreground iPhone action by default.
- Open approved saved resources; never let a language model generate executable commands or local file paths.
- Show device acknowledgments and partial failures honestly. A queued command is not an applied block.
- Preserve existing windows and unsaved work. Never close unrelated tabs or kill apps to prepare a workspace.
- Keep iPhone selection tokens, Windows paths, and credentials device-local. Do not collect browsing history or retain voice recordings by default.
- Windows v1 website restrictions apply to supported browser profiles, not the whole operating system.
- Keep essential communication accessible and provide a deliberate early exit.

## Mobile interface

Use the five Lunlo screens in `website/lunlo.pen` and their shared implementation in `website/src/Mobile.tsx` for the paired browser. Preserve Study, Activity, Devices, Profile and Settings, the timer, tile layout, typography, planets and dock. Keep sample data confined to the design preview. Check the actual paired screens at 390 × 844 with `node test/phone-companion.cjs --capture` after rebuilding the phone bundle.

## Windows study controls

- Keep the study screen simple. Remove duplicate controls and preserve the existing 3D artwork, camera, lighting, and motion when editing the interface.
- Start new users on the Moon with “Create Space”. Leave every planet unassigned until the student creates a space. Preserve saved spaces.
- Let students select a planet and click the selected planet to create or edit its space. Keep this action out of the top-right toolbar.
- Before and during study, use one “Course materials” button. Put opening, adding, editing, and removing materials inside its panel. Keep edit pencils inside the panel.

## Implementation and verification

- Follow issue dependencies; prove manual flows before AI and voice.
- Keep changes scoped. Update affected specifications when behavior changes.
- Define shared contracts before implementing producers and consumers. Validate messages at every trust boundary.
- Use existing credentials through approved tooling; never print secrets or commit .env files.
- When scaffolding is authorized, pin dependencies, commit lockfiles, and document actual commands.
- Run checks appropriate to the change. Do not invent passing tests or add empty build workflows.
- Windows checks do not verify iOS. Simulator success does not verify Screen Time on a physical phone.
- Report source, automated checks, real-device verification, and deployment separately.
- Do not publish, change visibility, add collaborators, spend money, or activate production services without user authorization.

## Git workflow

Use short-lived branches and focused pull requests after the initial foundation commit. Squash merge. Link an issue and report evidence and limitations. Do not require a second reviewer when working alone. Branch protection enforcement depends on GitHub plan support; see CONTRIBUTING.md.

## Inherited workspace instruction

When explicitly invoked with `/graphify`, read and use the installed graphify skill before doing anything else. Do not manufacture a graph or install graph tooling for unrelated repository setup work.

## Model choice and usage

Before each assignment, the Leader and every agent should choose the least expensive available model and reasoning level that can reliably meet the acceptance criteria. Use shell tools for mechanical checks, a lightweight model with low reasoning for routine edits and triage, and a standard coding model for implementation and tests. Reserve stronger models or high reasoning for complex cross-device changes, high-risk decisions or a specific blocker. Explain any escalation. Keep the choice stable during the task. If the session cannot switch models, say so and limit duplicate work.

Check available usage before starting another substantial task. Save tested work in small commits and push early. For authorized merges, verify main while sufficient usage remains. Leave a buffer for tests and a handoff. Never merge failing changes to meet a quota.
