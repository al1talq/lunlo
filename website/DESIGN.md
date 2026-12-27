---
name: Lunlo
description: A Swiss minimalist moon poster and download landing page.
colors:
  paper: "#F8F9FC"
  ink: "#18252E"
  blue: "#007EA8"
  blue-dark: "#006787"
  grey: "#586974"
  line: "#CBD5DD"
  ice: "#E4F2F8"
  white: "#FFFFFF"
  blue-secondary: "#FFFFFF"
  blue-rule: "#83C1D5"
typography:
  display:
    fontFamily: "Instrument Sans, sans-serif"
    fontSize: "clamp(88px, 10.3vw, 164px)"
    fontWeight: 600
    lineHeight: 0.94
    letterSpacing: "-0.04em"
  poster:
    fontFamily: "Instrument Sans, sans-serif"
    fontSize: "clamp(100px, 13vw, 200px)"
    fontWeight: 500
    lineHeight: 0.83
    letterSpacing: "-0.04em"
  headline:
    fontFamily: "Instrument Sans, sans-serif"
    fontSize: "clamp(62px, 6.5vw, 102px)"
    fontWeight: 500
    lineHeight: 0.95
    letterSpacing: "-0.04em"
  title:
    fontFamily: "Instrument Sans, sans-serif"
    fontSize: "30px"
    fontWeight: 500
  body:
    fontFamily: "Instrument Sans, sans-serif"
    fontSize: "14px"
    lineHeight: 1.7
  label:
    fontFamily: "Instrument Sans, sans-serif"
    fontSize: "12px"
rounded:
  action: "0px"
---

# Lunlo design system

The user-pinned direction is Swiss minimalist poster design in ghost white, cool grey, and freezing blue. The website is a download landing page. Typography and composition lead; a single sculpted interactive moon gives it physical life. No UFO imagery, orbital rings, or satellite beads.

## Typography

Self-hosted variable Instrument Sans, weights 400–700, supplies a more precise grotesk voice than the previous Manrope. License and provenance live in public/fonts/InstrumentSans-OFL.txt and InstrumentSans-SOURCE.txt. Use 600 for the hero and signature, 500 for section headings, and 400 for body copy. Tracking never passes -0.04em.

Poster type is deliberately larger than ordinary interface guidance to honor the requested Swiss poster aesthetic. The first line anchors left; the blue second line shifts right and meets the moon. The blue section repeats the staggered composition at a larger scale. The footer closes with an oversized blue wordmark.

Supporting type uses 10–15px, with 18–30px for product promises and platform headings. Nonessential poster captions can use 7–10px on narrow screens. Primary instructions and questions remain 13–15px. Mobile hero type follows viewport width; headings stack and the moon occupies its own space above the download action.

## Layout and surfaces

Use open editorial composition, one-pixel rules, hard rectangular actions, and intentional negative space. Desktop gutters are clamp(24px, 4.2vw, 80px), with 24px phone gutters and 20px below 370px. Ordinary content uses grid and flex; the hero alone uses a composed poster arrangement.

The sequence is header, moon poster, blue product story, downloads, compact FAQ, and wordmark signature. The former operational browser demo is removed from the landing page. Three ordered steps communicate preparation, opening approved Windows resources, and separately starting focus on iPhone.

The strong blue section supplies a change of pace, with paper display text and white supporting text. White on blue has approximately 4.6:1 contrast; grey body text on paper has 5.4:1. Small hover text uses deep blue. Other sections use paper, ink, and cool grey. No card grid, decorative glow, or excessive rounding.

## Interaction and motion

One short clip-path and position entrance settles the hero lettering. The moon rotates slowly, supports pointer dragging with momentum, arrow-key rotation, pause/resume, full/crescent light, zoom, and reset. It has deeper contrast and a restrained cool highlight. Rendering work pauses out of view and while the document is hidden. Reduced motion starts rotation paused and removes CSS entrances and smooth scrolling.

Actions have visible focus, hover feedback, and a small download-arrow response. FAQ disclosure uses semantic buttons with expanded state and controlled answer regions. The short navigation fits on phones without requiring a hidden menu.

