const fs = require('node:fs');
const p = 'src/db/seed.js';
const lines = fs.readFileSync(p, 'utf8').split(/\n/);
const img = `  // Gallery, room and event placeholders. The food menu comes from the catalog file.
  const [
    heroImg,
    snapperImg,
    cocktailImg,
    room1Img,
    room2Img,
    event1Img,
    event2Img,
    carWashImg
  ] = await Promise.all([
    generateSeedPlaceholder('hero-rooftop-sunset', { width: 1600, height: 1000, topColor: '#071A2F', midColor: '#133B5C', accentColor: '#D4A843', motif: 'sun' }),
    generateSeedPlaceholder('menu-red-snapper', { width: 1000, height: 750, topColor: '#0B2545', midColor: '#174A73', accentColor: '#D4A843', motif: 'dish' }),
    generateSeedPlaceholder('menu-diani-cocktail', { width: 1000, height: 750, topColor: '#0A2342', midColor: '#1D4E78', accentColor: '#E5BA58', motif: 'sun' }),
    generateSeedPlaceholder('room-ocean-breeze', { width: 1200, height: 800, topColor: '#071A2F', midColor: '#144064', accentColor: '#D4A843', motif: 'horizon' }),
    generateSeedPlaceholder('room-garden-suite', { width: 1200, height: 800, topColor: '#0B2545', midColor: '#184D76', accentColor: '#DFB552', motif: 'horizon' }),
    generateSeedPlaceholder('event-trivia-night', { width: 1200, height: 900, topColor: '#071A2F', midColor: '#113454', accentColor: '#E5BA58', motif: 'sun' }),
    generateSeedPlaceholder('event-rooftop-acoustic', { width: 1200, height: 900, topColor: '#0A223D', midColor: '#19466E', accentColor: '#D4A843', motif: 'sun' }),
    generateSeedPlaceholder('gallery-car-wash', { width: 1200, height: 800, topColor: '#082038', midColor: '#154770', accentColor: '#D4A843', motif: 'horizon' })
  ]);`;
const menu = `  // Published menu from src/diani_sparkles_menu_catalog_meta_upload.csv
  importCatalogFile();
`;
const next = [
  ...lines.slice(0, 21),
  ...img.split('\n'),
  ...lines.slice(49, 90),
  ...menu.split('\n'),
  ...lines.slice(233)
];
fs.writeFileSync(p, next.join('\n'));
console.log('lines', next.length);
