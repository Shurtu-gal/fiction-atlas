// A site selects a street layout. The water mask and sampled slope still decide
// where a building fits. The plates do not establish individual house plans.
// See research/city-sites.md for the sources and the bank constraints.
export const citySites: Record<string, 'inland' | 'river' | 'coast' | 'island' | 'lake' | 'ridge'> = {
  'bluerose-city': 'coast',
  trate: 'river',
  // Quon Tali and neighbouring islands
  'malaz-city': 'island',
  unta: 'coast',
  'quon-tali-city': 'coast',
  'li-heng': 'river',
  cawn: 'river',
  kartool: 'island',
  gris: 'coast',

  // Falar
  falair: 'coast',
  belade: 'coast',
  cabil: 'island',
  walk: 'island',
  belid: 'island',
  strike: 'island',
  delans: 'island',

  // Genabackis
  genabaris: 'coast',
  pale: 'inland',
  darujhistan: 'lake',
  mott: 'inland',
  apple: 'coast',
  nathilog: 'coast',
  'one-eye-cat': 'ridge',
  oach: 'coast',
  mengal: 'coast',
  gredfallan: 'lake',
  dhavran: 'lake',
  bastion: 'ridge',
  saltoan: 'inland', // The canal reaches the city. The Catlin runs south of it.
  capustan: 'river',
  coral: 'coast',
  callows: 'coast',
  elingarth: 'coast',

  // Seven Cities and Otataral
  aren: 'coast',
  yghatan: 'inland',
  'yath-alban': 'ridge',
  ugarat: 'river',
  ehrlitan: 'coast',
  karashimesh: 'lake',
  hissar: 'coast',
  ubaryd: 'river',
  mersin: 'river',
  karakarang: 'island',
  'dosin-pali': 'island',
  nahal: 'lake',
  geleen: 'lake',

  // Lether and Kolanse
  letheras: 'river',
  dresh: 'river',
  gedry: 'river',
  rennis: 'coast',
  gress: 'coast',
  malyntaeas: 'lake',
  tanys: 'lake',
  malybridge: 'river',
  'ninsano-moat': 'river',
  culvern: 'river',
  drene: 'coast',
  'kolanse-city': 'coast',

  // Jacuruku, Fist and Assail
  'anditi-pura': 'inland',
  'isana-pura': 'ridge',
  paliss: 'inland',
  banith: 'coast',
  lorest: 'ridge',
  thol: 'coast',
  lallit: 'coast',
  aamil: 'coast',
  'lake-fort': 'lake',
  kurzan: 'river',
  mantle: 'coast',
};
