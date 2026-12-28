import { PageWrapper } from '../components/layout/PageWrapper';
import { CONTACT_EMAIL, editions } from '../site';

const MIN_AGE = 13;

// Absolute link: the India edition has no /feedback route of its own.
const contact = <a href={`${editions.us.url}/feedback`} className="text-[#5D8E67] font-semibold underline underline-offset-2">our feedback form</a>;
const email = <a href={`mailto:${CONTACT_EMAIL}`} className="text-[#5D8E67] font-semibold underline underline-offset-2">{CONTACT_EMAIL}</a>;

// Public URL the App Store links to. Keep in step with STORE/APP_STORE_LISTING.md on voice-v1.
const sections: { title: string; body: React.ReactNode }[] = [
  {
    title: 'What stays on your device.',
    body: 'Recordings you make in the app are stored on your phone and are never uploaded. Speech is transcribed on your device using Apple\'s speech recognition. If you never sign in, your notebook stays on your phone. If you ask the app to put a letter on your calendar, a copy of its title and open date is written to your Apple Calendar; that copy is governed by Apple, not by us.',
  },
  {
    title: 'What we collect when you sign in.',
    body: 'Your email address (or the identity Google or Apple provides) and the name or nickname you enter at sign-up. The notebook content you create: entries, letters, reflections and takeaways, with their dates, titles, tags, a mood label the app may attach, and the name of the device the entry was made on. If the app notices words that may signal a crisis, it stores a yes/no safety flag on that entry so the same crisis resources appear on every device. This is stored so the same notebook appears on all your devices and on our website. We use Supabase, hosted in the United States, to store it. Access is restricted to your account.',
  },
  {
    title: 'Community content.',
    body: 'Letters you write to the Society and stories you submit are read by our moderators before anything is shown. Letters are shown without your name or email. Stories may show the public name you choose to give. Feedback is sent without your name or account. If you type your email into it, we will see it.',
  },
  {
    title: 'Analytics.',
    body: 'The website uses Vercel Analytics and Vercel Speed Insights to count page views and measure speed. They set no cookies and do not track you across sites. The website also uses PostHog to learn how people use it: pages visited, buttons and links clicked, how far you scroll, and page speed. PostHog keeps a random ID in a cookie and in your browser storage so it can tell visits apart. When you are signed in, that ID is your account ID, never your name or email. PostHog may record some visits to show layout, clicks and scrolling, with all text and typing hidden. We never send the text you write, your name or your email to any of these services. If your browser sends a Do Not Track signal, PostHog does not run. The iPhone app contains no analytics or advertising software.',
  },
  {
    title: 'What we do not do.',
    body: 'We do not sell your data or share it for advertising. We do not read your notebook except when you ask us for support.',
  },
  {
    title: 'Surveys.',
    body: 'The optional Reflect check-in and check-out surveys are hosted by QuestionPro and governed by its privacy policy; they do not collect your name.',
  },
  {
    title: 'Children.',
    body: `The app and website are for people ${MIN_AGE} and older. We do not knowingly collect data from anyone younger; if you believe we have, contact us and we will delete it.`,
  },
  {
    title: 'Deleting your data.',
    body: <>Deleting an entry removes it from all your devices and marks it deleted on our server. The marked entry is kept so your other devices can catch up, and it is erased when you delete your account. To delete your account, open Settings in the app or your notebook page on the US website and choose Delete account. This erases your sign-in, profile, notebook, letters, stories and any feedback sent with your account email. Activity saved without signing in, such as vision boards, accomplishments and survey completions, is not linked to an account, so it cannot be traced to you and is not removed. The LMHA newsletter is a separate list; use the unsubscribe link in any newsletter email to leave it. If you cannot sign in, email {email} from the address you signed up with.</>,
  },
  {
    title: 'Crisis support.',
    body: 'If your words suggest you may be in danger, the app shows crisis resources such as the 988 Suicide & Crisis Lifeline. This is informational and not a substitute for professional help.',
  },
  {
    title: 'Contact.',
    body: <>Email us at {email}, or use {contact}.</>,
  },
];

export function PrivacyPage() {
  return (
    <PageWrapper>
      <article className="dfm-container max-w-3xl pt-16 sm:pt-20 pb-20">
        <h1 className="dfm-h1 mb-3">Dear Future Me Privacy Policy</h1>
        <p className="dfm-body mb-8">Effective December 21, 2026</p>
        <p className="dfm-body mb-8">
          Dear Future Me ("we") makes a reflective notebook app and website. This policy explains what we collect and why.
        </p>
        {sections.map(({ title, body }) => (
          <section key={title} className="mb-6">
            <h2 className="font-comfortaa font-bold text-ink text-lg mb-2">{title}</h2>
            <p className="dfm-body">{body}</p>
          </section>
        ))}
        <p className="dfm-body mt-10">Changes to this policy will be posted on this page.</p>
      </article>
    </PageWrapper>
  );
}
