import type { SceneSetting } from '../../engine/reading/reading.ts';

// A scene actually takes place here. Chapter numbers and paragraph ordinals
// follow the stand-alone edition behind the source cards (opening-evidence.md).
// An atlas panel can exist for a reported destination well before a scene is set there.
export const sceneSettings: Record<string, readonly SceneSetting[]> = {
  'gardens-of-the-moon': [
    { place: 'malaz-city', section: 'prologue', scene: 1, paragraph: 7 },
    { place: 'itko-kan', section: 'chapter-1', scene: 2, paragraph: 110 },
    { place: 'unta', section: 'chapter-1', scene: 8, paragraph: 377 },
    { place: 'pale', section: 'chapter-2', scene: 1, paragraph: 6 },
    { place: 'genabaris', section: 'chapter-3', scene: 2, paragraph: 39 },
    { place: 'darujhistan', section: 'chapter-5', scene: 2, paragraph: 41 },
  ],
};
