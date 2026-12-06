import { LMHA_NAME, LMHA_URL } from '../components/ui/PartnerLogoSlot';
import { IconPlaceholder } from '../components/ui/IconPlaceholder';
import { DfmIconSlot } from '../components/ui/DfmIconSlot';
import { PageWrapper } from '../components/layout/PageWrapper';
import { motion } from 'framer-motion';
import { timelineItems } from '../data';
import { CrisisNote } from '../site/CrisisNote';
import { site } from '../site';
// Student faces are blurred in these files before they are committed.
import workshopRoom from '../assets/workshops/workshop-room.jpg';
import libraryLetters from '../assets/workshops/library-letters.jpg';
import origami from '../assets/workshops/origami.jpg';
import writingTable from '../assets/workshops/writing-table.jpg';

const teamImageModules = import.meta.glob('../assets/team/*.{png,PNG,jpg,JPG,jpeg,JPEG,webp,WEBP,avif,AVIF}', {
  eager: true,
  import: 'default',
}) as Record<string, string>;

const workshopPhotos = [
  { src: workshopRoom, alt: 'A full classroom of students at a Dear Future Me workshop' },
  { src: libraryLetters, alt: 'Students writing letters with markers at a library workshop' },
  { src: origami, alt: 'Students folding origami during a reflection activity' },
  { src: writingTable, alt: 'Students writing on colored paper around a table' },
];

const beliefs = [
  { icon: 'heart', text: 'Students deserve spaces where they can reflect without being ranked, scored, or compared.' },
  { icon: 'shield', text: 'Mental wellness is not a reward for achievement. It\'s a foundation for it.' },
  { icon: 'users', text: 'You don\'t have to feel alone in what you\'re going through.' },
  { icon: 'star', text: 'Rest, play, creativity, and relationships are not distractions. They are the point.' },
];

const keyStats = [
  { value: '1,109', label: 'Pre-survey responses', sub: 'from students across 26 schools', accent: 'bg-[#FEE188]/30 border-[#FEE188]' },
  { value: '703', label: 'Completed both surveys', sub: 'the matched set behind our results', accent: 'bg-[#FFD1BD]/30 border-[#FFD1BD]' },
  { value: '720', label: 'Workshop attendees', sub: 'in-person, at school events', accent: 'bg-[#9FD89C]/25 border-[#9FD89C]' },
  { value: '26', label: 'Schools reached', sub: 'our strongest measure of scale', accent: 'bg-[#B7E3FF]/30 border-[#B7E3FF]' },
];

type TeamMember = {
  name: string;
  role: string;
  bio: string;
  key: string;
};

const coFounders: TeamMember[] = [
  {
    name: 'Nikhilesh Suravarjjala',
    role: 'Co-Founder',
    key: 'Nikhilesh',
    bio: "Hey, I'm Nikhilesh Suravarjjala. I've always been drawn to building things that combine innovation with impact, from wildfire detection technologies to digital learning platforms. To me, Dear Future Me is one of those projects close to my heart — the main purpose is so that high schoolers could take time to pause, reflect, and really connect with who they are even during super high-pressure moments. DFM's vision was to create a space where emotional growth and intentional check-ins feel empowering, and I'm proud of how our team has brought that to life.",
  },
  {
    name: 'Tanvi Bharadwaj',
    role: 'Co-Founder',
    key: 'Tanvi',
    bio: "Hi, I'm Tanvi Bharadwaj! I build with purpose, combining my passions for health, tech, and education. What started as a simple letter to myself grew into Dear Future Me, an initiative giving high school students space to explore who they are and what they stand for, beyond college admissions and test scores. I'm proud to have built a community that celebrates each other's achievements, no matter how big or small. Beyond DFM, I build apps to improve health literacy for patients and gamify media literacy for kids. Every project I take on is driven by the same goal: to create tools and experiences that empower people, spark curiosity, and make a real impact.",
  },
  {
    name: 'Suhani Gupta',
    role: 'Co-Founder',
    key: 'Suhani',
    bio: "Hi, I'm Suhani Gupta, a senior at Dublin High School. I've always cared about mental health because I've seen how much academic pressure can affect people, including myself and those around me. Through HOSA, projects like InsightInno with the Dublin Mayor, and other experiences, I've realized how important it is to create spaces where students feel supported beyond academics. That's why I helped start Dear Future Me. To me, this project is about giving students room to breathe, reflect, and remind themselves that who they are matters more than any grade on a transcript.",
  },
];

