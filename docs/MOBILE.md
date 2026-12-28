# Lunlo Mobile

The standalone app keeps study spaces, focus and break timers, activity, profile preferences and resume notes on the device. No account is required. The Windows companion is a separate [paired experience](PHONE.md).

## Download from GitHub

1. Open [Lunlo.html](../downloads/Lunlo.html) and choose **Download raw file**. Save it as `Lunlo.html`.
2. Open the file in a browser that runs local HTML. Keep it in the same location and browser. Some mobile file viewers only preview the file or show its source. For iPhone use the hosted home-screen version when available.
3. Tap **Focus** for a timer or **Prepare** to create your first space and choose a task. Preparing leaves the timer idle.
4. Pause and resume as needed. **End focus** asks for confirmation. Add a **Resume note** for next time and check **Activity**.

The single file embeds the app, artwork, fonts and licenses. No installer, device configuration profile or external scripts are required. The download is a browser app. It cannot enforce iOS Screen Time or Windows restrictions.

## Install a hosted copy

Open the HTTPS deployment in Safari and use **Share → Add to Home Screen**. In Chrome on Android, use **Install app** or **Add to Home screen**. Allow the initial page to finish loading online. Reopen from the icon and check offline access before relying on it. The downloadable file and installed copy can have different local storage.

## Data and recovery

- Lunlo saves data in local browser storage. It does not send study spaces, notes or history to a cloud account. Hosting providers can receive normal page requests. Clearing browser data, moving the file or switching browsers can remove access to saved data.
- **Settings → Export study history** saves a CSV of completed study time. It does not back up spaces, notes or preferences. **Clear local data** resets the standalone app after confirmation. It leaves any exported files and the Windows app untouched.
- The timer uses a saved deadline and catches up on reopening. Sleep and background restrictions can delay sounds. This release has no background notification guarantee.
- For support, [report an issue](https://github.com/al1talq/lunlo/issues/new/choose) with OS, browser, standalone or paired mode, and steps. Omit private notes, codes and tokens.

## Reproduce the standalone build

With Node 24, run these commands from the repository root.

```sh
npm ci
npm --prefix website run build:mobile
npx playwright install chromium webkit
node test/mobile-release.cjs
```

The build writes `website/dist/Lunlo.html` and a static installable site under `website/dist/mobile-app`. Deploy the latter on a dedicated HTTPS origin. Copy the tested HTML file to `downloads/Lunlo.html` when updating the GitHub download. The browser test covers both outputs, including an offline reload, fresh history, preparation, focus, pause, early exit, notes and data removal.
