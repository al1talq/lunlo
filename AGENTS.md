# Working on Lunlo

## Read before changing behavior

Read README.md and docs/PRODUCT.md first. Then consult docs/ARCHITECTURE.md, docs/CONTRACTS.md, docs/RELIABILITY_AND_PRIVACY.md, and the linked issue. docs/ROADMAP.md defines implementation order.

This is currently a documentation-only foundation. Do not scaffold applications, install dependencies, provision cloud services, or claim implemented functionality unless the active user task authorizes that work.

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
