# Analytics

Both editions (US and India) run the same build. Analytics comes from three places:

| Tool | What it gives you | Turned on by |
|---|---|---|
| PostHog | Events, funnels, click heatmaps, scroll depth, rage/dead clicks, session replay, retention, paths, web vitals | `VITE_POSTHOG_KEY` env var. With no key, nothing loads and every call is a no-op |
| Vercel Web Analytics | Page views, referrers, countries, devices (no cookies) | Enable in the Vercel dashboard |
| Vercel Speed Insights | Real-user Core Web Vitals per route | Enable in the Vercel dashboard |

Code: `src/lib/analytics.ts` (setup and the `track()` helper) and `src/main.tsx` (init, plus `<Analytics/>` and `<SpeedInsights/>`).

## Setup (Nik)

1. Create a PostHog Cloud project at posthog.com (US region, unless you want EU hosting, in which case use `https://eu.i.posthog.com`). Use **one project for both editions**; the `edition` property splits them.
2. Copy the project API key (starts with `phc_`). It's a public client key, so it's safe in the browser bundle.
3. In **both** Vercel projects (US and India), go to Settings → Environment Variables and add:
   - `VITE_POSTHOG_KEY` = the `phc_...` key (Production, and Preview if you want preview traffic too)
   - `VITE_POSTHOG_HOST` = only needed for EU: `https://eu.i.posthog.com`
