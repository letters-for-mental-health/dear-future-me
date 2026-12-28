// Which DFM edition this build is. Set VITE_SITE=india on the India Vercel project.
// Everything that differs between editions reads from `site`. Never branch on hostname.
//
//   change both editions  -> edit the page/component
//   change US only        -> edit src/site/us.ts
//   change India only     -> edit src/site/india.ts
//   add a new difference  -> add the field to src/site/types.ts, fill it in both
import { us } from './us';
import { india } from './india';
import type { SiteConfig, SiteId } from './types';

export type { SiteConfig, SiteId, NavLink, CrisisLine } from './types';

export const editions: Record<SiteId, SiteConfig> = { us, india };

export const SITE_ID: SiteId = import.meta.env.VITE_SITE === 'india' ? 'india' : 'us';

export const site: SiteConfig = editions[SITE_ID];

// Where sign-in lands when no page asked for it (pages pass `state.from` to come back),
// and where "Continue as Guest" goes. Derived from features so they never point at a route that is off.
export const AFTER_SIGN_IN = site.features.notebook ? '/notebook' : '/letters';
export const GUEST_START = site.features.explore ? '/explore' : '/society';

// Public contact address, shown on /support and /privacy. Same address as SECURITY.md and LICENSE.
export const CONTACT_EMAIL = 'hello@ilmha.org';
