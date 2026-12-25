// The reader can see this catalog at any checkpoint.
export const book = {
  id: 'malazan',
  title: 'Gardens of the Moon',
  series: 'Malazan Book of the Fallen',
  author: 'Steven Erikson',
  checkpoints: [
    { id: 'start', before: 'Before the Prologue', completed: 'Nothing yet' },
    { id: 'prologue', before: 'Before Chapter 1', completed: 'Prologue' },
    { id: 'chapter-1', before: 'Before Chapter 2', completed: 'Chapter 1' },
    { id: 'chapter-2', before: 'Before Chapter 3', completed: 'Chapter 2' },
    { id: 'chapter-3', before: 'Before Chapter 4', completed: 'Chapter 3' },
    { id: 'chapter-4', before: 'Before Chapter 5', completed: 'Chapter 4' },
    { id: 'chapter-5', before: 'Before Chapter 6', completed: 'Chapter 5' },
  ],
} as const;
