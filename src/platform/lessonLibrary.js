import * as library from './data.js';

// The UI also runs against main's existing sample deck, without the optional content import.
export function wordsForTrack(track) {
  const selectWords = Reflect.get(library, 'wordsForTrack');
  return selectWords ? selectWords(track) : library.words.filter(word => word.track === track || word.tracks?.includes(track));
}
export async function loadLearningLibrary() {
  const load = Reflect.get(library, 'loadLearningLibrary');
  if (load) await load();
}
