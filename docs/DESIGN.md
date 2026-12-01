# Design direction

Status: design brief, not a finished visual system.

Name: **Lunlo** (LOON-low). Tagline: **Your study space, ready.**

## Character and appearance

Use a quiet space theme: deep navy, warm white, muted lavender, and a small moon or star companion. Build a calm, readable interface with generous spacing and restrained rounded shapes. Verify contrast and text sizing before fixing final color tokens. Support reduced motion.

The companion may acknowledge preparation and completion. Keep it still during focus. Avoid animated star fields behind reading content, reward loops, streak pressure, and extra reasons to check the phone.

## Mobile home screen

The first concept shows sample classes and device status in a 390 × 844 phone frame. [Rendered preview](../design/mobile-home/mobile-home.png) · [Editable Pencil canvas](../design/mobile-home/mobile-home.pen)

Start with Lunlo's name, a small device-status label, and an open **Welcome back** area above the workspace list. Keep the upper area on the night-sky background with a sparse, static field of stars. Leave quiet space around the greeting and keep stars low contrast behind text.

Give each saved class a rounded block with its own illustrated planet. Show the class name and its next task in a consistent reading order. The title and action communicate what the block does, and the planet helps students recognize it. Keep the blocks to the workspace section and leave room for native navigation and accessibility text sizes.

Use Comic Sans MS in the concept for the greeting and workspace text. The preview can render with the locally installed font. App distribution requires separate font rights before bundling it. [Microsoft font redistribution guidance](https://learn.microsoft.com/en-us/typography/fonts/font-faq)

## Information hierarchy

Preparation: class setup, first task, selected resources, duration, and one clear action.

Ready: what opened, what needs attention, and how to start focus.

Focus: first task, remaining time, and honest per-device protection state. Keep essential controls accessible without a busy dashboard.

Completion: optional next-step note and a calm exit.

## Voice and copy

Speak briefly and concretely: “Your chemistry setup is queued for your computer.” Use “opened” only after launch acknowledgment. Use “Phone protection pending” while waiting for a phone response. Never imply that Lunlo is watching all phone activity or guaranteeing academic outcomes.

Use familiar labels such as Prepare, Ready, Start focus, and End early. Space imagery supports the experience; it should not make routine controls harder to understand.