4. Redeploy. Vite reads env vars at build time, so a redeploy is required.
5. In each Vercel project: Analytics tab → Enable. Speed Insights tab → Enable.
6. PostHog project settings to change once:
   - **Discard client IP data**: ON (we don't need IPs; GeoIP country still works from the first lookup)
   - Session replay: ON. Leave "Capture console logs" and "Capture network" OFF.
   - Autocapture, heatmaps, web vitals, dead clicks: ON (the client config asks for them; the project toggles must allow them)
   - Data retention: the shortest your plan allows that still covers a school term
7. Check it works: open the site, then PostHog → Activity → you should see `$pageview` events with `edition = us` or `india`.

Local testing: put `VITE_POSTHOG_KEY=phc_...` in `.env.local` and run the dev server. Leave it out to keep local dev silent.

## Event catalog

The list is fixed in code. `track()` only accepts these names and these props, so a typo fails `npm run typecheck`.

| Event | Props | Fires when |
|---|---|---|
| `sign_up_completed` | `method: email \| google` | Email sign-up succeeds; Google: first sign-in for an account under 2 minutes old |
| `sign_in_completed` | `method: email \| google` | Email sign-in succeeds; Google: return from the OAuth redirect |
| `future_letter_started` | `type` (entry type) | New notebook entry created |
| `future_letter_saved` | `type` | Notebook entry saved (fires on blur, so a few per session is normal); Explore letter saved |
| `society_letter_started` | – | "Continue" from the Letters to Society intro |
| `society_letter_submitted` | `topic` (fixed topic list or `none`), `edited` | Society letter inserted or edit saved |
| `banner_viewed` / `banner_clicked` | `banner` id | Landing announcement banners |
| `explore_item_clicked` | `item` (activity id) | An Explore activity card is opened |
| `check_in_completed` | – | "I finished, continue" on Check-In |
| `check_out_completed` | – | Check-Out finish buttons |
| `cta_clicked` | `id`, `location` | Named buttons (survey opens, landing CTAs) |
| `feedback_submitted` | `category` | Feedback form saved |
| `story_submitted` | – | Community story sent for approval |
| `outbound_link_clicked` | `url` (no query string) | Any `<a>` to another domain, captured app-wide |

Automatic (no code needed): `$pageview` on every route change, `$pageleave` (includes max scroll depth), `$autocapture` clicks, `$rageclick`, `$dead_click`, `$web_vitals`, session recordings.

Every event carries the super property **`edition`** (`us` or `india`).

**Adding an event:** add a line to the `Events` type in `src/lib/analytics.ts`, call `track('name', {...})` at the success point (after the database write succeeds, not on button press), and add a row here.

## Dashboards to build in PostHog

Make one dashboard, "DFM overview", then duplicate it and add the filter `edition = india` (and `edition = us`), or add a breakdown by `edition` to each insight.

**Funnels** (Product analytics → New insight → Funnel, conversion window 1 day unless noted):
1. *Core journey*: `$pageview` (path `/`) → `check_in_completed` → `explore_item_clicked` → `check_out_completed`
2. *Activation*: `$pageview` `/` → `$pageview` `/sign-up` → `sign_up_completed` → `future_letter_saved` (7-day window)
3. *Society letters*: `banner_clicked` (banner = society_letters) **or** `explore_item_clicked` (item = society_write) → `society_letter_started` → `society_letter_submitted`
4. *Feedback*: `$pageview` `/feedback` → `feedback_submitted`

Break each funnel down by `edition` and by `$device_type`.

**Heatmaps / click maps:** Toolbar → open the live site → Heatmap. Do the landing page, Explore and Check-In first. Look for dead clicks (people clicking things that aren't buttons) and rage clicks.

**Scroll depth:** Web analytics → Paths, or a trends insight on `$pageleave` averaging `$prev_pageview_max_scroll_percentage`, broken down by `$pathname`.

**Retention:** Retention insight. Start event `sign_up_completed`, return event `future_letter_saved`, weekly. This answers "do students come back to write again?"

**Paths:** User paths starting at `$pageview` `/`. Shows where people go after the landing page and where they drop off.

**Trends:** weekly count of `society_letter_submitted`, `future_letter_saved`, `check_in_completed`, broken down by `edition`.

**Web analytics:** PostHog's Web analytics tab and Vercel Analytics both show traffic. Vercel's is cookieless and counts visitors PostHog misses (Do Not Track, blockers). Use Vercel for raw traffic numbers and PostHog for behavior.

**Session replay:** filter recordings by `edition`, by "has rage click", or by "visited `/society/write` but did not fire `society_letter_submitted`".

## Privacy decisions

Users are students, many of them minors, writing about their mental health. What's in place:

- **Letters never leave in analytics.** `track()` props are ids, enums, counts and booleans only. Never pass letter text, story text, feedback text, emails or names.
- **Autocapture sends no element text** (`mask_all_text: true`). A clicked notebook card could show part of a letter, so PostHog only records the element's tag, classes and position. Heatmaps still work. To name a click, use `cta_clicked` with an id.
- **Session replay masks all text and every input** (`maskTextSelector: '*'`, `maskAllInputs: true`). Replays show layout, movement, clicks and scrolling, with every word replaced by asterisks. Elements with class `ph-no-capture` or attribute `data-private` are blocked entirely (drawn as an empty box) and ignored by autocapture.
  - To get readable UI copy in replays later, every place that renders a letter (Notebook editor and list, Explore saved letter, Society review/done/"my letters", Stories cards, Moderation page) must first carry `className="ph-no-capture"` or `data-private`. After that, change `maskTextSelector` to `'[data-private], .ph-no-capture'`. Don't loosen it before then.
- **Console logs and network bodies are not recorded.**
- **URLs are scrubbed.** Query strings and `#fragments` are stripped from every URL property, including person properties like `$initial_current_url`, before sending (PostHog `before_send`, Vercel `beforeSend`). Supabase puts auth tokens in the URL hash after Google sign-in, so this matters. UTM params are extracted by PostHog before the strip, so campaign attribution still works.
- **Identity is the Supabase user id only.** `posthog.identify(user.id)`, with no email, name or other person properties. Anonymous visitors don't get person profiles (`person_profiles: 'identified_only'`). On sign-out, `posthog.reset()` breaks the link.
- **Do Not Track is respected** (`respect_dnt: true`).
- **Off by default.** No key means no PostHog script and no requests. The SDK (~100 kB gzipped) is a separate chunk loaded only when a key is set, after first render, so it never slows the first paint.

## Minors, COPPA and consent

- **COPPA (US, under 13):** DFM targets students. If any US users could be under 13, behavioral tracking and session replay of those users needs verifiable parental consent, or the school acting on parents' behalf for an educational purpose. The simplest safe options: confirm the US audience is 13+ (and say so in the terms), or disable session replay for the US edition (`disable_session_recording: site.id === 'us'` in `initAnalytics`).
- **FERPA:** if a school deploys DFM, analytics tied to a student account may count as education records. Keep identification to the opaque user id (as now) and keep retention short.
- **India (DPDP Act 2023):** processing data of under-18s needs verifiable parental consent, and tracking/behavioral monitoring of children is restricted. For the India edition, consider turning off session replay and autocapture, or gating PostHog behind a consent step.
- **Cookie notice:** not built. PostHog sets a first-party cookie/localStorage id. For EU visitors (or to be conservative with minors), add a small consent notice and initialise PostHog only after opt-in (`opt_out_capturing_by_default: true`, then `posthog.opt_in_capturing()` on accept). Vercel Web Analytics is cookieless and doesn't need consent.
- Update the privacy policy to name PostHog and Vercel as processors, list what's collected (pages visited, clicks, masked session recordings, device/browser, approximate country) and what's not (letter content, names, emails).
- Sign a DPA with PostHog (available in their settings).
