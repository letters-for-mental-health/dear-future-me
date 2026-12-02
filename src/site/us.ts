import type { SiteConfig } from './types';

// US edition (default build). To change the US site only, edit this file.
export const us: SiteConfig = {
  id: 'us',
  name: 'Dear Future Me',
  url: 'https://dearfutureme.ilmha.org',
  live: true,
  locale: 'en-US',
  meta: {
    title: 'Dear Future Me',
    description:
      'A free place for high school students to write to their future selves and remember they are more than their grades.',
  },
  nav: [
    { label: 'Home', path: '/' },
    { label: 'Check In', path: '/check-in' },
    { label: 'Explore', path: '/explore' },
    { label: 'Check Out', path: '/check-out' },
    { label: 'Stories', path: '/stories' },
    { label: 'About', path: '/about' },
  ],
  features: {
    societyLettersBanner: true,
    voiceAppBanner: true,
    allianceBanner: true,
    teamMembers: true,
    checkIn: true,
    checkOut: true,
    explore: true,
    stories: true,
    beforeItBreaks: true,
    feedback: true,
    notebook: true,
    // US keeps the society feed on Explore and future letters in the notebook.
    lettersPage: false,
    societyPage: false,
  },
  home: { layout: 'full' },
  crisis: {
    intro: 'If you are struggling, you are not alone and you do not have to handle it by yourself.',
    lines: [
      {
        name: '988 Suicide & Crisis Lifeline',
        display: '988',
        tel: '988',
        sentence: 'In the US you can call or text {number} at any hour to reach the Suicide & Crisis Lifeline.',
        url: 'https://988lifeline.org',
      },
    ],
  },
  surveys: {
    pre: 'https://neurohealthalliance.questionpro.com/t/AbYLCZ6Dsf',
    post: 'https://neurohealthalliance.questionpro.com/t/AbYLCZ6DtH',
  },
  gameChoices: [
    { label: '6 AP Classes', stress: 90, energy: 30, social: 40 },
    { label: '3 AP Classes', stress: 55, energy: 65, social: 65 },
    { label: 'No AP Classes', stress: 25, energy: 85, social: 80 },
  ],
  copy: {
    landingBeyond: 'This is a space to pause, breathe, and remember who you are beyond your GPA, your college applications, and the pressure you carry every day.',
    platformFeatures: [
      'Emotional check-ins before and after each session',
      'Reflection activities: writing, vision boarding, letters',
      'Anonymous community stories from real students',
      'Before It Breaks, an interactive simulator about academic pressure',
      'Post-reflection moments that help students notice what shifted',
    ],
  },
  words: {
    program: 'program',
  },
};