## Downloads and truth

All Get Lunlo links lead to the platform choices. Actual installers and App Store links have not been supplied. Both platform rows therefore clearly show Coming soon and disabled download buttons. Do not fabricate files, release dates, download counts, pricing, testimonials, device integration, or active phone protection.

## Canvas parity

The existing Main website root frame now includes the full page, with an editable poster, blue story, downloads, questions, and signature. public/moon-poster.webp is a transparent capture of the actual procedural scene, with provenance alongside it. Desktop and phone browser nodes show the running site next to the design. Keep changes in source and canvas synchronized.

## Superseded: rejected faceted meadow revision - 2026-11-15

The user requested green grass matching the low-poly moon, a black landscape background, stronger button contrast, and the existing slogan. The homepage now uses near-black #050807, lime #C4F66B, dark button ink #14200D, secondary text #C4D0CA, and green terrain ranging from #244B2A to #3A6E36. Hover lime is #D9FF98. These override the earlier blue night treatment on the homepage; supporting editorial sections retain their existing paper/blue surfaces.

“Less drift. More orbit.” and “A little space. A lot more focus.” are unchanged. The second hero line is lime, with its desktop offset reduced to keep the letters clear of the moon. The primary and navigation waitlist actions use lime and dark ink with a restrained 4px radius.

Landscape.jsx renders deterministic faceted terrain and 3,500 grass blades in Three.js, once on mount and again on resize. Its foreground overlaps the lower moon; the interactive moon controls are separate siblings above the landscape, keeping them clickable. The moon retains dragging, arrow keys, full/crescent lighting, zoom, reset, pause, and reduced-motion support. No additional ambient animation was added.

The phone arrangement stacks slogan, moon and meadow, controls, product promise, and action. The desktop composition keeps copy left and moon right. public/moon-faceted.png and public/lunar-meadow.png are transparent captures of the actual WebGL canvases used in the editable .pen hero, rather than substitute illustrations.



## Current: blue night poster and soft meadow

The user rejected the black/lime revision above. Current visual authority is the supplied Nora En Pure poster reference and soft grass reference. Preserve blue, white, and grey as the brand palette; green belongs only to the landscape. The original smooth, sculpted moon is restored, with 224 by 160 geometry segments and smooth normals. No faceted shading.

The homepage is a waitlist poster: oversized heavy Instrument Sans, two tightly stacked left-aligned white lines, a full-bleed blue night atmosphere, a large moon to the right, and continuous rolling grass in the foreground. The slogan remains Less drift. More orbit. Supporting copy remains A little space. A lot more focus. The primary action is Join waitlist. App workspace, desktop, and phone UI previews have been removed from both homepage and How it works.

Current night colors: #0B203D, #122B4D, #243F64, #456486. Paper type: #F1F4F7. Action surface: #E3F2FA with #102C48 text; hover #B6DEEF. Supporting text #D2DFEB. The grass uses natural dark green roots and softly lit green tips. The moon controls have a quiet dark-blue backing to remain legible over moving blades. All editorial sections now use the approved deep-blue palette: #132E50 for primary reading surfaces, #193554 for a secondary surface, #243F64 for emphasis, and #0B203D for the footer and deep background. Text is white or #C2CFDE; actions stay icy blue with dark ink.

Grass is real Three.js geometry, with 68,250 curved tapered blades, continuous smooth terrain, perspective, distance haze, and shader-driven wind. Stratified planting prevents bare patches. Wind pauses offscreen and when hidden; reduced motion freezes it. Pointer-down feedback uses a short interruptible Web Animations scale response. Existing moon drag, keyboard, phase, zoom, pause and reset controls remain available. The editable canvas uses transparent captures from the actual scene; live browser nodes show wind and press behavior.


## Moonlit lakeshore and sky extension

The user approved the blue night palette across the entire website. Stars are slightly brighter; two delicate constellation patterns and softly moonlit shader clouds appear in the existing sky regions. Keep connecting lines faint and avoid covering the poster lettering.

