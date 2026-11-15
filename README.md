# Lunlo

**Your study space, ready.**

Lunlo is a planned study preparation companion for students using an iPhone and a Windows computer. Tell it what you intend to study, return to the right resources, and begin a focus session with selected distractions blocked.

> **Status: product planning with a website design preview.** This repository contains specifications, architecture decisions, a build backlog, and the [runnable marketing website and editable canvas](website/README.md). Native apps, device integration, and a production signup service are not implemented.

## The experience

> “Get my chemistry setup ready. I’m reviewing chapter six for 40 minutes.”

1. Save a class setup with its websites, documents, installed apps, and a first task.
2. Prepare that setup from the phone using voice, text, or a saved button.
3. Return to Windows; the companion opens the queued setup on unlock or a Ready action.
4. Start focus on the iPhone, confirm selected blocks are active, and put it away.
5. Finish with a short note about where to begin next time.

Preparation and focus are separate: preparing after school does not immediately block the phone. Lunlo's central hypothesis is that removing setup friction helps students begin before drifting into scrolling. That hypothesis still needs student validation.

## Start here

| Document | Purpose |
| --- | --- |
| [Product specification](docs/PRODUCT.md) | Audience, behavior, scope, and acceptance criteria |
| [Architecture](docs/ARCHITECTURE.md) | Components, boundaries, and decisions |
| [Shared contracts](docs/CONTRACTS.md) | Proposed cross-device interfaces |
| [Reliability and privacy](docs/RELIABILITY_AND_PRIVACY.md) | Failure handling, permissions, and sensitive data |
| [Development guide](docs/DEVELOPMENT.md) | Platform prerequisites and future workspace layout |
| [Roadmap](docs/ROADMAP.md) | Build order, milestones, and beta measures |
| [Design direction](docs/DESIGN.md) | Space theme, tone, and interaction principles |
| [Contributing](CONTRIBUTING.md) | Small, verifiable changes and pull requests |
| [Agent instructions](AGENTS.md) | Guidance for future coding agents |

## Planned platforms

- **iPhone:** SwiftUI, Apple speech recognition, and Screen Time frameworks.
- **Windows:** Tauri with React/TypeScript and narrowly scoped native commands.
- **Chrome and Edge:** a Manifest V3 extension for study tabs and website restrictions.
- **Backend:** Supabase Auth, Postgres, and Realtime; server-side intent interpretation.

These are implementation decisions, not claims of existing functionality. Native iOS development requires Mac/Xcode access. Apple distribution approval and real-device testing are launch prerequisites.

## First contribution

Use the [build issues](https://github.com/al1talq/lunlo/issues) and [milestones](https://github.com/al1talq/lunlo/milestones). Begin with platform feasibility, then prove one manually triggered connected session before introducing voice. No dependencies need installing to read or edit this foundation.

Repository visibility is private. No open-source license has been selected.
