# Lunlo prototype archive

For the maintained Windows app and phone companion, use [main](https://github.com/al1talq/lunlo/tree/main). This branch preserves earlier experiments. The historical descriptions below include planned features and do not establish release support.

| Snapshot | Original work |
| --- | --- |
| [Browser handoff](https://github.com/al1talq/lunlo/tree/337282146b18d696aaf1f33bcc4429185411d1c5) | #13 |
| [Mobile home](https://github.com/al1talq/lunlo/tree/0901060a857bdb715c94f498ffd13b05a5f9691b) | #14 |
| [Study routines](https://github.com/al1talq/lunlo/tree/b6282aa46160d0414dbca4d85d658bc880f7c9d6) | #15 |
| [Connected study](https://github.com/al1talq/lunlo/tree/4baef7911d6325deabf83adf1287b047da2b965b) | #16 |
| [Mobile settings and planets](https://github.com/al1talq/lunlo/tree/9989d3d) | #18 |

## Historical connected study notes

**Your study space, ready.**

Lunlo helps students using an iPhone or Android phone and a personal Windows PC start studying with the right materials and a clear first task. Install Lunlo on both devices, sign in to the same account, and approve your PC once from the phone. The pairing survives restarts and reconnects without a pairing code.

## Run the developer prototype

The local browser prototype tests class setup, **Prepare**, **Ready**, the shared focus timer, and resume notes on one trusted network. The installed apps and persistent pairing are the next product milestone. [Product specification](docs/PRODUCT.md)

With Node.js 24 installed, run this from the repository root.

```powershell
npm.cmd start
```

Open [Lunlo on Windows](http://127.0.0.1:4173) in a browser. Create a class and use **Open phone preview** to try both screens locally. For a real phone, stop the local server and run `npm.cmd run start:lan`. Open the LAN URL shown in the Windows pairing panel in Safari on iPhone or Chrome on Android, then enter the pairing code. Keep the Windows server running while using the phone.

The preview's temporary access code and browser timer are specific to the prototype. [Local setup and verification](docs/DEVELOPMENT.md) · [Prototype API](docs/BROWSER_PROTOTYPE.md)

## Planned experience

1. Save reusable study spaces with the resources and first task for each class.
2. Build a routine on the phone with timed sessions, optional breaks, and phone reminders. Lunlo syncs the plan to the paired PC.
3. Choose **Ready** on either device to begin. Use **Next session** on Windows to work through the plan.
4. Choose optional phone protection where supported and confirm on the phone if prompted.
5. Finish with a short note about where to begin next time. [Connected study specification](docs/CONNECTED_STUDY.md)

## Project references

- [Product](docs/PRODUCT.md), [architecture](docs/ARCHITECTURE.md), [shared contracts](docs/CONTRACTS.md), and [reliability and privacy](docs/RELIABILITY_AND_PRIVACY.md)
- [Roadmap](docs/ROADMAP.md), [design direction](docs/DESIGN.md), and [marketing website and editable canvas](website/README.md)
- [Contributing](CONTRIBUTING.md), [agent instructions](AGENTS.md), and [GitHub build issues](https://github.com/al1talq/lunlo/issues)

Repository visibility is private. No open-source license has been selected.
