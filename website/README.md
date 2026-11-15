# Lunlo website design preview

The Lunlo marketing website and editable pen.dev canvas. This preview includes Home, How it works, The idea, FAQs, and Join waitlist pages, a decorative 3D moon, animated meadow and sky, responsive layouts, and reduced-motion support.

The waitlist validates input and previews completion. It does not send or store email addresses. Native apps, phone blocking, Windows integration, accounts, and a signup service are not implemented by this website.

## Run locally

Use Node.js 22.12 or newer and npm. From the repository root:

```powershell
cd website
npm ci
npm run dev
```

Open the local URL printed by Vite. To build and preview production output:

```powershell
npm run build
npm run preview -- --port 4173
```

On Windows, after installing dependencies and building, double-click `Open Lunlo Preview.cmd` to start and open the preview.

## Design and verification

- Open `lunlo.pen` in pen.dev. Keep it beside `public/` so its image references resolve. Live browser nodes use local preview URLs and need the preview server running.
- `DESIGN.md` records visual direction; `PRODUCT.md` records website scope and constraints.
- `QA.md` contains the prior design review history. Its local screenshot and browser-profile paths are not included in the repository.
- `npm run build` checks TypeScript and creates production output; `npm run lint` checks the source. Both passed when this design was packaged. Vite reports a size advisory for the Three.js chunk.
- Optional scripts in `tools/` use a local Chrome debugging session. They are manual review helpers, not an automated test suite.

Assets and locally hosted font license/source files are included in `public/`. A deployed server must serve `index.html` for client-side routes such as `/the-idea` and `/waitlist`.
