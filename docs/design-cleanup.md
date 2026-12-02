# Design cleanup (dfm-v2)

Refinement pass, not a rebrand. Colors, grid paper, handwriting, sticky notes and DFM icons stay.
Owner: dfm-design-shell. Flow pages (CheckIn, CheckOut, Notebook, auth, Society) are dfm-design-flows.

## Conventions (use these in new code)

| Need | Use |
|---|---|
| Page width + gutters | `.dfm-container` (max-w-page 1152px, px 16/24/32) |
| Section rhythm | `.dfm-section` (py 64 → 80) |
| Handwritten kicker above a heading | `.dfm-eyebrow` |
| Headings | `.dfm-h1` (36/48), `.dfm-h2` (30/36), `.dfm-h3` (18) |
| Body copy | `.dfm-lead` (16/18), `.dfm-body` (15) |
| Body text color | `text-ink` (#3a5c42, 6.9:1) / `text-ink-muted` (#4F6F57, 5.2:1) |
| Heading/accent color | `text-green-deep` (#46744F, 5:1 on cream) |
| Paper card | `.dfm-card` or `bg-paper border-line/60` |
| Buttons | `<Button>`: pill, 40/48/56px tall, one `primary` per view |
| Text link | `.dfm-link` |
| Focus | global `:focus-visible` outline; don't remove it without a replacement |

Old hex classes (`text-[#5D8E67]`, `bg-[#F9F5ED]` ...) still work; tokens are additive.

## Punch list (priority order)

### Shell
- [x] Body text used `#5D8E67` at 50 to 75% opacity: 2.2 to 3.4:1 on cream, fails AA. Added `ink` / `ink-muted` tokens.
- [x] No consistent focus state (some `focus:ring`, most none). Global `:focus-visible` outline + skip link.
- [x] Navbar: double hover cue (pill bg + animated underline), 13px labels, "Home" duplicated the logo, mobile menu didn't close on navigate / Escape, no `aria-expanded`. Rebuilt with one pill style, 14px, 36px targets, 48px mobile rows.
- [x] Navbar wrapped at 1024px. Before It Breaks external link now shows from xl; still in mobile menu, Explore and Landing.
- [x] Footer said "In collaboration with NeuroHealth Alliance" twice. Bottom bar is now just the copyright.
- [x] Buttons: mixed radii (xl/2xl vs pill nav), hover scale jiggle, `focus` ring on mouse click. Now pill, color-only hover, `focus-visible`.
- [x] `card-hover` lifted 4px with a heavy shadow. Now 2px, softer.
- [x] Containers ranged from max-w-4xl to 7xl with px-4/5/6/10. One `max-w-page` container.

### Landing
- [x] Hero has 6 competing elements above the fold (letter, 2 portal cards, receipt, 3 sticky notes, 4 handwritten labels, 5 floating stars). Now: letter + two doors (Explore, Stories), proof row, 2 stars.
- [x] Two CTAs in hero plus "Step 1" card that duplicates "Start Reflection". One primary, one text link.
- [x] "How it works" zig-zag offsets (`ml-10 sm:ml-24`) read as misalignment; interleaved stickers/icons add noise. Straight timeline.
- [x] Before It Breaks section has two buttons that do the same thing ("Enter the Semester", "Open Simulator").
- [x] Mini game widget appears twice (step 3 and BIB section). Keep the BIB one.
- [x] Community wall shows nothing but a heading while loading or when empty.
- [x] Mini meter animates `width` (layout transition). Use `scaleX`.
- [x] Render `<SiteBanners />` below the hero.
- [x] Analytics: `track('cta_clicked', ...)` on primary CTAs (requested by dfm-analytics).

### About
- [x] Centered everything + 9 sections of equal weight. Group: mission, the number, why we exist, reach, team, partners.
- [x] "Our reach" + "What the platform does" + "What we believe" are three similar card grids in a row. Tighten.
- [x] Muted body copy contrast.

### Stories
- [x] Equal-height grid with variable-length notes leaves ragged gaps. CSS columns (masonry) instead.
- [x] "Write to Society" link styled differently from `<Button>`.
- [x] Error text `text-red-500` on cream is low contrast; loading/empty text at 40% opacity.
- [x] Data note (not design): several testimonials appear twice in the DB. Hidden client-side; the rows still need cleaning.

### Feedback
- [x] Category chips are now a radio fieldset, the textarea has a label, and switching category keeps the draft.
- [x] Contrast on placeholder/hint text.

### Before It Breaks
- [x] Same width-animation and floating-decoration cleanup as Landing; one primary CTA.

### Left open
- India nav has 7 items. It fits at 1024px only because Before It Breaks moves to the menu below xl. Adding another top-level item means moving the desktop breakpoint to xl.
- The Before It Breaks logo PNG has a soft glow and low-contrast text, so it isn't used in the page hero. It needs a crisp SVG/PNG export before it goes back in.
- Flow pages (CheckIn, CheckOut, Notebook, auth, Society) are dfm-design-flows' to move onto these tokens.
