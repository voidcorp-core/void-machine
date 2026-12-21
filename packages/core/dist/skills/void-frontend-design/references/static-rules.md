# Static design rules

Tells a search finds in source, before anyone looks at a screen. Run each pattern over the changed
`.tsx`, `.jsx`, `.css` and `.html` files, outside tests and stories:
`rg -n -g '!*.{test,stories}.*' -e '<pattern>' <files>`. A rule marked multi-line runs alone with
`rg -n -U` so it spans lines, as formatters split long values. When a rule has an Unless pattern,
drop the lines it matches: `| rg -v -e '<unless>'`.

A hit is a candidate: read the line before reporting it. A confirmed block hit is fixed before
merge unless `DESIGN.md` records an override. A confirmed ask hit is fixed, or kept with the reason
recorded in the review. A clean run proves only these tells are absent; captures and the review
pass judge the rest, including gradients written with hex stops.

- `gradient-hue-pair` (block): a purple to blue or pink gradient in Tailwind classes, in either order. Pattern: `from-(purple|violet|indigo|fuchsia)-[0-9]+.*to-(blue|pink|cyan|sky)-[0-9]+|to-(blue|pink|cyan|sky)-[0-9]+.*from-(purple|violet|indigo|fuchsia)-[0-9]+|from-(blue|sky|pink)-[0-9]+.*to-(purple|violet|indigo)-[0-9]+|to-(purple|violet|indigo)-[0-9]+.*from-(blue|sky|pink)-[0-9]+`. Fix: one anchor hue and solid ink.
- `gradient-text` (block): text filled with a gradient. Pattern: `bg-clip-text|background-clip: *text|[Bb]ackgroundClip: *[\x22\x27]text`. Fix: solid ink; emphasis by weight or size.
- `arbitrary-type-size` (block): a font size outside the three-size scale. Pattern: `text-\[[0-9.]+(px|rem|em)\]`. Fix: the display, heading or body token.
- `tiny-text` (block): text under 12px. Pattern: `text-\[([0-9]|1[01])(\.[0-9]+)?px\]|font-size: *([0-9]|1[01])(\.[0-9]+)?px|font-size: *0?\.([0-6][0-9]*|7|7[0-4][0-9]*)rem`. Fix: body 16px; labels one step smaller.
- `layout-transition` (block, multi-line): `transition: all`, or animating size or position. Pattern: `transition-all|transition: *[\x22\x27\x60]?all|transition(-property)?: *[\x22\x27\x60]?(([^;{}\x22\x27\x60]|\$\{[^}]*\})*[ ,])?((max-|min-)?(width|height)|top|right|bottom|left|inset|margin|padding)|transition-\[[^\]]*(width|height|top|right|bottom|left|margin|padding)`. Fix: name the properties; animate transform and opacity.
- `outline-removed` (block): a focus outline removed with no visible replacement. Pattern: `outline-(none|hidden)|outline: *(none|0)( |;|$|!)`. Unless: `focus-visible:ring|focus-visible:outline([ \x22\x27\x60]|$|-[0-9]|-(solid|dashed|double))|focus:not\(:focus-visible\)`. Fix: a `focus-visible` ring at 3:1, shown instantly.
- `huge-z-index` (block): a z-index off the named scale. Pattern: `(^|[^A-Za-z0-9-])z-index: *[0-9]{4,}|z-\[[0-9]{4,}\]|zIndex: *[0-9]{4,}`. Fix: the project's z-index scale.
- `viewport-height` (block): a full-height section in `vh`, which jumps behind mobile browser bars. Pattern: `(^|[^A-Za-z-])h-screen|min-h-screen|100vh`. Unless: `vh;[^}]*[0-9][ds]vh`. Fix: `dvh` or `svh` (`h-dvh`, `min-h-svh`).
- `positive-tabindex` (block): a tab order that skips the DOM order. Pattern: `(^|[ \t{(])tab[Ii]ndex *= *[\x22\x27{]*[1-9]`. Fix: `0` or `-1`, and DOM order.
- `emoji-icon` (ask): an emoji standing in for an icon; emoji that are the content (reactions, flags) stay. Pattern: `\p{Emoji_Presentation}|\u{FE0F}`. Fix: the project's icon library.
- `framework-palette` (ask): a framework default color used raw, unless `DESIGN.md` adopts that palette. Pattern: `(^|[^A-Za-z-])(bg|text|border|ring|from|via|to|fill|stroke)-(slate|gray|zinc|neutral|stone|red|orange|amber|yellow|lime|green|emerald|teal|cyan|sky|blue|indigo|violet|purple|fuchsia|pink|rose)-[0-9]{2,3}`. Fix: a project token mixed in OKLCH.
- `pure-black-white` (ask): pure black or white outside the token file. Pattern: `#(000(000)?|[Ff]{3}([Ff]{3})?)([^0-9A-Fa-f]|$)|(^|[^A-Za-z-])(bg|text)-(black|white)([^A-Za-z-]|$)`. Fix: tint toward the brand hue, chroma 0.005 or more.
- `tracked-caps` (ask, multi-line): the uppercase tracked eyebrow. Pattern: `uppercase([^\x22\x27<>]|\[[^\]\x22\x27\x60 ,]*\])*tracking-(wide|wider|widest)|tracking-(wide|wider|widest)([^\x22\x27<>]|\[[^\]\x22\x27\x60 ,]*\])*uppercase`. Fix: the body face, a step smaller, sentence case.
- `slow-ui-motion` (ask): a UI transition of 250ms or more. Pattern: `duration-(2[5-9][0-9]|[3-9][0-9]{2}|[0-9]{4,})|(^|[^0-9.])(2[5-9][0-9]|[3-9][0-9]{2}|[1-9][0-9]{3,})ms|(^|[^0-9.A-Za-z])(0?\.(2[5-9]|[3-9])[0-9]*|[1-9][0-9]*(\.[0-9]+)?)s([^A-Za-z]|$)`. Fix: under 250ms, usually 150 to 200ms.
- `scale-zero-entrance` (ask): an entrance growing from nothing. Pattern: `(^|[^A-Za-z-])scale-0([^.0-9]|$)|scale\(0\)`. Fix: start at 0.95 with opacity 0.
- `bounce-motion` (ask, multi-line): bounce on functional UI. Pattern: `animate-bounce|ease-bounce|cubic-bezier\([^)]*(-[0-9.]*[1-9]|1\.[0-9]*[1-9]|[2-9]\.)`. Fix: an exponential ease-out.
- `clickable-div` (ask, multi-line): a click handler on a non-control. Pattern: `<(div|span|li)[ \t\n][^>]*on[Cc]lick=`. Fix: a `<button>` or `<a href>`.
- `dead-link` (ask): a link to nowhere. Pattern: `href=[\x22\x27{]*#[\x22\x27}]`. Fix: link it, or render a disabled control.
- `alert-message` (ask): a blocking browser dialog for a message. Pattern: `(^|[^.A-Za-z0-9_])((window|globalThis|self)\.)?(alert|confirm|prompt)\(`. Fix: the message inline, or the project's dialog.
- `scroll-listener` (ask): work on every scroll event. Pattern: `addEventListener\([ \t]*[\x22\x27]scroll[\x22\x27]`. Fix: `IntersectionObserver`, or `requestAnimationFrame`.
- `placeholder-content` (ask): filler shipped as content. Pattern: `[Ll]orem ipsum|John Doe|Jane Doe|(^|[^A-Za-z])Acme([^A-Za-z]|$)`. Fix: real copy, or fitting sample data.
- `oops-error` (ask): an error that does not say what happened. Pattern: `(^|[^A-Za-z])[Oo]ops([^A-Za-z]|$)|[Ss]omething went wrong`. Fix: what happened and what to do next.
- `important` (ask): a specificity override; the reduced-motion reset is an accepted reason. Pattern: `!important`. Fix: fix the cascade or the layer.
