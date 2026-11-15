# Space website revision review

## Verified

- [x] Replace site Get Lunlo calls to action with Join waitlist.
- [x] Add home, How it works, The idea, FAQs, and Join waitlist routes and shared navigation.
- [x] Preserve the interactive 3D moon and reduced-motion handling.
- [x] Add dark space surfaces, sparse stars, icy blue type, and lunar horizon.
- [x] Keep product examples labeled as planned/illustrative.
- [x] Separate Windows preparation from activation of iPhone focus.
- [x] Add labeled email/platform fields and required native email validation.
- [x] Make waitlist preview status explicit before and after form completion; no email sent or stored.
- [x] TypeScript and Vite production build.
- [x] ESLint.
- [x] Run Impeccable detector once. Instrument Sans triggers the Inter substring check; new palette/type advisories refer to the previous design snapshot.

- [x] Source-only finish review: all five reported findings addressed (contrast, keyboard focus, form focus transitions, revision records, and step heading structure).
- [x] All five local routes respond with HTTP 200 and the application entry. This is server verification only.
- [x] Keep browser profile and review artifacts out of the Vite watcher to avoid EBUSY crashes.

## Outstanding visual and interaction checks

- [ ] Inspect all five rendered routes on desktop and phone.
- [ ] Check 320, 390, 768, 1024, and 1440 pixel widths for clipping and alignment.
- [ ] Exercise mobile menu, FAQ disclosures, and invalid/valid form preview.
- [ ] Verify moon dragging, lighting, pause/resume, zoom, reset, and reduced motion on the new dark background.
- [ ] Synchronize the editable canvas and inspect each completed section.
- [ ] Obtain a screenshot-based finish review.

Canvas IPC first timed out, then reported the .pen document disconnected/wrong. The browser connector requires unavailable approval. Local Chrome cannot launch successfully inside this sandbox (named-pipe Access denied). No current rendered screenshots were obtained, and no visual acceptance is claimed.

`tools/visual-check.mjs` prepares a route/viewport/interaction review through an available local Chrome CDP endpoint on port 9333. It has not completed in this session.

## 2026-11-15 · Moonlit meadow revision

- [x] Original slogans preserved: “Less drift. More orbit.” and “A little space. A lot more focus.”
- [x] Near-black sky, sparse stars, faceted icy moon, rolling green low-poly terrain and grass.
- [x] Grass overlaps the lower moon; text and actions remain separate and readable.
- [x] Lime waitlist buttons and header action, with dark text and visible focus treatment.
- [x] Desktop and phone screenshots reviewed; additional 320px and 768px views reviewed.
- [x] No horizontal overflow or clipped headings, paragraphs, actions, or controls at 320, 768, 1024, and 1440px; 390px phone reviewed visually.
- [x] All six moon controls enabled and unobstructed. Arrow-key rotation changed the rendered moon; crescent selection updated aria-pressed.
- [x] Phone menu opened and exposed four navigation links; hero action points to /waitlist.
- [x] Editable canvas hero updated with captures from the real WebGL scene. Canvas layout traversal reports no clipping within the revised hero.
- [x] Production build and ESLint pass.

The build retains the existing Three.js chunk-size warning (503.33 kB before gzip). The Impeccable detector reported palette/type advisories against older design metadata and the existing font choice; the requested lime/meadow design and preserved poster typography are intentional. DESIGN.md records the current revision; .impeccable/design.json has not been regenerated.

## 2026-11-15 - Soft grass / blue Swiss poster correction

