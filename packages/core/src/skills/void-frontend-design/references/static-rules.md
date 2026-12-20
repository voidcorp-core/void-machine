# Static design rules

Tells a search finds in source, before anyone looks at a screen. Run each pattern over the changed
`.tsx`, `.jsx`, `.css` and `.html` files, for example `rg -n -e '<pattern>' <files>`. A hit is a
finding: fix it, or keep it with the reason recorded in `DESIGN.md` or the review. A clean run
proves only these tells are absent; captures and the review pass judge the rest.

Block: fix before merge. Ask: fix, or record why this surface needs it.

- `gradient-hue-pair` (block): purple to blue or pink, or blue to violet, as a gradient. Pattern: `from-(purple|violet|indigo|fuchsia)-[0-9]+.*to-(blue|pink|cyan|sky)-[0-9]+|from-(blue|sky|pink)-[0-9]+.*to-(purple|violet|indigo)-[0-9]+`. Fix: one anchor hue and solid ink.
- `gradient-text` (block): text filled with a gradient. Pattern: `bg-clip-text|background-clip: *text`. Fix: solid ink; emphasis by weight or size.
- `arbitrary-type-size` (block): a font size outside the three-size scale. Pattern: `text-\[[0-9.]+(px|rem|em)\]`. Fix: the display, heading or body token.
- `tiny-text` (block): text under 12px. Pattern: `text-\[([0-9]|1[01])px\]|font-size: *([0-9]|1[01])px`. Fix: body 16px; labels one step smaller.
- `layout-transition` (block): `transition: all`, or animating size or position. Pattern: `transition-all|transition: *all|transition(-property)?: *[^;]*\b(width|height|top|left|margin|padding)\b`. Fix: name the properties; animate transform and opacity.
- `outline-removed` (block): a focus outline removed; it passes only with a `:focus-visible` ring at 3:1 in the same rule. Pattern: `outline-none|outline: *(none|0)\b`. Fix: a `focus-visible` ring, shown instantly.
- `huge-z-index` (block): a z-index off the named scale. Pattern: `z-index: *[0-9]{4,}|z-\[[0-9]{4,}\]`. Fix: the project's z-index scale.
- `viewport-height` (block): a full-height section in `vh`, which jumps behind mobile browser bars. Pattern: `\bh-screen\b|min-h-screen|100vh`. Fix: `dvh` or `svh` (`h-dvh`, `min-h-svh`).
- `emoji-icon` (block): an emoji standing in for an icon. Pattern: `\p{Emoji_Presentation}`. Fix: the project's icon library.
- `positive-tabindex` (block): a tab order that skips the DOM order. Pattern: `tab[Ii]ndex=[\x22\x27{]*[1-9]`. Fix: `0` or `-1`, and DOM order.
- `framework-palette` (ask): a framework default color used raw. Pattern: `\b(bg|text|border|ring|from|to|fill|stroke)-(indigo|slate|violet)-[0-9]{2,3}\b`. Fix: a project token mixed in OKLCH.
- `pure-black-white` (ask): pure black or white outside the token file. Pattern: `#(000|fff)(000|fff)?\b|\b(bg|text)-(black|white)\b`. Fix: tint toward the brand hue, chroma 0.005 or more.
- `tracked-caps` (ask): the uppercase tracked eyebrow. Pattern: `uppercase[^\x22\x27]*tracking-(wide|wider|widest)|tracking-(wide|wider|widest)[^\x22\x27]*uppercase`. Fix: the body face, a step smaller, sentence case.
- `slow-ui-motion` (ask): a UI transition of 300ms or more; dialogs, drawers and toasts may reach 300ms. Pattern: `duration-([3-9][0-9]{2}|[0-9]{4,})\b|[^0-9]([3-9][0-9]{2})ms`. Fix: 150 to 250ms.
- `scale-zero-entrance` (ask): an entrance growing from nothing. Pattern: `\bscale-0\b|scale\(0\)`. Fix: start at 0.95 with opacity 0.
- `bounce-motion` (ask): bounce on functional UI. Pattern: `animate-bounce|ease-bounce|cubic-bezier\([^)]*(-[0-9.]*[1-9]|1\.[0-9]*[1-9]|[2-9]\.)`. Fix: an exponential ease-out.
- `clickable-div` (ask): a click handler on a non-control. Pattern: `<(div|span|li)\b[^>]*\bonClick=`. Fix: a `<button>` or `<a href>`.
- `dead-link` (ask): a link to nowhere. Pattern: `href=[\x22\x27{]*#[\x22\x27}]`. Fix: link it, or render a disabled control.
- `alert-message` (ask): a blocking browser dialog for a message. Pattern: `\b(alert|confirm|prompt)\(`. Fix: the message inline, or the project's dialog.
- `scroll-listener` (ask): work on every scroll event. Pattern: `addEventListener\(\s*[\x22\x27]scroll`. Fix: `IntersectionObserver`, or `requestAnimationFrame`.
- `placeholder-content` (ask): filler shipped as content. Pattern: `[Ll]orem ipsum|John Doe|Jane Doe|\bAcme\b`. Fix: real copy, or fitting sample data.
- `oops-error` (ask): an error that does not say what happened. Pattern: `\b[Oo]ops\b|[Ss]omething went wrong`. Fix: what happened and what to do next.
- `important` (ask): a specificity override. Pattern: `!important`. Fix: fix the cascade or the layer.
