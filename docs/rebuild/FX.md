# Home effects

The [tuning guide](../../apps/site/public/fx/README.md) covers the panel,
adding a script and the licence terms. Keep the shader and credit intact.

## Home

The Orbital rule builder stays dark in both themes. This preserves the
screen colours and lets the lens use the dark surface token's black value
for `paperColor` in either theme. The surrounding page still changes theme.

Both WebP crops come from the public Orbital `image-2.webp`. To reproduce them,
extract these rectangles in source pixels and resize with Sharp.

| Crop | Left, top | Width × height | Output width | WebP quality |
| --- | --- | --- | --- | --- |
| Desktop | 390, 0 | 1390 × 1350 | 2560 | 80 |
| Up to 700px | 509, 292 | 565 × 650 | 900 | 44 |

Keep the CSS, head media queries and script in sync. The kit chooses the
texture and position once on load. Reload after crossing 700px to review
the other crop. The desktop position is 10% 65% and the phone position
is 10% 50%.

The smaller glyphs fit the rule rows. The lens radius is 0.22, scale 2,
spacing 1, contrast 1.35, brightness 0.52, invert 0 and paper 0.65.
The 16 × 16 grid uses shift 0.035 and force 2 to keep labels recognisable.

## Loading

The home exception supersedes the blanket ban in [CI](CI.md). Only home
can preload the two fallback images and load one deferred classic
`/fx/bg-fx.js`. The browser fetches the script during parsing. The script
waits for interaction or five seconds before decoding the texture and
starting WebGL. The budget excludes this script but checks its file and
imports. The ordinary home budget total is 331 B Brotli.

The existing CSP already permits same-origin scripts, images and styles,
including the panel's inline styles. No new source or script permission
is needed. No panel code loads on an ordinary visit.

## Browser checks

- [x] Reviewed idle, heading lens and reduced motion at 320, 390, 810
  and 1440 in light and dark. Even white pixels under the 40% shade
  and 75% text scrim reach at most 39/255. The dimmest text is at
  least 191/255, giving at least 8.1:1 contrast.
- [x] Compared the CSS and canvas bounds and the heading before and after
  activation. Positions matched and the layout shift observer recorded zero.
- [x] On a touch viewport, checked the portrait request, changing idle
  lens coordinates and the ripple time after a tap.
- [x] Counted one WebGL draw with reduced motion, including after pointer
  movement. Normal drawing stopped off screen and with a simulated hidden
  document, then resumed when visible.
- [x] Disabled WebGL2 and separately returned a null context. Both kept
  the CSS image with no canvas or console error.
- [x] Scrolled through the page, checked the strip with touch and arrow
  keys, and monitored console errors. Tested first input and the idle timer.
- [x] Opened `/?tune`, changed a toggle and checked persistence on reload.
  Network logs without the query showed just the selected WebP and
  `bg-fx.js` under `/fx/`.
