import { CAMPAIGN_LEVELS } from './campaignData.js';

export const CAMPAIGN_ENDING_SLIDES = [
  {
    speaker: 'ARIA-9 (Ship AI)',
    title: 'THE OVERLORD FALLS',
    text: 'The Lexicon Overlord has been shattered! Corrupted interference is fading across every sector of the unknown galaxy.'
  },
  {
    speaker: 'Ambassador Vex',
    title: 'COMMUNICATION RESTORED',
    text: 'All six stations are shining in unison! Because of your English mastery, our worlds can speak to each other again.'
  },
  {
    speaker: 'Earth Orbital Control',
    title: 'WELCOME HOME, EXPLORER',
    text: 'The Final Cosmic Portal is stable! Your spaceship leaps across the stars back to Earth — mission accomplished!'
  }
];

export class StoryManager {
  getCampaignTitle() {
    return 'JOURNEY TO THE UNKNOWN';
  }

  getCampaignPremise() {
    return 'An energy explosion collapsed the galaxy’s communication network. Travel through 6 unique locations, master 6 distinct English mini-games, uncover the truth, and defeat the final enemy.';
  }

  getLevelPostStory(levelId) {
    const lv = CAMPAIGN_LEVELS.find((l) => l.id === levelId);
    return lv ? lv.postStory : 'Sector restored!';
  }

  getEndingSlides() {
    return CAMPAIGN_ENDING_SLIDES;
  }
}