const teamMembers: TeamMember[] = [
  {
    name: 'Arnav Kakani',
    role: 'Chief Technology Officer',
    key: 'Arnav',
    bio: "Hi, I'm Arnav Kakani, Chief Technology Officer at Dear Future Me. I built the Swift app and backend behind DFM Voice, so a student can tap a widget on their lock screen and just say what's on their mind, instead of staring at a blank form. Outside of DFM, I do AI research (I'm lead author on a paper at the MATH-AI workshop at NeurIPS 2026) and co-founded DebateSim and the AeroHacks hackathon. I'm part of this team because I've seen what academic pressure does to people in my own community, including people I knew. When you're overwhelmed, talking is easier than typing, and I want what we build to meet students in that moment.",
  },
  {
    name: 'Sophia Wang',
    role: 'Team Member',
    key: 'Sophia',
    bio: "Hi, I'm Sophia Wang. There are times when academic and school pressures trigger self-deprecating thoughts that break me down. What I found helpful is remembering and noting the things that make me unique beyond academics, which is why I support Dear Future Me to help others in similar situations. This year, I hope to engage more of our audience by expanding our social media presence with content that brings comfort and stress relief.",
  },
  {
    name: 'Thanh Duong',
    role: 'Team Member',
    key: 'Thanh',
    bio: 'Hi, I’m Thanh Duong! Mental health is something deeply important to me because I’ve seen friends and family struggle with it firsthand. That’s why the project Dear Future Me is a cause I truly care about, as it encourages people to reflect on their growth, recognize their goals, and take the first steps toward improving themselves. I also believe learning healthy coping strategies can make a huge difference during difficult times. Most importantly, this project reminds people that no matter what they are going through, they are never alone.',
  },
];

function normalizeKey(value: string) {
  return value.toLowerCase().replace(/[^a-z0-9]/g, '');
}

function findTeamImage(memberKey: string, variant: 'professional' | 'little') {
  const normalizedMemberKey = normalizeKey(memberKey);
  const normalizedVariant = normalizeKey(variant);

  return Object.entries(teamImageModules).find(([path]) => {
    const fileName = path.split('/').pop() ?? '';
    const baseName = fileName.replace(/\.[^.]+$/, '');
    const [rawName, rawVariant] = baseName.split('_');
    return normalizeKey(rawName ?? '') === normalizedMemberKey && normalizeKey(rawVariant ?? '') === normalizedVariant;
  })?.[1];
}

function placeholderImage(label: string, bg: string) {
  return `https://placehold.co/600x760/${bg}/355842?text=${encodeURIComponent(label)}`;
}

function TeamPhotoStack({ memberKey, name }: { memberKey: string; name: string }) {
  const professional = findTeamImage(memberKey, 'professional') ?? placeholderImage(`${name} Professional`, 'f6efe0');
  const little = findTeamImage(memberKey, 'little') ?? placeholderImage(`${name} Little Me`, 'd8efe0');

  return (
    <div className="relative mx-auto mb-8 w-full max-w-[240px]">
      <div className="overflow-hidden rounded-[2rem] border border-line/60 bg-[#F9F5ED] shadow-[0_16px_34px_rgba(93,142,103,0.12)]">
        <img src={professional} alt={`${name}, portrait`} loading="lazy" className="aspect-[4/5] w-full object-cover" />
      </div>
      <div className="absolute -bottom-4 -right-2 w-24 sm:w-28">
        <div className="overflow-hidden rounded-[1.4rem] border-4 border-[#F9F5ED] bg-[#F9F5ED] shadow-[0_10px_24px_rgba(0,0,0,0.12)]">
          <img src={little} alt={`${name} as a child`} loading="lazy" className="aspect-square w-full object-cover" />
        </div>
      </div>
    </div>
  );
}

