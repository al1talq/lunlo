<div align="center">

<img src="apps/desktop/lunlo.png" width="76" alt="">

# Lunlo

**Your study space, ready.**

Pick a class on your phone. Open its materials on Windows. Start when you’re ready.

[Download mobile](https://github.com/al1talq/lunlo/raw/refs/heads/main/downloads/Lunlo.html) · [Windows setup](#quick-start) · [Connect a phone](docs/PHONE.md) · [Windows guide](docs/WINDOWS.md) · [Roadmap](docs/ROADMAP.md)

![A saved Chemistry space on the Moon in Lunlo for Windows](docs/images/orbit.jpg)

</div>

## Standalone mobile

[Download Lunlo.html](https://github.com/al1talq/lunlo/raw/refs/heads/main/downloads/Lunlo.html) and open it in a browser that supports local HTML. Use **Focus** immediately or **Prepare** to create a space. It runs offline, keeps data in the browser and needs no Windows PC. See [mobile installation, limitations and privacy](docs/MOBILE.md).

## Quick start

On Windows x64 with Node.js 24, run these commands from the repository root.

```powershell
npm.cmd ci
npm.cmd start
```

Click the Moon and create a space. Add a link, document or app under **Course materials**. Choose **Enter space** and **Ready** to open your saved materials. Leave a note when you finish so you know where to pick up next time.

## Phone dashboard

<table>
<tr>
<td width="20%"><img src="docs/images/mobile-study.jpg" alt="Lunlo Study"></td>
<td width="20%"><img src="docs/images/mobile-activity.jpg" alt="Lunlo Activity"></td>
<td width="20%"><img src="docs/images/mobile-devices.jpg" alt="Lunlo Devices"></td>
<td width="20%"><img src="docs/images/mobile-profile.jpg" alt="Lunlo Profile"></td>
<td width="20%"><img src="docs/images/mobile-settings.jpg" alt="Lunlo Settings"></td>
</tr>
</table>

Use **Study spaces** to choose a class. Tap the PC indicator for **Devices**. Activity, profile and preferences are stored in this browser.

## From phone to desk

<table>
<tr>
<td width="25%"><img src="docs/images/prepare.jpg" alt="Prepare sheet for a 35-minute chemistry task"></td>
<td width="50%" align="center"><img src="docs/images/ready.jpg" alt="Windows waiting for the student to choose Ready"></td>
<td width="25%"><img src="docs/images/focus.jpg" alt="Phone timer during the shared session"></td>
</tr>
<tr>
<td><strong>1 · Prepare</strong><br>Pick a task and duration for today.</td>
<td><strong>2 · Ready</strong><br>Review the request on Windows. Only the PC can open your saved materials.</td>
<td><strong>3 · Focus</strong><br>Start a shared timer or end it early.</td>
</tr>
</table>

**Try it on one PC.** Choose **Settings → Connect phone**. Open the displayed address in a browser on that PC and enter the single-use code. For a separate device, follow the [private network and TLS setup](docs/PHONE.md#on-a-private-network).

The phone captures show the paired Chromium interface with simulated PC observations. The Ready image shows Windows. The browser companion is experimental. Native iPhone shields, website blocking, voice control and cloud sync are still on the roadmap.

## Inside the project

| Area | Start here |
| --- | --- |
| Windows companion | [Source](apps/desktop) · [Build and verify](docs/WINDOWS.md) |
| Phone browser | [Phone entry](website/src/Companion.tsx) · [Shared mobile screens](website/src/Mobile.tsx) · [Pairing and limitations](docs/PHONE.md) |
| Design previews | [Website and mobile concept](website/README.md) · [Desktop artwork](soft-orbit/refined/README.md) |
| Product | [Study flow](docs/PRODUCT.md) · [Design](docs/DESIGN.md) · [Issues](https://github.com/al1talq/lunlo/issues) |
| Engineering | [Architecture](docs/ARCHITECTURE.md) · [Contracts](docs/CONTRACTS.md) · [Privacy](docs/RELIABILITY_AND_PRIVACY.md) |

Run `npm.cmd test` for the Node suite. See the [contribution guide](CONTRIBUTING.md) before opening a pull request.

[MIT license](LICENSE) · [Third-party notices](LICENSES)
