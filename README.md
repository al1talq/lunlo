# Lunlo

**Your study space, ready.**

Lunlo helps students using an iPhone or Android phone and a personal Windows PC start studying with the right materials and a clear first task.

## Run the local MVP

The MVP uses one Windows host and one phone on the same trusted Wi-Fi network. It saves class setups with HTTPS study links, queues a class from the phone, and opens the first saved link when the student presses **Ready** on Windows. Both screens show the same focus timer. Students can end early and save a short note for next time.

With Node.js 24 installed, run this from the repository root.

```powershell
npm.cmd start
```

Open [Lunlo on Windows](http://127.0.0.1:4173) in a browser. Create a class and use **Open phone preview** to try both screens locally. For a real phone, stop the local server and run `npm.cmd run start:lan`. Open the LAN URL shown in the Windows pairing panel in Safari on iPhone or Chrome on Android, then enter the pairing code. Keep the Windows server running while using the phone.

The local MVP is browser-based and provides a timer without app or website blocking. Native protection and cloud sync are planned. [Local setup and verification](docs/DEVELOPMENT.md) · [Local API contract](docs/LOCAL_MVP.md)

## Planned experience

1. Save a class setup with its websites, documents, installed apps, and a first task.
2. Prepare that setup from the phone using voice, text, or a saved button.
3. Return to Windows and choose **Ready** or enable opening on unlock.
4. Start focus on the phone. Where supported, confirm that the selected distractions are blocked.
5. Finish with a short note about where to begin next time.

## Project references

- [Product](docs/PRODUCT.md), [architecture](docs/ARCHITECTURE.md), [shared contracts](docs/CONTRACTS.md), and [reliability and privacy](docs/RELIABILITY_AND_PRIVACY.md)
- [Roadmap](docs/ROADMAP.md), [design direction](docs/DESIGN.md), and [marketing website and editable canvas](website/README.md)
- [Contributing](CONTRIBUTING.md), [agent instructions](AGENTS.md), and [GitHub build issues](https://github.com/al1talq/lunlo/issues)

Repository visibility is private. No open-source license has been selected.
