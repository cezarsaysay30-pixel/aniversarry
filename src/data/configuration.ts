export interface AnniversaryConfig {
  girlfriendName: string;
  anniversaryDate: string;
  anniversaryLabel?: string;
  websiteTitle: string;
  theme: string;
  musicStartsAfterOpening: boolean;
  colors: {
    background: string;
    secondaryBackground: string;
    blush: string;
    rose: string;
    burgundy: string;
    deepWine: string;
    cream: string;
    text: string;
  };
  song: {
    title: string;
    artist: string;
    youtubeVideoId: string;
    youtubeUrl: string;
  };
  opening: {
    eyebrow?: string;
    recipient?: string;
    handwrittenAccent?: string;
    envelopeNote?: string;
    buttonLabel: string;
    bottomCaption?: string;
    letterGreeting: string;
    letterPreview: string;
    letterClosing: string;
    enterButtonLabel: string;
  };
  hero: {
    label: string;
    title: string;
    subtitle: string;
  };
  counter: {
    sectionTitle: string;
    footerMessage: string;
  };
  finalSurprise: {
    heading: string;
    message: string;
    anniversaryLine: string;
    closingLine: string;
    signature: string;
  };
}

export const anniversaryConfig: AnniversaryConfig = {
  girlfriendName: 'Nazzy',
  anniversaryDate: '2025-12-26T00:00:00',
  anniversaryLabel: 'DECEMBER 26, 2025 — DECEMBER 26, 2026',
  websiteTitle: 'One Year With Nazzy',
  theme: 'cinematic-romantic',
  musicStartsAfterOpening: true,
  colors: {
    background: '#FFF8F5',
    secondaryBackground: '#F9EAE8',
    blush: '#F4DDE2',
    rose: '#E8B9C4',
    burgundy: '#713B4B',
    deepWine: '#492A35',
    cream: '#FFF1E9',
    text: '#49343A',
  },
  song: {
    title: 'Maybe The Night',
    artist: 'Ben&Ben',
    youtubeVideoId: 'OxV4MKL0MEc',
    youtubeUrl: 'https://www.youtube.com/watch?v=OxV4MKL0MEc',
  },
  opening: {
    eyebrow: 'A little something for you...',
    recipient: 'To my favorite person, Nazzy.',
    handwrittenAccent: 'Happy First Anniversary ♡',
    envelopeNote: 'My love, Nazzy.',
    buttonLabel: 'Open your letter',
    bottomCaption: 'A little letter, filled with everything my heart wants to say.',
    letterGreeting: 'My dearest Nazzy,',
    letterPreview:
      'Before you step into this little world I made for us, take a slow breath and know this: loving you has been the softest, brightest, most meaningful chapter of my entire life. Every single day with you has felt like coming home.',
    letterClosing: 'Always and endlessly yours ♡',
    enterButtonLabel: 'Begin our story',
  },
  hero: {
    label: 'DECEMBER 26, 2025 — DECEMBER 26, 2026',
    title: 'One Year With You.',
    subtitle: '365 days of memories, laughter, love, and everything in between.',
  },
  counter: {
    sectionTitle: 'Every second with you is precious.',
    footerMessage: 'And counting every beautiful moment with you.',
  },
  finalSurprise: {
    heading: 'And if I had to choose again...',
    message:
      "I'd still choose you. In every lifetime, in every version of this world, I'd find my way back to you.",
    anniversaryLine: 'Happy First Anniversary, Baby.',
    closingLine: "Here's to us, and to all the beautiful memories still waiting to be made.",
    signature: 'With all my love, always. ♡',
  },
};
