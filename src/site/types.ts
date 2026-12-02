// Shape every DFM edition must fill in. Add a field here, then TypeScript
// makes you set it in both us.ts and india.ts — that is the point.
// These files must stay plain data (no import.meta.env) because vite.config.ts imports them too.

export type SiteId = 'us' | 'india';

export interface NavLink {
  label: string;
  path: string;
}

export interface CrisisLine {
  name: string;
  /** Digits as shown to the reader, e.g. "988" or "1-800-891-4416". */
  display: string;
  /** What goes after tel:. */
  tel: string;
  /** Full sentence shown to the reader. "{number}" becomes a tap-to-call link. */
  sentence: string;
  /** Official page for the service. */
  url: string;
}

export interface SiteConfig {
  id: SiteId;
  /** Edition name shown to people. */
  name: string;
  /** Canonical origin, no trailing slash. */
  url: string;
  /** True once `url` resolves. Other editions only link or redirect here when live. */
  live: boolean;
  /** BCP 47 tag: drives <html lang> and date formatting. */
  locale: string;
  meta: {
    title: string;
    description: string;
  };
  nav: NavLink[];
  /**
   * What this edition has. A route whose flag is false redirects to "/" (App.tsx),
   * and nav, footer and in-page links to it are hidden.
   */
  features: {
    /** US landing banner promoting Letters to Society. */
    societyLettersBanner: boolean;
    /** US landing banner promoting the DFM voice app. */
    voiceAppBanner: boolean;
    /** Site-wide strip above the nav announcing the Alliance, with its live student count. */
    allianceBanner: boolean;
    /** Full About team (all co-founders + team members). Off on India, which credits only Nikhilesh and Tanvi. */
    teamMembers: boolean;
    /** /check-in, with the pre survey. */
    checkIn: boolean;
    /** /check-out, with the post survey. */
    checkOut: boolean;
    /** /explore: activities, plus the society feed as a section. */
    explore: boolean;
    /** /stories: student testimonials. */
    stories: boolean;
    /** /before-it-breaks and the external game link in the nav. */
    beforeItBreaks: boolean;
    /** /feedback. */
    feedback: boolean;
    /** /notebook (letters, notes, wins) and the "My Notebook" nav button. */
    notebook: boolean;
    /** /letters: a focused page for letters to your future self. */
    lettersPage: boolean;
    /** /society: the society feed as its own page. */
    societyPage: boolean;
  };
  /**
   * The page at "/". 'full' is the original landing page. 'letters' is a short home
   * built around Letters to Self and Letters to Society, with its copy here.
   */
  home:
    | { layout: 'full' }
    | {
        layout: 'letters';
        /** Handwritten greeting above the headline. */
        greeting: string;
        title: string;
        lead: string;
        self: { title: string; body: string; cta: string };
        society: { title: string; body: string; cta: string };
      };
  crisis: {
    /** One sentence shown before the numbers. */
    intro: string;
    lines: CrisisLine[];
    /** Optional last line, e.g. the general emergency number. */
    emergency?: string;
  };
  /** Pre/post check-in survey links (research data). */
  surveys: {
    pre: string;
    post: string;
  };
  /** Before It Breaks teaser choices: a course load and what it costs. */
  gameChoices: { label: string; stress: number; energy: number; social: number }[];
  /** Copy that names region-specific school pressure. */
  copy: {
    /** Landing hero: "remember who you are beyond ..." */
    landingBeyond: string;
    /** About page, "What the platform does". Only list features this edition has. */
    platformFeatures: string[];
  };
  /** Region spelling for words that differ between US and Indian English. */
  words: {
    program: 'program' | 'programme';
  };
}
