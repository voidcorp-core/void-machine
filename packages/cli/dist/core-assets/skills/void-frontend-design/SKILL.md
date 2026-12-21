---
name: void-frontend-design
description: Build, review or polish a UI so it does not read as generated. Information architecture and density first, banned AI tells, 3 type sizes, motion under 250ms, mobile-first on both viewports, state inventory and a scoped refine pass.
---

# void-frontend-design

One discipline for writing a UI and for reviewing one that already renders. Brand identity
(palette, type, motion language) belongs to the project's `DESIGN.md`; this skill applies across
brands. Attribution: `.source`.

## Before building

`core:experience-designer` writes the build brief in a fresh read-only context: information
architecture, primary action, keyboard path, responsive intent and the states that apply. A
missing or stale brief blocks implementation. Then decide in this order:

1. The hierarchy: what the user reads and does first, second, third.
2. One primary action; the page exists to lead to it.
3. Supporting context, recessed. Noise, cut.
4. Only then type, color and motion, which express that order.

Classify the register. Brand surfaces (landing, campaign, portfolio): distinctiveness and one
memorable moment are the bar. Product surfaces (app, admin, dashboard): clarity, density and low
cognitive load are the bar. Take it from the task, then the surface, then the `register` field in
`PRODUCT.md` or `DESIGN.md`.

## Mobile-first on both viewports

Lay out from 360 to 390px, then enhance wider; never squeeze a desktop layout down. Both
viewports reach full quality and are captured and inspected before merge. A feature on one
viewport only needs a recorded decision (`void-decide`). Hold LCP under 2.5 s on slow 4G mobile
and on desktop, measured with the project's tooling.

## Banned AI tells

Rewrite the element with a different structure when you are about to write one:

- Slogan copy ("ship 10x faster", "unlock your potential", "transform your workflow"), lorem
  ipsum or placeholder text.
- Blue to violet or purple to pink gradient backgrounds; abstract 3D, blobs or orbs as the hero.
- A colored side-stripe border over 1px on cards, alerts or list items.
- Gradient text (`background-clip: text`); glassmorphism as default.
- The hero-metric template: an oversized figure, a tiny caption, flanking stats.
- An uppercase tracked eyebrow or a 01 / 02 / 03 marker on every section.
- A cream, sand or beige body background (OKLCH L 0.84 to 0.97, C under 0.06, hue 40 to 100).
- Text that overflows its container at any breakpoint.

`DESIGN.md` may override a default with a stated brand reason; the override is written down.

## Build rules

- **Density.** Density beats whitespace by default. Users scan and take the first reasonable
  option, so make the right one the most visible; omit needless words, then omit again. A list
  over 3 items is a table, not a card grid. Forms are compact; dashboards show tabular metrics.
  A hero is useful from the first scroll.
- **Type.** Three sizes (display, heading, body); vary body by weight and color. No arbitrary
  sizes such as `text-[19px]`, no body under 14px on mobile, no `system-ui` as the chosen face.
  Lines 65 to 75ch; display `clamp()` at most 6rem, letter-spacing at least -0.04em;
  `text-wrap: balance` on h1 to h3, `pretty` on long prose. Pair fonts on a contrast axis or use
  one family.
- **Color.** Pick a strategy before colors: restrained (tinted neutrals, one accent up to 10%),
  committed (one color on 30 to 60% of the surface), full palette or drenched. Use OKLCH; tint
  neutrals 0.005 to 0.015 toward the brand hue. Choose light or dark from one sentence of
  physical scene, not reflex. One primary action color per view; secondary actions muted,
  tertiary as links; red only for destructive actions. Contrast at least 4.5:1 for text, 3:1 for large text and UI parts, placeholders
  included.
- **Motion.** Motion shows a state change: open, close, press, success, error. Under 250ms,
  ease-out (quart, quint or expo) on entry, ease-in on exit; no looping decoration, no bounce on
  functional UI. Every animation has a
  `prefers-reduced-motion` alternative. A reveal enhances content that is already visible; it
  never gates it.
- **Layout.** Cards only when they are the best affordance, never nested. Flexbox for one axis,
  Grid for two; `repeat(auto-fit, minmax(280px, 1fr))` avoids breakpoints. Vary spacing for
  rhythm. A named z-index scale, never 9999. A menu inside `overflow: hidden` or `auto` escapes
  through `<dialog>`, the popover API, `position: fixed` or a portal.
- **Components.** Use the project's component library; no hand-rolled button or dialog on a
  `div`. A Radix or shadcn base is the usual choice; this harness ships no tokens or components.

## Reviewing an existing UI

1. **Slop test at two altitudes.** Could someone guess the theme and palette from the category
   alone (SaaS blue, fintech navy, AI tool cream)? Then from the category plus its anti-reference
   (an AI tool that avoided cream, so editorial type)? Rework until neither is obvious. Flag any
   banned tell that shipped.
2. **Critique.** Look for 3 seconds: what stayed? Blur the screen: does the primary action still
   dominate? Check the hierarchy and information architecture against the brief. Does the first
   glance earn a second, and does it hold on the hundredth visit?
3. **State inventory.** List every state the user can reach, as what they see: loading, empty,
   error, success, partial, offline, long and missing content, permission denied. A missing state
   is a finding.
4. **Technical audit.** Run the patterns in `references/static-rules.md` over the changed files;
   each hit is a candidate, and a confirmed one is a finding unless a recorded reason keeps it. Then contrast, keyboard path, focus order, names, 44px targets
   (`void-accessibility`), overflow at each breakpoint, LCP, layout-thrashing animation, image
   sizing.
5. **Scoped refine.** Fix findings with one named mode, never a rewrite: polish, harden (errors,
   i18n, edge and empty states), distill, bolder, quieter, colorize, clarify (copy and labels),
   layout, typeset.

A changed UI needs an independent verdict. `void-qa` captures current-diff screenshots on both
viewports and each applicable state. `core:visual-craft-director` then reviews them in a fresh
context, separate from the builder and the brief's author, and reports concrete defects. Missing
captures, browser access, current-diff binding or test proof block approval; model judgment alone
certifies nothing. Accessibility is judged on interaction and assistive evidence, not on captures
alone; the specialist decides when visual and accessibility review apply.

## Boundaries

`DESIGN.md` owns brand identity. `void-accessibility` owns the accessibility floor. `void-qa`
drives the browser; this skill never does, and makes no live request. `void-plan-review` judges a written plan before code;
`void-devex-audit` judges developer-facing surfaces. No design hook is installed: the static
rules, captures on both viewports and review against the banned tells are the evidence.