The foreground remains continuous grass on the left. A curved shoreline opens onto water on the right. The lake has restrained facets, gentle ripples and a broken silver reflection aligned beneath the moon for each viewport. A small wooden rowboat with a low-poly open hull, seats and an oar rests at the bank. Reflection and wind share a motion clock, so reduced motion freezes both. The cloud layer renders once per resize rather than continuously. The existing original smooth moon and Swiss poster hierarchy remain unchanged.

Source ownership: Landscape.jsx manages terrain/grass and calls Lakeshore.js for water and the boat. NightClouds.jsx owns the static atmosphere shader. Stars in main.tsx composes clouds, points and constellation geometry. public/meadow-lake.png and public/night-clouds.png are transparent captures used by the editable canvas.


## Current correction: meadow and decorative moon

The user withdrew the lake request. Restore continuous grass across the complete foreground and remove the lake, shoreline, boat and water reflection from the rendered website. Keep the approved site-wide blue palette, night clouds, constellations, stars and grass wind. The moon is now a static decorative scene: no controls, exploration cue, pointer/drag handling, keyboard handling or focus stop. It renders on mount/resize only.

## Waitlist moon

The waitlist moon now rises from the bottom as a large cropped lunar horizon, following the user's annotated arc. The upper edge spans the poster beneath its headline. An orthographic crop renders only the visible surface at 2x resolution; the caption stays readable over a restrained bottom shade. The moon remains noninteractive. The homepage keeps its existing complete-moon composition.


## Supporting page refinement

All visible moons now use the original static WebGL scene at 2x resolution. The Idea's enlarged thumbnail is replaced by a sharp live render; its collapsed sky layer is fixed. Its large moon now rises from the bottom-right corner as a cropped arc, following the waitlist horizon direction. A dedicated orthographic crop keeps the actual canvas sharp without enlarging a thumbnail. The caption sits above the arc on phones; desktop copy stays to the left. FAQs has an unboxed moon and faint stars/clouds fading before the answer column. How it works gains a full sky at the introduction and sparse stars around the step words. The shared footer has quiet stars. Blue, white and grey colors, green grass, slogans, the waitlist horizon and preview-only signup behavior are preserved.


## Homepage sky continuity

The home navigation is transparent over the same continuous sky as the main poster, with no separate bar or bottom rule. Its links and mobile menu remain. A foreground stage reserves the navigation height so the approved lettering, moon and meadow retain their page positions. The editable main design mirrors the continuous sky and transparent navigation. Other routes keep their headers.


## Cloud depth and action cleanup

The home sky uses a layered cloud bank and finer wisps aligned with the meadow horizon, with a higher bank on phones. Moonlit grey-blue edges and a restrained horizon haze join the sky to the grass; the original approved sky treatment remains on other routes. Clouds render on resize, without an animation loop. The home header no longer duplicates the hero waitlist button; the waitlist header no longer links to its own page. Footer waitlist links and the repeated journey How it works link are removed. The main hero action and closing waitlist section remain.


## Minimal home waitlist action

The home waitlist action is now a standalone 240 by 56px icy-white button, with no blue panel, enclosing border or availability caption beneath it. It uses lighter 15px lettering, a simple arrow, white hover feedback and the existing press animation. It aligns with the right gutter on desktop and left gutter on phones.


## Waitlist button shine

The standalone home action has a soft icy surface and a brief diagonal light sweep every seven seconds. The reflection is clipped inside the button, behind its readable label, and does not catch input. Reduced motion hides the sweep while retaining the static sheen. Button size, caption removal, focus and press feedback remain. Canvas shows the resting sheen; live previews show the motion.


## Press feedback and occasional meteors

Interactive buttons compress while held and return from their current position on release. Navigation links use a gentler response; keyboard activation, pointer cancellation and rapid repeated presses are handled without delaying actions. Small action arrows nudge on press. The existing waitlist sheen remains independent.

Each visible main sky may show one brief shooting star after 4-7 seconds, then at irregular 14-26 second intervals. Streaks use native Web Animations, stay behind the content, and never intercept input. Scheduling pauses offscreen, while the page is hidden, and for reduced motion. Sparse editorial/footer stars stay still. The canvas contains a representative meteor frame; browser previews show the occasional movement. The moon stays noninteractive.
