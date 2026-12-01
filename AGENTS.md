# Working on Lunlo

## Read before changing behavior

Read README.md and docs/PRODUCT.md first. Then consult docs/ARCHITECTURE.md, docs/CONTRACTS.md, docs/RELIABILITY_AND_PRIVACY.md, and the linked issue. docs/ROADMAP.md defines implementation order.

The product is an installed iPhone or Android app and an installed Windows companion. Approve the device pair once through the shared account. Keep the pairing across restarts and reconnects. The [browser prototype](docs/BROWSER_PROTOTYPE.md) is a development tool for the manual flow.

## Product constraints

- Use the name Lunlo and tagline “Your study space, ready.”
- Build for self-directed students on iPhone and Android phones with personal Windows computers. Verify mobile behavior separately on iPhone and Android.
- Preparation must not activate phone blocking. Focus begins with a foreground phone action by default. Native controls require platform-specific verification.
- Open approved saved resources; never let a language model generate executable commands or local file paths.
- Show device acknowledgments and partial failures honestly. A queued command is not an applied block.
- Preserve existing windows and unsaved work. Never close unrelated tabs or kill apps to prepare a workspace.
- Keep native phone selections, Windows paths, and credentials device-local. Do not collect browsing history or retain voice recordings by default.
- Windows v1 website restrictions apply to supported browser profiles, not the whole operating system.
- Keep essential communication accessible and provide a deliberate early exit.

## App design skills

Use `apple-design` as the primary skill for every Lunlo UI and UX task across iPhone, Android, and Windows. Read its `SKILL.md` and the relevant references before planning, designing, implementing, or reviewing an interface. If the installed skill is unavailable, use the upstream copy. [Apple Design skill](https://github.com/dickwu/apple-design-skill/blob/main/SKILL.md)

Apply the skill's design principles across the apps. Use the Apple Human Interface Guidelines for iPhone and follow Android and Windows conventions for their native controls and navigation. Read Lunlo's [product specification](docs/PRODUCT.md) and [design direction](docs/DESIGN.md) for project context. [Apple Human Interface Guidelines](https://developer.apple.com/design/human-interface-guidelines/)

Use `impeccable` as a supporting skill for targeted critique and polish. [Impeccable](https://github.com/pbakaus/impeccable)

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

## Team coordination and Graphify

- The Lead owns the contract, integration, and GitHub pull request. Give each worker explicit paths and keep one active writer per path. Use Sol for implementation and QA by default. Keep Astra use exceptional to protect the project's Codex usage budget.
- Keep each agent on its current model during an assignment. Choose **Keep current model** on advisory prompts. Switch only when availability, a hard usage limit, or a specific unresolved blocker makes it necessary. Record why the change was needed.
- Use Graphify for codebase questions and to refresh the local source graph after structural changes. Follow the installed graphify skill. Use the code-only extraction documented in [Development](docs/DEVELOPMENT.md) for routine work.
