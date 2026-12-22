// Shared content for both editions. Anything that differs between US and India
// lives in src/site/{us,india}.ts and is re-exported here so pages keep one import.
import { site } from '../site';

// ─── Navigation ──────────────────────────────────────────────────────────────
export const BEFORE_IT_BREAKS_URL = 'https://before-it-breaks.vercel.app/';
export const PRE_SURVEY_URL = site.surveys.pre;
export const POST_SURVEY_URL = site.surveys.post;

export const navLinks = site.nav;

export const footerLinks = [
  ...navLinks,
  ...(site.features.feedback ? [{ label: 'Feedback', path: '/feedback' }] : []),
  { label: 'Support', path: '/support' },
  { label: 'Privacy', path: '/privacy' },
];

// ─── Impact Stats ─────────────────────────────────────────────────────────────
export const impactStats = [
  { value: '26', label: 'Schools reached', accent: 'softgreen' },
  { value: '720', label: 'Workshop attendees', accent: 'softblue' },
  { value: '↓ 3.95→3.32', label: 'Avg. anxiety score after participation', accent: 'yellow' },
];

// ─── How It Works ─────────────────────────────────────────────────────────────
export const howItWorksSteps = [
  {
    number: '01',
    title: 'Check in with yourself',
    description: 'A short, honest moment before anything else. No right answers.',
    icon: 'heart',
    accent: 'peach',
  },
  {
    number: '02',
    title: 'Choose what you need',
    description: 'Write, reflect, build, or play. You decide what feels right today.',
    icon: 'compass',
    accent: 'yellow',
  },
  {
    number: '03',
    title: 'Reflect, write, or play',
    description: 'Explore your inner world through letters, vision boards, or Before It Breaks.',
    icon: 'feather',
    accent: 'softgreen',
  },
  {
    number: '04',
    title: 'Leave with perspective',
    description: 'Take a small insight with you. The kind that actually helps.',
    icon: 'star',
    accent: 'softblue',
  },
];

// ─── Activities ───────────────────────────────────────────────────────────────
export const activities = [
  {
    id: 'non-resume',
    title: 'Non-Resume Accomplishments',
    prompt: 'What are you proud of that would never fit on an application?',
    button: 'Start Writing',
    icon: 'award',
    accent: 'peach',
    moods: ['overwhelmed', 'behind', 'burned-out'],
  },
  {
    id: 'vision-board',
    title: 'Vision Board',
    prompt: 'What kind of life are you trying to grow toward?',
    button: 'Build Vision',
    icon: 'image',
    accent: 'softblue',
    moods: ['hopeful', 'unsure'],
  },
  {
    id: 'letter',
    title: 'Letter to Future Self',
    prompt: 'Write to the version of you who made it through.',
    button: 'Write Letter',
    icon: 'mail',
    accent: 'yellow',
    moods: ['overwhelmed', 'burned-out', 'comparing'],
  },
  {
    id: 'before-it-breaks',
    title: 'Before It Breaks',
    prompt: 'Walk through a simulated semester and see how choices affect your well-being.',
    button: 'Play Game',
    icon: 'gamepad',
    accent: 'softgreen',
    moods: ['behind', 'burned-out', 'comparing'],
  },
  {
    id: 'gratitude',
    title: 'Gratitude Note',
    prompt: 'Name one small thing that kept you going.',
    button: 'Add Note',
    icon: 'star',
    accent: 'yellow',
    moods: ['hopeful', 'unsure', 'overwhelmed'],
  },
  {
    id: 'reset',
    title: 'Reset Card',
    prompt: 'Take a 60-second pause before moving forward.',
    button: 'Start Reset',
    icon: 'refresh',
    accent: 'softblue',
    moods: ['burned-out', 'overwhelmed', 'behind'],
  },
];

export const moodFilters = [
  { id: 'overwhelmed', label: 'Overwhelmed' },
  { id: 'behind', label: 'Behind' },
  { id: 'burned-out', label: 'Burned out' },
  { id: 'hopeful', label: 'Hopeful' },
  { id: 'unsure', label: 'Unsure' },
  { id: 'comparing', label: 'Comparing myself' },
];

// ─── Community Stories ────────────────────────────────────────────────────────
export const storyTags = [
  'Academic pressure',
  'College anxiety',
  'Comparison',
  'Burnout',
  'Family pressure',
  'Small wins',
  'Hope',
];

export const stories = [
  {
    id: 1,
    text: 'I thought everyone else had it figured out. They didn\'t. None of us do, and somehow that made me feel less alone.',
    tags: ['Comparison', 'Hope'],
    color: 'yellow',
    rotation: '-1deg',
  },
  {
    id: 2,
    text: 'My small win was sleeping before midnight for once. It felt rebellious and also like the most caring thing I\'d done for myself in months.',
    tags: ['Small wins', 'Burnout'],
    color: 'peach',
    rotation: '1.5deg',
  },
  {
    id: 3,
    text: 'I\'m trying to stop treating rest like a reward I have to earn. Rest is not a trophy. It\'s just something I need.',
    tags: ['Burnout', 'Academic pressure'],
    color: 'softgreen',
    rotation: '-0.5deg',
  },
  {
    id: 4,
    text: 'I want future me to know I was trying. Even when it didn\'t look like it from the outside.',
    tags: ['Hope', 'Academic pressure'],
    color: 'softblue',
    rotation: '1deg',
  },
  {
    id: 5,
    text: 'My parents want me to be a doctor. I want to make music. I haven\'t told them yet, but I told this page.',
    tags: ['Family pressure', 'College anxiety'],
    color: 'yellow',
    rotation: '-1.5deg',
  },
  {
    id: 6,
    text: 'I got rejected from my top school and somehow it was... kind of okay? I thought it would break me. It didn\'t.',
    tags: ['College anxiety', 'Hope'],
    color: 'peach',
    rotation: '0.5deg',
  },
];

// ─── About Timeline ────────────────────────────────────────────────────────────
export const timelineItems = [
  { year: '2025', label: 'Recognized Internationally', description: 'Scored above the 70% threshold at the HOSA International Leadership Conference, earning a certificate and a stage recognition pin.' },
  { year: '2025-26', label: 'Outreach', description: 'Led workshops at 26 Bay Area schools, reaching roughly 720 students in person. Sessions included peer-led class presentations, craft and reflection activities, and community speaker events.' },
  { year: '2025-26', label: 'Research', description: 'Surveyed 1,109 students before and after taking part, at the same 26 schools across Dublin, Pleasanton, and San Ramon Valley.' },
  { year: '2025-26', label: 'Measurable Impact', description: 'Academic anxiety on the primary question fell 15.9% (about 16%), from 3.95 to 3.32 across the 703 students who completed both surveys (p < 0.00001).' },
  { year: '2026', label: 'Second in California', description: 'Placed second in the Emotional Well-Being Challenge at the HOSA State Leadership Conference (5,000+ attendees).' },
  { year: '2026', label: 'Expansion', description: 'Building Dear Future Me India for students under NEET and JEE pressure, and growing the student community.' },
  { year: '2027', label: 'Invited to HOSA India', description: 'Invited to present at HOSA India\'s National Leadership Conference (January 14–15, 2027).' },
];

// ─── Game Choices ─────────────────────────────────────────────────────────────
// Labels differ by edition (AP classes are US-only), so they live in src/site.
export const gameChoices = site.gameChoices;