- [x] Restored original smooth moon geometry and material; removed flat shading.
- [x] Restored blue, white, and grey. Green is confined to the landscape.
- [x] Matched the supplied poster's oversized heavy, tightly stacked white typography and full-bleed scene structure.
- [x] Replaced triangles with 68,250 curved, tapered grass blades on continuous smooth terrain with perspective and haze; stratified coverage removes bare patches.
- [x] Runtime windTime advanced from5.29 to7.62; reduced-motion froze it at3.10.
- [x] Pointer-down on the waitlist action produced one press animation. Reduced-motion suppresses press animations.
- [x] Zero workspace, desk, or phone UI previews on homepage and How it works. Three informational steps remain.
- [x] No horizontal overflow or clipped checked headings/copy/actions at320,390,768,1024,1440px.
- [x] Desktop and mobile hero captures saved as .impeccable/review/desktop.png and mobile.png.
- [x] Fresh visual reviewer: all listed fixes resolved; final disposition ship at desktop/mobile hero scope. Desktop slogan is against sky; moon controls have dark-blue backing; exploration cue is within bounds above the moon.
- [x] Canvas hero uses actual smooth moon and grass captures; revised hero traversal reports no clipping.
- [x] Build and ESLint pass. Build retains a Three.js chunk-size advisory. Mechanical detector retains existing font and design-token advisories; full output is in .impeccable/review/soft-meadow-detector.json.

PRODUCT.md describes the current restored direction. DESIGN.md marks the rejected lime/faceted treatment as superseded and records current blue, smooth moon, moving grass, and removal of app mockups.

## 2026-11-15 - Site-wide blue palette and moonlit lake

- [x] All five routes use the approved deep-blue family, white/grey copy and icy buttons. Header, footer, menu, FAQs, inputs, select options and form confirmation are themed.
- [x] Existing sky regions contain soft moonlit clouds, two faint constellation patterns and slightly brighter point stars.
- [x] Continuous grass curves toward a lake on the right. A small low-poly wooden rowboat with seats and an oar rests at the bank.
- [x] Water has restrained facets/ripples and a broken silver reflection aligned beneath the moon at desktop and phone widths.
- [x] 25 route/viewport layouts checked at320,390,768,1024,1440px. No horizontal overflow, clipped checked text/controls, broken images, or app UI previews. Recorded in night-lake-layouts.json.
- [x] FAQ disclosure and phone menu toggles work; menu remains light text on blue. Invalid email is rejected; valid email reaches the existing preview confirmation and focuses its heading.
- [x] Pointer-down triggers a press animation. Shared grass/water clock advances; reduced motion freezes it at12.65. Cloud shader renders on mount/resize only.
- [x] Captured and reviewed desktop/mobile hero and main content across all routes. Independent review's material caption-contrast fix is resolved; final disposition ship at the reviewed scope.
- [x] Canvas hero includes actual cloud/lakeshore captures and editable constellation geometry. Supporting canvas palette matches. Final hero traversal reports no clipping.
- [x] Build and ESLint pass. Existing Three.js chunk advisory remains. Mechanical detector output is night-lake-detector.json; established font and palette/type advisories retained.

Updated PRODUCT.md and DESIGN.md with the user-approved site-wide palette and lakeshore extension. Public asset provenance: meadow-lake.png is the actual Landscape WebGL canvas; night-clouds.png is the actual NightClouds shader canvas, captured locally through tools/capture-landscape.mjs. No stock artwork or external assets were introduced.

## Grass-only correction

- [x] Removed lake/boat scene from the rendered bundle and restored full meadow terrain and planting.
- [x] Moon renders as static decoration; zero control/cue elements, no tabindex, no pointer interaction, no keyboard handlers.
- [x] Preserved night colorway, clouds, two constellations and moving grass.
- [x] Desktop and phone previews checked: grass and moon render, no horizontal overflow.
- [x] Production build and ESLint pass.

## Waitlist moon placement and sharpness correction

- [x] Replaced the enlarged, rotated thumbnail on /waitlist with the approved static 3D moon, rendered at2x resolution.
- [x] Centered the complete moon in a dedicated row below the headline and above the caption; no clipping or arbitrary corner offset.
- [x] Desktop and phone visually reviewed. Layout checks at320,390,768,1024,1440px confirm no horizontal overflow, separation from headline/caption, and no moon controls or focus stop.
- [x] Homepage composition and waitlist form behavior preserved. Build and ESLint pass.


## Waitlist lunar horizon

- [x] Enlarged the waitlist moon into a bottom-cropped arc matching the annotated composition.
- [x] Desktop and phone visually reviewed: full-width horizon, clear headline, legible caption, no horizontal overflow.
- [x] Actual WebGL canvas renders at 2x resolution; original material and static behavior preserved.
- [x] Homepage moon and signup behavior preserved. Production build and ESLint pass.


