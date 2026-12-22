import { PageWrapper } from '../components/layout/PageWrapper';
import { CONTACT_EMAIL, editions } from '../site';

const link = 'text-[#5D8E67] font-semibold underline underline-offset-2';

// Absolute US links: the India edition has no /feedback or /notebook route of its own.
const sections: { title: string; body: React.ReactNode }[] = [
  {
    title: 'Email us.',
    body: <>Questions, problems or ideas: <a href={`mailto:${CONTACT_EMAIL}`} className={link}>{CONTACT_EMAIL}</a>. Please don't include private notebook content.</>,
  },
  {
    title: 'Send feedback.',
    body: <>You can also use <a href={`${editions.us.url}/feedback`} className={link}>our feedback form</a>. It is sent without your name, so add your email if you want a reply.</>,
  },
  {
    title: 'Report a post.',
    body: 'In the app, tap the "…" on any story or letter and choose Report or Hide this post. Our team reviews reports.',
  },
  {
    title: 'Delete your account.',
    body: <>Open Settings in the app, or <a href={`${editions.us.url}/notebook`} className={link}>your notebook page</a> on the US website, and choose Delete account. If you can't sign in, email us from the address you signed up with.</>,
  },
  {
    title: 'If you need help now.',
    body: <>We are not a crisis service. In the US, call or text <a href="tel:988" className={link}>988</a>. For other countries, see <a href="https://ilmha.org/helplines" className={link}>ilmha.org/helplines</a>.</>,
  },
];

export function SupportPage() {
  return (
    <PageWrapper>
      <article className="dfm-container max-w-3xl pt-16 sm:pt-20 pb-20">
        <h1 className="dfm-h1 mb-3">Support</h1>
        <p className="dfm-body mb-8">Help with the Dear Future Me app and website.</p>
        {sections.map(({ title, body }) => (
          <section key={title} className="mb-6">
            <h2 className="font-comfortaa font-bold text-ink text-lg mb-2">{title}</h2>
            <p className="dfm-body">{body}</p>
          </section>
        ))}
      </article>
    </PageWrapper>
  );
}
