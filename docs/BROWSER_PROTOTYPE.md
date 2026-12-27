# Lunlo browser prototype contract

This developer prototype runs a dependency-free Node 24 server on Windows and uses the browser to test the manual study flow. It opens saved HTTPS study links and coordinates a timer. Preparation, **Ready**, and **Start focus** are distinct actions. Installed clients use the persistent device pairing in the [product specification](PRODUCT.md).

## Run and access

The server starts on `127.0.0.1:4173` by default. `--lan` listens on IPv4 LAN interfaces. `LUNLO_PORT` and `LUNLO_DATA_DIR` override the port and state directory. The default state directory is `.lunlo/` under the checkout and contains `state.json`. Keep this single-user demo on a trusted LAN. The transport is local HTTP.

Desktop privileges come from an exact loopback Host and loopback connection. Loopback desktop setup links to `/?view=phone` for same-PC testing. Phone requests set `X-Lunlo-Code` to the ephemeral code from desktop pairing, including for the local phone preview. The code has 16 hexadecimal characters and accepts either letter case. Keep the code in session storage. An incorrect code always returns 401. Static assets are public and API responses are never cached. No CORS. Reject unexpected Host and Origin values. POST requests require JSON and a bounded request size.

Backend exports `createLunloServer({ dataDir, allowLan = false, now = () => new Date() })` from `src/server.js`, returning a Promise of an unbound Node HTTP server. The test runner may listen on an ephemeral loopback port. The CLI starts only when invoked directly. Pairing URLs use the actual bound port.

## State

Each successful API call except pairing returns the current state. Timestamps are ISO 8601 UTC strings. `serverNow` lets the UI adjust the displayed countdown for local clock skew.

- `{role, serverNow, workspaces, preparation, focus}`. The role is `desktop` or `phone`. Preparation and focus start as `null`.
- A workspace is `{id, name, task, links, note}`. Links are an ordered array of `{label, url}`. The server accepts one to five HTTPS links without embedded username or password. A new workspace has an empty note.
- A preparation is `{id, workspaceId, workspace, status, queuedAt, expiresAt, readyAt}`. The snapshot in `workspace` preserves the queued task and links if the workspace is edited. Status is `queued`, `ready`, or `expired`. `readyAt` is null until Ready. Queue entries expire at the end of the Windows host's calendar day. A later queue request replaces the previous preparation. Repeating a queued request for the same workspace reuses that queued entry.
- Focus is `{id, workspaceId, task, status, startedAt, endsAt, endedAt}`. Status is `active`, `ended`, or `expired`. `endedAt` is null while active. The timer's fixed end time is persisted and has no effect on OS or browser access.

## HTTP endpoints

| Method and path | Role | Request or response |
| --- | --- | --- |
| `GET /api/pairing` | Desktop | Returns `{code, urls}`. `urls` is an array of phone-page URL strings for the LAN, or an empty array in default mode. |
| `GET /api/state` | Both | Returns the current state. |
| `POST /api/workspaces` | Desktop | `{id?, name, task, links}`. Omit ID to create. Supply an existing ID to edit while preserving its note. |
| `POST /api/prepare` | Phone | `{workspaceId}`. Queue the current snapshot. |
| `POST /api/ready` | Desktop | `{preparationId}`. Transitions the matching queued entry once. |
| `POST /api/focus/start` | Phone | `{workspaceId, minutes}`. Minutes must be an integer from 1 to 120. Only one active timer. |
| `POST /api/focus/end` | Phone | `{sessionId}`. End the matching active timer early. |
| `POST /api/note` | Both | `{workspaceId, note}`. Save or clear the note. |

Errors return JSON `{error}` and a relevant 4xx or 5xx status. Missing credentials return 401, a disallowed role returns 403, a missing referenced object returns 404, and a stale action or timer conflict returns 409. A second Ready request for the same preparation returns 409. The UI opens the first link only after a successful Ready response, using a tab reserved by the user gesture. If unavailable, leave the saved URLs visible as explicit links. Ready records workspace state. The UI can say it requested a browser launch and cannot affirm that a third-party page loaded.