function TeamMemberCard({ person }: { person: TeamMember }) {
  return (
    <motion.article
      className="dfm-card rounded-[2rem] p-6 sm:p-7 flex flex-col"
      variants={{ hidden: { opacity: 0, y: 16 }, visible: { opacity: 1, y: 0 } }}
      transition={{ duration: 0.4, ease: [0.23, 1, 0.32, 1] }}
    >
      <TeamPhotoStack memberKey={person.key} name={person.name} />
      <h4 className="dfm-h3 text-xl">{person.name}</h4>
      <p className="font-comfortaa font-bold text-xs uppercase tracking-widest text-ink-muted mt-1 mb-4">{person.role}</p>
      <p className="dfm-body text-sm">{person.bio}</p>
    </motion.article>
  );
}

function SectionHeading({ eyebrow, title, className = '' }: { eyebrow?: string; title: string; className?: string }) {
  return (
    <div className={`mb-8 ${className}`}>
      {eyebrow && <p className="dfm-eyebrow mb-2">{eyebrow}</p>}
      <h2 className="dfm-h2">{title}</h2>
    </div>
  );
}

const stagger = {
  variants: { visible: { transition: { staggerChildren: 0.08 } } },
  initial: 'hidden',
  whileInView: 'visible',
  viewport: { once: true, amount: 0.1 },
} as const;