## Supporting page refinement

- [x] All five routes checked at 320, 390, 768 and 1440px: no horizontal/text overflow, collapsed skies, broken images or runtime errors.
- [x] Desktop and phone visual review; The Idea also reviewed at tablet width. Moon placement and lettering clear.
- [x] All rendered moons measured at 2x backing resolution and remain noninteractive.
- [x] All eight FAQ accordions open/close correctly; mobile menu opens/closes.
- [x] Preview form rejects empty email, reaches success, focuses its heading and returns focus to email. No signup service added.
- [x] Main canvas footer mirrors the sparse stars; desktop/phone browser nodes show The Idea, waitlist preview refreshed.
- [x] Build/typecheck and ESLint pass. Detailed layout evidence: .impeccable/review/site-polish-layouts.json.


## The Idea bottom-right moon

- [x] Enlarged the moon into a cropped arc anchored to the bottom and right edges, with visible crater detail.
- [x] Visually checked desktop, tablet and phone compositions; headline and caption stay clear.
- [x] 320, 390, 768 and 1440px checks: exact bottom/right anchoring, 2x render resolution, no horizontal overflow, no moon interaction or runtime errors.
- [x] Kept the blue sky, clouds, stars, copy and other pages. Build and ESLint pass.


## Homepage transparent navigation

- [x] Desktop/phone visually reviewed: sky reaches the top behind navigation, without a bar or divider.
- [x] 320, 390, 768 and 1440px checks: transparent header, zero border, sky/hero start at page top, headline clears navigation, no horizontal overflow or runtime errors.
- [x] Mobile menu opens and closes above the scene; moon renders and meadow remains in place.
- [x] Main canvas mirrored; homepage preview nodes refreshed. Build and ESLint pass.


## Cloud depth and action cleanup

- [x] Home reviewed on desktop, tablet and phone; clouds visibly meet the meadow horizon and lettering stays readable.
- [x] 320, 390, 768 and 1440px checks: one hero waitlist action, zero home header/footer duplicates, no text/horizontal overflow, cloud/moon canvases render, no runtime errors.
- [x] Phone navigation opens/closes within the viewport after removing its duplicate action.
- [x] Waitlist phone check: zero duplicate header/footer actions, one form submit button, moon renders, no overflow/errors.
- [x] Captured actual horizon clouds in public/horizon-clouds.png and mirrored them in the main canvas; simplified canvas navigation has no clipping.
- [x] Build/typecheck and ESLint pass.


## Minimal home waitlist action

- [x] Blue panel, enclosing border and caption beneath the button removed from website and canvas.
- [x] Desktop/phone visual review; 320, 390, 768 and 1440px checks: 240x56 button fits, no overflow, keyboard focus and /waitlist destination preserved.
- [x] Existing press behavior retained. Build/typecheck and ESLint pass.


## Waitlist button shine

- [x] Desktop/phone button reviewed, including a paused sweep frame; label and arrow remain legible.
- [x] Shine is clipped, decorative and independent of the existing press animation. Focus and /waitlist destination preserved; dimensions stay 240x56px.
- [x] Reduced-motion browser check: sweep hidden, zero button animations, no overflow.
- [x] Restored normal motion after verification. Canvas sheen and browser previews updated. Build and ESLint pass.


## Press feedback and occasional meteors

- [x] Automatic shooting stars observed on desktop and phone, with 1050ms flights; paused frames visually reviewed and then resumed.
- [x] Offscreen banner had zero active meteors. Trails are clipped to their sky, decorative and pointer-transparent.
- [x] Desktop button/link presses and keyboard activation hold at their intended scale and return to no transform on release.
- [x] Native phone menu mouse/pointer clicks show press feedback and still open/close navigation.
- [x] Reduced motion: meteor layers hidden, active meteor animations zero, button press animations zero, no overflow. Normal motion restored.
- [x] No observed runtime errors. Build/typecheck and ESLint pass. Canvas preview and live URLs updated.
