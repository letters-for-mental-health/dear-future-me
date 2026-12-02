# Dear Future Me: notes for agents

Dear Future Me (DFM) is a student mental-health site: check in, write letters to
your future self, write anonymous letters to society, check out. The India edition
has only the two letter features. Vite + React 18 +
TypeScript + Tailwind 3 + Supabase, deployed on Vercel.

One codebase builds two editions:

| Edition | Build | Domain |
|---|---|---|
| US (default) | `npm run build` | dearfutureme.ilmha.org |
| India | `VITE_SITE=india npm run build` | india.dearfutureme.ilmha.org |

## How editions work

`src/site/index.ts` reads `VITE_SITE` at build time and exports `site`, the config
for this build. Everything that differs between editions comes from `site`.
Never branch on `window.location.hostname`.

- Change India only: edit `src/site/india.ts`.
- Change US only: edit `src/site/us.ts`.
- Change both: edit the page or component.
- New difference between editions: add the field to `src/site/types.ts`. TypeScript
  then fails until you fill it in both `us.ts` and `india.ts`.

What lives in the edition config: name, canonical URL, `live` flag, locale, meta title and
description, nav items, feature flags (`site.features.*`), the home page (`site.home`),
crisis helplines, survey links, region copy (`site.copy.*`), and spelling
(`site.words.program` is "program" or "programme").

### Feature flags

`site.features` says which features an edition has:

| Flag | Route / surface | US | India |
|---|---|---|---|
| `checkIn`, `checkOut` | `/check-in`, `/check-out` (with the research surveys) | on | off |
| `explore` | `/explore` (activities + the society feed section) | on | off |
| `stories` | `/stories` | on | off |
| `beforeItBreaks` | `/before-it-breaks` + the game link in the nav | on | off |
| `feedback` | `/feedback` + footer link | on | off |
| `notebook` | `/notebook` + "My Notebook" nav button | on | off |
| `lettersPage` | `/letters`: letters to your future self (`journals`, type `letter`) | off | on |
| `societyPage` | `/society`: the society feed as its own page | off | on |
| `societyLettersBanner`, `voiceAppBanner` | landing banners | on | off |

India has exactly two features, Letters to Self and Letters to Society. Always on in
both: `/`, `/about`, `/sign-in`, `/sign-up`, `/society/write`, `/society/moderate`.

- A route whose flag is off redirects to `/`. This is done once, with `gate()` in
  `src/App.tsx`. Do not add `if (site.id === ...)` checks in pages.
- Links to a feature check its flag (nav in `site.nav`, footer in `src/data`, Navbar
  extras). Sign-in lands on `AFTER_SIGN_IN` and "Continue as Guest" on `GUEST_START`
  (both in `src/site/index.ts`, derived from the flags). Pages that send people to
  sign in pass `state: { from }` so they come back.
- `site.home.layout` picks the home page: `'full'` is `LandingPage`, `'letters'` is
  `LettersHomePage`, whose copy lives in the config next to the flag.
- New feature: add the flag to `types.ts`, set it in both editions, wrap the route in
  `gate()`.

### Society letters are per edition

`society_letters.edition` is `'us'` or `'india'` (default `'us'`, migration
20261004000000). US and India letters never share a feed:

- Every insert sets `edition: site.id` (`WriteToSocietyPage`).
- Every read filters `.eq('edition', site.id)`: the public feed
  (`SocietyLettersSection`, used by US Explore and India `/society`) and the
  author's own list on `/society/write`.
- `/society/moderate` shows one edition at a time (US/India toggle, defaults to this
  build's edition) with an edition badge on each letter.

Where it surfaces:

- `index.html`: `%SITE_*%` placeholders, filled by the plugin in `vite.config.ts`,
  which also emits `robots.txt` and `sitemap.xml` per edition.
- `src/data/index.ts`: re-exports `navLinks`, survey URLs and `gameChoices` from
  `site`, so pages keep importing from `../data`.
- `src/site/CrisisNote.tsx`: the helpline sentence on the About page. Use it anywhere
  crisis lines are shown. Never hardcode a helpline number in a page.
- `src/App.tsx`: `/india` on the India build goes home. On the US build it redirects
  to the India site when `india.live` is true, otherwise to `/society/write`.
  **Flip `live` to `true` in `src/site/india.ts` after the India subdomain resolves.**

Keep `src/site/us.ts`, `india.ts` and `types.ts` as plain data with no
`import.meta.env`, because `vite.config.ts` imports them too.

Crisis numbers are safety-critical. Before changing one, check the official source
(listed in a comment at the top of `india.ts`) and update the "checked" date there.

## Repo map

```
src/
  site/          edition configs (us, india, types) + CrisisNote
  data/          shared static content; re-exports edition values
  pages/         one file per route (routes are in App.tsx)
  components/
    layout/      AppShell, Navbar, Footer, PageWrapper
    ui/          small shared pieces (Button, cards, slots)
    banners/     landing banners, gated by site.features
    explore/     Explore page sections
  context/       auth (Supabase)
  supabase/      browser Supabase client
  lib/           analytics
  index.css      theme; colours and fonts also in tailwind.config.js
api/             Vercel serverless functions (cron)
supabase/        migrations (live), pending (not applied), schema.sql, README, edge functions
public/          static files (fact sheet)
(feature handoffs now live in the private lmha-ops repo, dfm/docs/handoff/)
```

## Commands

```
npm run dev            # US, http://localhost:5173
npm run dev:india      # India
npm run build          # US build into dist/
npm run build:india    # India build into dist/
npm run typecheck
npm run lint
```

## Deploy

Two Vercel projects point at this one repo. They differ only in the
`VITE_SITE` environment variable (`india` on the India project, unset on US).
`vercel.json` is shared by both: the SPA fallback rewrite and the cron apply to
each project. Both need `VITE_SUPABASE_URL` and `VITE_SUPABASE_ANON_KEY`.

## Supabase

Both editions talk to the same Supabase project, which LMHA also uses (the root `.env` holds the public
`VITE_` values and is committed on purpose; never add a secret to it). Read
`supabase/README.md` first: `migrations/` holds only SQL that is live, `pending/` holds
unapplied SQL (never apply the portal files here). Apply SQL by hand in the SQL editor; never
`supabase db push`. The LMHA safeguarding trigger, review-queue view and `nlmha-letter-uploads`
bucket are live. Read `lmha-ops dfm/docs/handoff/` before touching
society letters: `society-letters.md` covers RLS, moderation, rate limits and the
admin account.

## Conventions

- Keep the existing design: colours and fonts come from `tailwind.config.js` and
  `src/index.css`. Do not introduce new palettes.
- User-facing copy is plain and warm. No em dashes, no marketing voice.
- Commit only the files you changed (`git add <paths>`), never `git add -A`.
- Verify with `npm run typecheck` and both builds before you push.