export function AboutPage() {
  return (
    <PageWrapper>
      <div className="dfm-container max-w-5xl py-16 sm:py-20 flex flex-col gap-20 sm:gap-24">

        {/* Intro + founders' note */}
        <header className="grid lg:grid-cols-[minmax(0,1fr)_minmax(0,1.1fr)] gap-10 lg:gap-14 items-start">
          <div>
            <p className="dfm-eyebrow mb-3">about us</p>
            <h1 className="dfm-h1 mb-5">About Dear Future Me</h1>
            <p className="dfm-lead">
              We&apos;re on a mission to help young people develop healthy perspectives on achievement,
              stress, and self-worth through reflection and community support.
            </p>
          </div>
          <div className="relative bg-[#FDFAF3] border border-line/60 rounded-2xl shadow-card overflow-hidden">
            <div className="absolute left-10 top-0 bottom-0 w-px bg-[#FFD1BD]/70" aria-hidden="true" />
            <div className="bg-lined pl-14 pr-6 sm:pr-8 py-7">
              <h2 className="font-handwriting text-green-deep text-3xl mb-3">A note from the founders</h2>
              <p className="dfm-body mb-5">
                We started Dear Future Me so that students could pause, reflect, and reconnect with their inner voice
                in the midst of high-pressure academic environments. We wanted to create a space where self-expression,
                emotional growth, and intentional check-ins feel natural and empowering because sometimes, the most
                important person to talk to is your future self.
              </p>
              <p className="font-handwriting text-ink text-xl leading-snug">
                {site.features.teamMembers
                  ? 'Nikhilesh Suravarjjala, Tanvi Bharadwaj, and Suhani Gupta'
                  : 'Nikhilesh Suravarjjala and Tanvi Bharadwaj'}
              </p>
            </div>
          </div>
        </header>

        {/* The number */}
        <section aria-labelledby="number-heading" className="bg-[#46744F] rounded-3xl px-6 py-10 sm:p-12 text-center relative overflow-hidden">
          <div className="absolute inset-0 bg-grid opacity-[0.06] pointer-events-none" aria-hidden="true" />
          <h2 id="number-heading" className="relative font-handwriting text-[#F9F5ED] text-2xl mb-5">the number that matters most</h2>
          <div className="relative flex items-center justify-center gap-5 sm:gap-8 mb-5">
            <div>
              <span className="font-comfortaa font-bold text-[#F9F5ED] text-5xl sm:text-6xl tabular-nums">3.95</span>
              <p className="font-comfortaa text-[#F9F5ED] text-sm mt-1">before</p>
            </div>
            <span className="font-comfortaa font-bold text-[#FEE188] text-3xl" aria-label="dropped to">→</span>
            <div>
              <span className="font-comfortaa font-bold text-[#9FD89C] text-5xl sm:text-6xl tabular-nums">3.32</span>
              <p className="font-comfortaa text-[#F9F5ED] text-sm mt-1">after</p>
            </div>
          </div>
          <p className="relative font-comfortaa text-[#F9F5ED] text-base leading-relaxed max-w-md mx-auto">
            Mean response to &quot;overwhelmed by school and college,&quot; across the 703 students who
            completed both the before and after surveys.
          </p>
        </section>

        {/* Why */}
        <section aria-labelledby="why-heading" className="grid lg:grid-cols-[minmax(0,1fr)_minmax(0,1.6fr)] gap-6 lg:gap-14">
          <SectionHeading eyebrow="where this started" title="Why Dear Future Me exists" className="!mb-0" />
          <div className="bg-[#FEE188]/25 border-2 border-[#FEE188] rounded-2xl p-6 sm:p-8">
            <p className="dfm-body text-base text-ink mb-4">
              Dear Future Me was created out of deep personal tragedy and an urgent need for change. In our
              competitive Bay Area high school, we have seen our close friends struggle with severe mental
              health crises and have lost 5 of our classmates to suicide during our time in high school.
            </p>
            <p className="dfm-body text-base text-ink mb-5">
              We are dedicated to breaking the culture of silent suffering, changing the belief that academic
              achievement defines personal worth, and ensuring no student feels completely alone in the
              pressure they carry.
            </p>
            <p className="font-comfortaa text-ink text-sm leading-relaxed border-t border-[#FEE188] pt-4">
              <CrisisNote />
            </p>
          </div>
        </section>

        {/* Reach */}
        <section aria-labelledby="reach-heading">
          <h2 id="reach-heading" className="dfm-h2 mb-8">Our reach</h2>
          <div className="grid grid-cols-2 lg:grid-cols-4 gap-3 sm:gap-4">
            {keyStats.map((stat) => (
              <div key={stat.label} className={`border-2 rounded-2xl p-4 sm:p-5 ${stat.accent}`}>
                <p className="font-comfortaa font-bold text-ink text-3xl tabular-nums">{stat.value}</p>
                <p className="font-comfortaa font-bold text-ink text-sm mt-1">{stat.label}</p>
                <p className="font-comfortaa text-ink-muted text-xs leading-snug mt-1">{stat.sub}</p>
              </div>
            ))}
          </div>
        </section>

        {/* Workshop photos */}
        <section aria-labelledby="workshops-heading">
          <p className="dfm-eyebrow mb-2">in person</p>
          <h2 id="workshops-heading" className="dfm-h2 mb-8">From our workshops</h2>
          <ul className="grid grid-cols-2 lg:grid-cols-4 gap-3 sm:gap-4">
            {workshopPhotos.map((photo) => (
              <li key={photo.alt} className="overflow-hidden rounded-2xl border border-line/60 bg-[#F9F5ED]">
                <img src={photo.src} alt={photo.alt} loading="lazy" className="aspect-[4/3] w-full object-cover" />
              </li>
            ))}
          </ul>
          <p className="font-comfortaa text-ink-muted text-xs mt-3">Faces are blurred to protect student privacy.</p>
        </section>

        {/* Beliefs + platform, side by side */}
        <section className="grid lg:grid-cols-2 gap-12 lg:gap-14">
          <div>
            <h2 className="dfm-h2 mb-6">What we believe</h2>
            <ul className="flex flex-col gap-3">
              {beliefs.map((belief) => (
                <li key={belief.text} className="flex items-start gap-4 bg-paper border border-[#9FD89C]/50 rounded-2xl p-4">
                  <IconPlaceholder icon={belief.icon} accent="softgreen" size="sm" />
                  <p className="dfm-body text-sm pt-1.5">{belief.text}</p>
                </li>
              ))}
            </ul>
          </div>
          <div>
            <h2 className="dfm-h2 mb-6">What the platform does</h2>
            <ul className="flex flex-col divide-y divide-[#9FD89C]/40 border-y border-[#9FD89C]/40">
              {site.copy.platformFeatures.map((feature) => (
                <li key={feature} className="flex items-start gap-3 py-4">
                  <span className="w-5 h-5 rounded-full bg-[#9FD89C]/50 border-2 border-[#9FD89C] flex items-center justify-center flex-shrink-0 mt-0.5" aria-hidden="true">
                    <span className="w-1.5 h-1.5 rounded-full bg-[#46744F]" />
                  </span>
                  <span className="dfm-body text-sm">{feature}</span>
                </li>
              ))}
            </ul>
          </div>
        </section>

        {/* Team */}
        <section aria-labelledby="team-heading">
          <div className="flex items-end justify-between gap-4 mb-10">
            <div>
              <p className="dfm-eyebrow mb-2">the people behind it</p>
              <h2 id="team-heading" className="dfm-h2">Team</h2>
            </div>
            <div className="hidden sm:flex gap-2" aria-hidden="true">
              <DfmIconSlot variant="notebook" size="md" />
              <DfmIconSlot variant="pencil" size="md" />
            </div>
          </div>

          <h3 className="font-comfortaa font-bold text-xs uppercase tracking-widest text-ink-muted mb-5">Co-Founders</h3>
          <motion.div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6 mb-14" {...stagger}>
            {coFounders
              // India credits only the two co-founders who built that edition.
              .filter((p) => site.features.teamMembers || p.key === 'Nikhilesh' || p.key === 'Tanvi')
              .map((person) => <TeamMemberCard key={person.name} person={person} />)}
          </motion.div>

          {site.features.teamMembers && (
            <>
              <h3 className="font-comfortaa font-bold text-xs uppercase tracking-widest text-ink-muted mb-5">Team Members</h3>
              <motion.div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6" {...stagger}>
                {teamMembers.map((person) => <TeamMemberCard key={person.name} person={person} />)}
              </motion.div>
            </>
          )}
        </section>

        {/* Journey */}
        <section aria-labelledby="journey-heading">
          <h2 id="journey-heading" className="dfm-h2 mb-8">Our journey</h2>
          <ol className="relative flex flex-col gap-6">
            <span className="absolute left-[9px] top-2 bottom-2 w-0.5 bg-[#9FD89C]/50" aria-hidden="true" />
            {timelineItems.map((item) => (
              <li key={item.label} className="relative pl-10">
                <span className="absolute left-0 top-1 w-5 h-5 rounded-full bg-[#46744F] border-4 border-[#F9F5ED]" aria-hidden="true" />
                <div className="flex flex-wrap items-center gap-2 mb-1">
                  <h3 className="dfm-h3 text-base">{item.label}</h3>
                  <span className="text-xs font-comfortaa font-bold text-ink-muted bg-[#9FD89C]/25 px-2 py-0.5 rounded-full">{item.year}</span>
                </div>
                <p className="dfm-body text-sm max-w-2xl">{item.description}</p>
              </li>
            ))}
          </ol>
        </section>

        {/* Partners */}
        <section aria-labelledby="partners-heading" className="dfm-card border-[#9FD89C]/50 p-8 text-center">
          <h2 id="partners-heading" className="dfm-h3 text-xl mb-2">In collaboration with</h2>
          <p className="dfm-body text-sm max-w-xl mx-auto">
            The <a href={LMHA_URL} target="_blank" rel="noopener noreferrer" className="font-semibold text-green-deep underline underline-offset-4">{LMHA_NAME}</a>,
            the Dublin Mayor&rsquo;s Council, NAMI Tri-Valley, the Dublin High Wellness Center, and the
            Livermore public library.
          </p>
        </section>

      </div>
    </PageWrapper>
  );
}
