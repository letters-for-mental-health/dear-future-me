# Design cleanup: in-app flows

Owner: dfm-design-flows. Scope: CheckIn, CheckOut, MyNotebook, SignIn, SignUp,
WriteToSociety, SocietyModeration. Refinement only. Supabase queries, auth,
routes and the verbatim anonymity copy (handoff/society-letters.md §1) stay identical.
Pages read no edition flags, so US and India render the same flows.

## Flows

Audit 2026-10-03, screenshots at 1440 and 390 (mocked session, local only).

### Write to Society (P0)
- [x] No sense of where you are in intro → write → review → done. Add a 3-step progress row.
- [x] Write step: "Continue" silently does nothing on an empty letter. Disable it until there's text.
- [x] Editing a pending letter looks identical to writing a new one. Say "Editing your letter" and keep "Back" from dropping the edit silently.
- [x] Character count is 10px at 30% opacity, effectively invisible. Make it readable and warn near the limit.
- [x] Edit/delete icon buttons are 22px targets with 30% contrast. Bump to 40px and label them.
- [x] Topic chips: no `aria-pressed`, unselected text at 70% on cream fails contrast.
- [x] No loading state for "Your letters"; list just pops in.
- [x] Inline delete confirm squeezes three items on one line at 390.

### My Notebook (P0)
- [x] 390: sidebar takes 2/3 of the screen and the editor is ~120px wide. Needs a list/editor switch on mobile.
- [x] Sidebar toggle button overlaps the entry type chip.
- [x] New entry is two steps (pick 9px type pill, then "New entry"). Replace with three direct "New letter / note / win" buttons.
- [x] Saves on blur with no feedback. Show "Saving… / Saved".
- [x] Footer renders under a full-height app shell; page height uses 3.5rem but should fill the viewport cleanly.
- [x] 22 spiral rings crush together at narrow widths.
- [x] Delete icon has no label; empty state copy is thin.

### Check-in / Check-out (P1)
- [x] Check-in shows the logo twice (header + survey card). Drop the header one.
- [x] Privacy list uses star icons for non-star items.
- [x] Check-out has two finish buttons ("Finish Journey" in the card and "Save & Finish"). Keep one, after the optional reflection.

### Sign in / Sign up (P1)
- [x] Labels aren't tied to inputs; password toggle has no label; no `autocomplete`.
- [x] Inputs scale on focus, button glows on hover. Both fight the calm tone. Remove.
- [x] Google and Guest carry the same weight. Guest becomes a quiet text link.
- [x] Raw Supabase error text shown as-is in a red box. Keep text, use the peach error style and `role="alert"`.

### Moderation (P2)
- [x] While the moderator check runs, page shows an empty "Nothing in pending" list. Add a loading state.
- [x] Tab counts wrap onto a second line at 390.
- [x] Reject confirm says "Confirm". Say what it does.

### Also done
- Google sign-in/up hidden behind `GOOGLE_AUTH_ENABLED = false` (prod Supabase has no Google provider yet). Handler code kept.
- Notebook and moderation dates use `site.locale`.
- Secondary text moved to `text-ink-muted`, small labels to `text-ink` (shell tokens, f08a0e5).
- Check-out: the reflection is labelled optional and the single "Finish check-out" sits below it.

### Left for later
- SurveyActionCard (shared, dfm-design-shell) wraps "Post-Reflection Check-In" mid-word at 390px.
- Notebook still saves on blur only. A debounce autosave would be safer but changes write frequency, so it was left alone.
