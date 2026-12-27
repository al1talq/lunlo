# Phone handoff · Windows 0.2.0

The browser companion runs inside the Windows app. It shares a timer and a single pending preparation with one browser. Windows stays in charge of opening materials. No account, hosted service or phone installation is involved.

## Shared mobile interface

The paired browser and the website preview use the screens in `website/src/Mobile.tsx` from the Lunlo Pen design. The Windows app serves a local build with the phone client, fonts and planets. Root `npm ci` installs the locked website dependencies and builds the bundle. After editing the mobile sources, run `npm run build:phone` at the root and restart the listener.

**Study**, **Activity**, **Devices**, **Profile** and **Settings** share the same navigation. Tap the PC indicator for Devices. The paired dashboard starts with the spaces Windows supplies and an empty history. Completed sessions include the PC completion timestamp in milliseconds so Activity can count early exits once. Activity, notes, names, planet choices and preferences stay in browser storage for this address. Changing port, browser or device can show a different history. Disconnect on Windows to revoke pairing. Clearing site data removes local history.

## Focus or Prepare

Tap **Focus** with no preparation to start a phone-only countdown using the duration in Settings. Pause, resume or end it on the phone. This leaves Windows idle.

Tap **Prepare** to choose a task and duration for Windows. After submitting, choose **Ready** on the PC. Then **Focus** starts the shared countdown.

## On one PC

1. Save a space. Open **Settings → Connect phone**. By default the address begins with `http://127.0.0.1` and works only on that computer.
2. Open that address in a new browser tab. Enter all eight digits shown in Settings. Close the Settings dialog, leaving Lunlo open.
3. Tap **Study spaces**, select a class, edit the first task and minutes and press **Prepare session**. Check the request on Windows. Nothing launches until you choose **Ready** there.
4. Review any failed launches on the PC. Choose **Focus** on the phone page. Both screens use the same deadline. End early with confirmation or let time run out. Finish on Windows and save an optional note.
5. **Settings → Disconnect** stops the listener and revokes access. Closing just the tab does not revoke access. To pair again after closing the tab, losing the code or five incorrect attempts, disconnect and reconnect from Windows.

After the fifth incorrect code the phone pauses pairing immediately. In PC Settings choose **Disconnect**, then **Connect phone**. Open the displayed address again, even if it looks the same, and use the new code.

## On a private network

This developer setup needs a private IPv4 address assigned to the PC and a TLS certificate trusted by the phone with that IP in its subject alternative names. Keep the PEM key outside the repository and readable only by its owner. Do not bypass certificate warnings. Use a trusted private network with both devices connected and TCP 4173 reachable from the phone. No port forwarding is needed.

Close Lunlo first. In a new PowerShell window, replace the sample address and paths with your own, then start from the repository root.

```powershell
$env:LUNLO_PHONE_IP = '192.168.1.42'
$env:LUNLO_PHONE_CERT = 'C:\private\lunlo-cert.pem'
$env:LUNLO_PHONE_KEY = 'C:\private\lunlo-key.pem'
npm.cmd start
```

Alternatively launch the unpacked `dist\win-unpacked\Lunlo.exe` in that shell. Use **Connect phone** and open the displayed HTTPS URL on the phone. If startup fails, check the address, key, certificate and port. Close the shell to discard the environment settings. Lunlo does not install certificates or change firewall rules.

## Local contract v1

- The listener starts only on request. One successful JSON POST to `/pair` with an eight-digit string field `code` returns a random bearer token. The phone keeps it in session storage. A refresh in the same tab can resume when session storage is available. When storage is blocked the phone shows a warning and keeps access in memory only until the page closes or reloads. A new listener needs a new pairing.
- Authenticated GET `/state` and POST `/action` return version 1, assigned spaces (planet slot, revision, name, first task, minutes) and an optional preparation. A preparation carries its ID, slot, task, minutes, observed status and optional UTC epoch millisecond deadline. Names and tasks are shared as typed. Keep sensitive text out of those fields. Notes, resource lists and launch targets stay on Windows.
- Prepare requires the current revision, 1–92 characters of task text, an integer duration of 15–120 minutes and a null replacement ID or the exact queued ID after confirmation. Editing the setup invalidates the queue. Cancel requires its ID. Pending requests expire at PC local midnight, disconnect or app exit. Connecting cancels local next-unlock preparation and disables it while connected.
- Windows claims the displayed ID once and persists launch intents before opening local registrations. The phone sees queued, ready, partial or failed. Details remain on the PC. Start and end requests carry the matching ID. The phone waits for Windows to save the timer change. Check Windows if confirmation fails. Windows sets the deadline. The phone uses the PC time in the `X-Lunlo-Time` response header (Unix milliseconds) on each successful state or action request. It counts elapsed time between updates and resynchronizes on reconnect. Network delays can make the display lag briefly. Keep the PC clock accurate.
- An active PC timer survives disconnect and restart. A new pairing cannot take over that timer. If the network drops, end it on Windows. No phone or browser restrictions are applied. There is no durable remote queue or cross-network synchronization.

## Checks

Run `node test/phone-flow.cjs` for the Electron/API test with a mocked URL launch, and `node test/phone-browser.cjs` for a phone-sized Edge walkthrough with a temporary PC profile. Add `--capture` to the latter to refresh README images. Both use loopback. Test trusted HTTPS, sleep, reconnect and early exit on a physical iPhone before claiming device support.

### Reconnect and timing checks

Run `node --test test/phone-clock.test.cjs test/phone-https.test.cjs` with Node 24 and OpenSSL 3 on PATH. The HTTPS test creates a temporary certificate for 127.0.0.1, trusts it only in the test client and removes the files afterward. It skips when OpenSSL is absent. The simulated phone tests cover clock skew and input during a background refresh.

On a physical phone, record the Windows build, phone OS, browser and outcome for each step.

1. Connect on private Wi-Fi with a trusted certificate. Confirm the displayed IP matches the certificate. Pair, then check that a second browser cannot reuse the code.
2. Tap **Focus** during a slow refresh. Expect one request if the session is unchanged. If the PC changed the session, review it before trying again.
3. Disconnect Wi-Fi during focus, sleep the phone for a minute and reconnect. Confirm the countdown catches up to the PC and no materials launch again.
4. Confirm early exit on the phone and check the Windows acknowledgment. Repeat with the PC disconnected and verify that the phone reports lost access. End the timer on Windows.
5. Disconnect and reconnect from Windows. Verify that the old tab cannot access the new session and a fresh code works.

### Browser check without Windows

With the locked Playwright dependency installed, run `npx playwright install chromium --only-shell` followed by `node test/phone-companion.cjs`. This runs the real phone page and HTTP listener on loopback with simulated PC observations. It exercises a phone clock one hour ahead, loss of connectivity, reload, both early-exit choices and preservation of saved defaults. An unrelated class edit keeps the current draft. Changing the selected class or its queued session requires review before resubmission. This check does not open materials or require Electron.
