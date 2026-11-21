/**
 * ─────────────────────────────────────────────────────────────────────────────
 *  ALL PAGE COPY after the 3D journey: families, save-the-date, countdown,
 *  calendar, location, our story captions and the functions.
 *  Placeholder text is marked TODO — replace it whenever you're ready.
 * ─────────────────────────────────────────────────────────────────────────────
 */

export const families = {
  kicker: '॥ शुभ विवाह ॥',
  groom: {
    label: 'वर',
    name: 'Jainam Mehta',
    role: 'The Groom',
    relation: 'Son of',
    parents: ['Smt. Bhavana Mehta', 'Sh. Divyesh Mehta'],
  },
  bride: {
    label: 'वधू',
    name: 'Toshita Sharma',
    role: 'The Bride',
    relation: 'Daughter of',
    parents: ['Smt. Manisha Sharma', 'Sh. Kamal Sharma'],
  },
  together: 'are getting married',
  blessing: 'सर्वे भवन्तु सुखिनः — May all be happy',
} as const

/** The wedding moment everything counts down to: 18 May 2027, 12:00 AM in Austin (US Central, CDT). */
export const weddingDate = {
  /** ISO with offset: Austin is UTC−5 in May (daylight time). */
  iso: '2027-05-18T00:00:00-05:00',
  display: '18 May 2027',
  weekday: 'Tuesday',
  dateParts: { day: '18', month: 'May', year: '2027' },
} as const

export const saveTheDate = {
  heading: 'Save the Date',
  hint: 'Scratch to reveal',
  revealed: 'We can’t wait to celebrate with you',
  /** under the revealed card, pointing down to the RSVP */
  rsvpCue: 'Kindly RSVP',
} as const

export const calendar = {
  title: 'Toshita & Jainam’s Wedding',
  details: 'Save the date! Venue and invitation to follow.',
  location: 'Austin, TX',
  /** all-day event on the wedding day (end date is exclusive) */
  start: '20270518',
  end: '20270519',
} as const

/** RSVP section (after the Save the Date card). Names are added in front where shown. */
export const rsvpCopy = {
  kicker: 'Kindly RSVP',
  question: 'will you join us?', // "Priya & Rahul, will you join us?"
  questionGeneric: 'Will you join us?',
  yourName: 'Your name',
  namePlaceholder: 'e.g. Priya & Rahul',
  needName: 'Please add your name so we know who’s coming.',
  accept: 'Joyfully accept',
  decline: 'Regretfully decline',
  howMany: 'How many of you?',
  dietary: 'Any dietary needs?',
  dietaryPlaceholder: 'Vegetarian, Jain, allergies…',
  message: 'A note for Toshita & Jainam (optional)',
  messagePlaceholder: 'Your wishes, a memory, anything…',
  send: 'Send my RSVP',
  sending: 'Sending…',
  retry: 'Try again',
  keep: 'Keep my answer',
  change: 'Change my RSVP',
  thanksYes: 'We can’t wait to celebrate with you 💛',
  thanksNo: 'You’ll be missed — thank you for letting us know 🪔',
  yourAnswerYes: 'You’re coming 💛',
  yourAnswerNo: 'You can’t make it — you’ll be missed 🪔',
  loading: 'Opening your invitation…',
  closedTitle: 'Thank you',
  closed: 'RSVPs are closed now. If anything has changed, please message Toshita or Jainam directly.',
  errNetwork: 'Couldn’t send — please check your connection and try again. Nothing you typed is lost.',
  errClosed: 'RSVPs have just closed. Please message Toshita or Jainam directly.',
  errNotFound: 'We couldn’t find your invitation. Please use the personal link we sent you.',
  errInvalid: 'Something in the form doesn’t look right — please check it and try again.',
} as const

export const countdown = {
  heading: 'Counting down to forever',
  units: ['Days', 'Hours', 'Minutes', 'Seconds'] as const,
  done: 'Today is the day!',
} as const

export const location = {
  heading: 'Where',
  city: 'Austin, Texas',
  venue: 'Venue — TBD',
  note: 'Full details will follow with your invitation.',
} as const

/** TODO: replace with your real story — these are placeholders. */
export const story = {
  title: 'Our Story',
  kicker: 'दो दिल, एक राह',
  captions: [
    { at: 0.04, title: 'Two homes', text: 'Two families, two cities, two hearts — each on its own path. (TODO: your story)' },
    { at: 0.3, title: 'Paths cross', text: 'And then, one day, those paths found each other. (TODO)' },
    { at: 0.45, title: 'As the sun set', text: 'Conversations turned into evenings, evenings into forever. (TODO)' },
    { at: 0.6, title: 'Under the moon', text: 'A promise made under a sky full of stars. (TODO)' },
    { at: 0.73, title: 'Saat phere', text: 'Now, with the sacred fire as witness, we begin our journey together.' },
  ],
} as const

export type FunctionInfo = {
  id: 'haldi' | 'mehendi' | 'wedding'
  name: string
  deva: string
  tagline: string
  when: string
  where: string
  dress: string
  accent: string
  bg: string
  ink: string
}

export const functions: FunctionInfo[] = [
  {
    id: 'haldi',
    name: 'Haldi',
    deva: 'हल्दी',
    tagline: 'A morning of turmeric, laughter and marigolds.',
    when: 'Date & time TBD',
    where: 'Austin, TX — venue TBD',
    dress: 'Shades of yellow',
    accent: '#e8a317',
    bg: '#fff4cc',
    ink: '#6b4300',
  },
  {
    id: 'mehendi',
    name: 'Mehendi',
    deva: 'मेहंदी',
    tagline: 'Henna, music and colour under the morning sun.',
    when: 'Date & time TBD',
    where: 'Austin, TX — venue TBD',
    dress: 'Greens and florals',
    accent: '#3f8f3a',
    bg: '#e8f5e0',
    ink: '#1f4a1c',
  },
  {
    id: 'wedding',
    name: 'Shubh Vivah',
    deva: 'विवाह',
    tagline: 'The baraat, the pheras and a night lit with fireworks.',
    when: '18 May 2027 — time TBD',
    where: 'Austin, TX — venue TBD',
    dress: 'Traditional Indian',
    accent: '#c1121f',
    bg: '#fbe3dc',
    ink: '#5a0a12',
  },
]

export const celebrations = {
  title: 'Celebrations',
  kicker: 'उत्सव',
  text: 'Join us for three days of rituals, colour and joy.',
} as const

export const footer = {
  soon: 'Formal invitation & details to follow',
} as const
