// Product analytics (PostHog). Off unless VITE_POSTHOG_KEY is set, so local dev,
// previews without the key, and forks send nothing. See docs/analytics.md.
//
// PRIVACY: users are students writing about mental health. Never pass letter text,
// emails, names, or any free text a user typed as event properties. IDs, enums,
// counts and booleans only.
import type { PostHog } from 'posthog-js';
import { site } from '../site';
import supabase from '../supabase/client';

// The fixed event catalog. Adding an event = add a line here and to docs/analytics.md.
type Events = {
  sign_up_completed: { method: 'email' | 'google' };
  sign_in_completed: { method: 'email' | 'google' };
  future_letter_started: { type: string };
  future_letter_saved: { type: string };
  society_letter_started: Record<string, never>;
  society_letter_submitted: { topic: string; edited: boolean };
  banner_viewed: { banner: string };
  banner_clicked: { banner: string };
  explore_item_clicked: { item: string };
  check_in_completed: Record<string, never>;
  check_out_completed: Record<string, never>;
  cta_clicked: { id: string; location: string };
  feedback_submitted: { category: string };
  story_submitted: Record<string, never>;
  outbound_link_clicked: { url: string };
};
export type AnalyticsEvent = keyof Events;

const KEY = import.meta.env.VITE_POSTHOG_KEY as string | undefined;
let ph: PostHog | undefined; // set once the lazily loaded SDK is ready
let started = false;

// Drop query strings and #fragments from URLs: Supabase puts auth tokens in the
// hash after OAuth/magic-link redirects. UTM params are extracted by PostHog first.
const stripUrl = (v: unknown) => (typeof v === 'string' && /^https?:\/\//.test(v) ? v.split(/[?#]/)[0] : v);

export function initAnalytics() {
  if (!KEY || started) return;
  started = true;
  // Google sign-in finishes on a redirect back here, not on the sign-in page.
  // Read the URL now, before Supabase strips the token from it.
  let oauthReturn = /access_token=|[?&]code=/.test(location.href);

  // Loaded as a separate chunk so the SDK never ships to builds without a key.
  import('posthog-js').then(({ default: posthog }) => {
    posthog.init(KEY, {
      api_host: import.meta.env.VITE_POSTHOG_HOST || 'https://us.i.posthog.com',
      person_profiles: 'identified_only',
      capture_pageview: 'history_change', // SPA route changes -> $pageview
      capture_pageleave: true, // carries max scroll depth of the page just left
      autocapture: true,
      rageclick: true,
      capture_dead_clicks: true,
      enable_heatmaps: true,
      capture_performance: { web_vitals: true },
      respect_dnt: true,
      // Autocapture keeps the clicked element's tag/classes/position (enough for
      // heatmaps and click maps) but never its text, since a clicked card can show a letter.
      mask_all_text: true,
      mask_all_element_attributes: false,
      enable_recording_console_log: false,
      session_recording: {
        maskAllInputs: true,
        // ponytail: masks ALL text in replays, letters included. Replays still show layout,
        // clicks and scrolling. Loosen to '[data-private], .ph-no-capture' only once every
        // letter render site carries one of those.
        maskTextSelector: '*',
        blockSelector: '.ph-no-capture, [data-private]',
      },
      before_send: (event) => {
        if (!event) return null;
        // Person props ($initial_current_url etc.) ride along in $set/$set_once, so scrub those too.
        const p = event.properties;
        for (const o of [p, p.$set, p.$set_once, event.$set, event.$set_once]) {
          if (o && typeof o === 'object') for (const k of Object.keys(o)) o[k] = stripUrl(o[k]);
        }
        return event;
      },
    });
    posthog.register({ edition: site.id });
    ph = posthog;

    // Identify by Supabase user id only: no email, no name, no $set.
    supabase.auth.onAuthStateChange((evt, session) => {
      const user = session?.user;
      if (user && posthog.get_distinct_id() !== user.id) posthog.identify(user.id);
      if ((evt === 'SIGNED_IN' || evt === 'INITIAL_SESSION') && oauthReturn && user?.app_metadata?.provider === 'google') {
        oauthReturn = false;
        // ponytail: "new account" = created in the last 2 minutes; good enough for a funnel.
        const isNew = Date.now() - Date.parse(user.created_at) < 120_000;
        track(isNew ? 'sign_up_completed' : 'sign_in_completed', { method: 'google' });
      }
      if (evt === 'SIGNED_OUT') {
        posthog.reset();
        posthog.register({ edition: site.id });
      }
    });
  });

  // Outbound links, app-wide, with no per-link code.
  document.addEventListener('click', (e) => {
    const a = (e.target as Element | null)?.closest?.('a[href]') as HTMLAnchorElement | null;
    if (a && a.host && a.host !== location.host) track('outbound_link_clicked', { url: stripUrl(a.href) as string });
  }, true);
}

export function track<E extends AnalyticsEvent>(
  event: E,
  ...props: Events[E] extends Record<string, never> ? [] : [Events[E]]
) {
  ph?.capture(event, props[0]);
}

// For Vercel Web Analytics: same URL scrubbing.
export const scrubVercelEvent = <T extends { url: string }>(e: T) => ({ ...e, url: stripUrl(e.url) as string });
