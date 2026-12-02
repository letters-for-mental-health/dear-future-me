import type { SiteConfig } from './types';

// India edition (VITE_SITE=india). To change the India site only, edit this file.
//
// Helplines checked 2026-10-03:
// - Tele-MANAS 14416 / 1-800-891-4416: national 24x7 tele mental health helpline,
//   MoHFW. Promoted by NTA to NEET candidates in April 2026.
// - KIRAN (1800-599-0019) was merged into Tele-MANAS in late 2024, so it is not listed.
// - 112: India's single emergency number (ERSS).
// Re-check these before every exam season.
export const india: SiteConfig = {
  id: 'india',
  name: 'Dear Future Me India',
  url: 'https://india.dearfutureme.ilmha.org',
  // Subdomain live since 2026-10-05.
  live: true,
  locale: 'en-IN',
  meta: {
    title: 'Dear Future Me India',
    description:
      'A free place for students in India to write to their future selves, or to society, when exam pressure gets heavy.',
  },
  nav: [
    { label: 'Home', path: '/' },
    { label: 'Letters to Self', path: '/letters' },
    { label: 'Letters to Society', path: '/society' },
    { label: 'About', path: '/about' },
  ],
  // India has two features: Letters to Self and Letters to Society. Everything else is off.
  features: {
    societyLettersBanner: false,
    voiceAppBanner: false,
    allianceBanner: false,
    teamMembers: false,
    checkIn: false,
    checkOut: false,
    explore: false,
    stories: false,
    beforeItBreaks: false,
    feedback: false,
    notebook: false,
    lettersPage: true,
    societyPage: true,
  },
  home: {
    layout: 'letters',
    greeting: 'Dear Future Me,',
    title: 'Put it in a letter.',
    lead: 'When marks, ranks and mock tests start to feel like everything, write it down. Write to the person you are becoming, or to everyone who needs to hear it.',
    self: {
      title: 'Letters to Self',
      body: 'Write to who you will be after the exams. Only you can read these letters.',
      cta: 'Write to yourself',
    },
    society: {
      title: 'Letters to Society',
      body: 'Tell parents, teachers and everyone else what students carry. Your name never appears, and a moderator reads every letter first.',
      cta: 'Read the letters',
    },
  },
  crisis: {
    intro: 'If you are struggling, you are not alone and you do not have to handle it by yourself.',
    lines: [
      {
        name: 'Tele-MANAS',
        display: '14416',
        tel: '14416',
        sentence: 'In India you can call Tele-MANAS on {number}, free and at any hour, in many Indian languages.',
        url: 'https://telemanas.mohfw.gov.in',
      },
      {
        name: 'Tele-MANAS (toll-free)',
        display: '1-800-891-4416',
        tel: '18008914416',
        sentence: 'If that number does not connect, the toll-free line is {number}.',
        url: 'https://telemanas.mohfw.gov.in',
      },
    ],
    emergency: 'If you or someone else is in danger right now, call 112.',
  },
  // Unused while checkIn/checkOut are off. TODO(Nik): these are the US research surveys.
  // Swap in India survey links before turning check-in on, or India answers mix into the US data.
  surveys: {
    pre: 'https://neurohealthalliance.questionpro.com/t/AbYLCZ6Dsf',
    post: 'https://neurohealthalliance.questionpro.com/t/AbYLCZ6DtH',
  },
  gameChoices: [
    { label: 'School + coaching + mock tests', stress: 90, energy: 30, social: 40 },
    { label: 'School + weekend coaching', stress: 55, energy: 65, social: 65 },
    { label: 'Just school', stress: 25, energy: 85, social: 80 },
  ],
  copy: {
    landingBeyond: 'This is a space to pause, breathe, and remember who you are beyond your marks, your rank, and the pressure you carry every day.',
    platformFeatures: [
      'Private letters to your future self that only you can read',
      'Anonymous letters to society, read by a moderator before they are posted',
    ],
  },
  words: {
    program: 'programme',
  },
};
