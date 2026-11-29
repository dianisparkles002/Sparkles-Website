const { db, setSettingsBulk } = require('./index');
const config = require('../config');
const { generateSeedPlaceholder } = require('../services/images');
const { importCatalogFile } = require('../services/menuCatalog');

function formatDateOffset(daysOffset) {
  const d = new Date(Date.now() + daysOffset * 86400000);
  const year = d.getFullYear();
  const month = String(d.getMonth() + 1).padStart(2, '0');
  const day = String(d.getDate()).padStart(2, '0');
  return `${year}-${month}-${day}`;
}

async function seedIfEmpty({ force = false } = {}) {
  const existingCategories = db.prepare('SELECT COUNT(*) AS count FROM menu_categories').get().count;
  const existingSettings = db.prepare('SELECT COUNT(*) AS count FROM site_settings').get().count;

  if (!force && existingCategories > 0 && existingSettings > 0) {
    setSettingsBulk({
      phone: '+254 110 707 964',
      whatsapp: '254110707964',
      facebook_url: 'https://www.facebook.com/profile.php?id=61596941510696',
      instagram_url: 'https://www.instagram.com/diani_sparkles_bar_restaurant/',
      tiktok_url: 'https://www.tiktok.com/@diani_sparkles'
    });
    return false;
  }

  // Generate clean coastal gradient WebP placeholders
  const [
    heroImg,
    snapperImg,
    prawnsImg,
    samosaImg,
    nyamaImg,
    cocktailImg,
    juiceImg,
    room1Img,
    room2Img,
    event1Img,
    event2Img,
    carWashImg
  ] = await Promise.all([
    generateSeedPlaceholder('hero-rooftop-sunset', { width: 1600, height: 1000, topColor: '#071A2F', midColor: '#133B5C', accentColor: '#D4A843', motif: 'sun' }),
    generateSeedPlaceholder('menu-red-snapper', { width: 1000, height: 750, topColor: '#0B2545', midColor: '#174A73', accentColor: '#D4A843', motif: 'dish' }),
    generateSeedPlaceholder('menu-garlic-prawns', { width: 1000, height: 750, topColor: '#0E2E4F', midColor: '#1C5482', accentColor: '#E0B85A', motif: 'dish' }),
    generateSeedPlaceholder('menu-swahili-samosas', { width: 1000, height: 750, topColor: '#09203A', midColor: '#164266', accentColor: '#D4A843', motif: 'dish' }),
    generateSeedPlaceholder('menu-nyama-platter', { width: 1000, height: 750, topColor: '#071A2F', midColor: '#1B3F60', accentColor: '#C5962E', motif: 'dish' }),
    generateSeedPlaceholder('menu-diani-cocktail', { width: 1000, height: 750, topColor: '#0A2342', midColor: '#1D4E78', accentColor: '#E5BA58', motif: 'sun' }),
    generateSeedPlaceholder('menu-passion-juice', { width: 1000, height: 750, topColor: '#0C2D4E', midColor: '#1E5B88', accentColor: '#D4A843', motif: 'sun' }),
    generateSeedPlaceholder('room-ocean-breeze', { width: 1200, height: 800, topColor: '#071A2F', midColor: '#144064', accentColor: '#D4A843', motif: 'horizon' }),
    generateSeedPlaceholder('room-garden-suite', { width: 1200, height: 800, topColor: '#0B2545', midColor: '#184D76', accentColor: '#DFB552', motif: 'horizon' }),
    generateSeedPlaceholder('event-trivia-night', { width: 1200, height: 900, topColor: '#071A2F', midColor: '#113454', accentColor: '#E5BA58', motif: 'sun' }),
    generateSeedPlaceholder('event-rooftop-acoustic', { width: 1200, height: 900, topColor: '#0A223D', midColor: '#19466E', accentColor: '#D4A843', motif: 'sun' }),
    generateSeedPlaceholder('gallery-car-wash', { width: 1200, height: 800, topColor: '#082038', midColor: '#154770', accentColor: '#D4A843', motif: 'horizon' })
  ]);

  setSettingsBulk({
    site_name: 'Diani Sparkles',
    phone: '+254 110 707 964',
    whatsapp: '254110707964',
    email: 'hello@dianisparkles.example',
    address_en: '[Sample] Diani Beach Road, Diani Beach, Kwale County, Kenya',
    address_sw: '[Mfano] Barabara ya Diani Beach, Diani Beach, Kaunti ya Kwale, Kenya',
    maps_url: 'https://maps.google.com/?q=Diani+Beach,+Kwale+County,+Kenya',
    hours_en: 'Open daily: 07:00 – 23:30 (Sample hours)',
    hours_sw: 'Wazi kila siku: 07:00 – 23:30 (Saa za mfano)',
    hero_heading_en: 'Coastal flavours, rooftop sunrises and relaxed Diani stays',
    hero_heading_sw: 'Ladha za pwani, mawio ya jua ghorofani na mapumziko Diani',
    tagline_en: '[Sample] Fresh ocean seafood, sunset rooftop drinks, comfortable rooms and an on-site car wash on Diani Beach.',
    tagline_sw: '[Mfano] Vyakula vibichi vya baharini, vinywaji vya machweo ghorofani, vyumba tulivu na huduma ya kuosha magari Diani Beach.',
    rooftop_intro_en: '[Sample] Climb upstairs for panoramic Diani Beach sunrises, golden-hour cocktails, chilled beers and live coastal breezes.',
    rooftop_intro_sw: '[Mfano] Panda ghorofani kwa mandhari ya mawio ya jua Diani Beach, kokteli za jioni, bia baridi na upepo wa bahari.',
    facebook_url: 'https://www.facebook.com/profile.php?id=61596941510696',
    instagram_url: 'https://www.instagram.com/diani_sparkles_bar_restaurant/',
    tiktok_url: 'https://www.tiktok.com/@diani_sparkles',
    notification_email: '',
    analytics_id: '',
    analytics_snippet: '',
    base_url: config.BASE_URL,
    logo_url: '',
    favicon_32_url: '',
    favicon_192_url: '',
    menu_pdf_url: ''
  });

  if (force) {
    db.exec(`
      DELETE FROM menu_items;
      DELETE FROM menu_categories;
      DELETE FROM events;
      DELETE FROM pictures;
      DELETE FROM rooms;
      DELETE FROM car_wash_services;
    `);
  }

  // Categories
  const insertCat = db.prepare('INSERT INTO menu_categories (name_en, name_sw, sort_order) VALUES (?, ?, ?)');
  const startersId = insertCat.run('Starters & Grill', 'Vitafunio na Nyama Choma', 1).lastInsertRowid;
  const seafoodId = insertCat.run('Seafood & Mains', 'Samaki na Chakula Kikuu', 2).lastInsertRowid;
  const drinksId = insertCat.run('Drinks & Cocktails', 'Vinywaji na Kokteli', 3).lastInsertRowid;

  // 6 sample menu items across 3 categories
  const insertItem = db.prepare(`
    INSERT INTO menu_items (
      category_id, name_en, name_sw, short_desc_en, short_desc_sw,
      details_en, details_sw, price_kes, options_json, portion,
      tags_json, badge, available, featured_home, image_url, thumb_url, sort_order
    ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
  `);

  insertItem.run(
    startersId,
    '[Sample] Swahili Beef & Coconut Samosas',
    '[Mfano] Sambusa za Nyama na Nazi',
    'Crisp pastry triangles filled with spiced coastal beef, served with tamarind dip.',
    'Sambusa zilizokaangwa vizuri na nyama yenye viungo vya pwani na mchuzi wa ukwaju.',
    'Made fresh every morning with minced beef, coriander, mild coastal spices and a tangy house tamarind chutney on the side.',
    'Zinatengenezwa kila asubuhi kwa nyama ya kusaga, giligilani, viungo vya pwani na sosi ya ukwaju.',
    550,
    JSON.stringify([]),
    '4 pieces',
    JSON.stringify(['halal']),
    'popular',
    1,
    1,
    samosaImg.imageUrl,
    samosaImg.thumbUrl,
    1
  );

  insertItem.run(
    startersId,
    '[Sample] Diani Charcoal Nyama Platter',
    '[Mfano] Sahani ya Nyama Choma ya Diani',
    'Slow-grilled prime beef strips with kachumbari, ugali or fries and pili pili.',
    'Nyama choma laini iliyookwa kwa mkaa, pamoja na kachumbari, ugali au chipsi na pilipili.',
    'Marinated for 6 hours in garlic, ginger and lime, grilled over charcoal and served with fresh tomato-onion kachumbari and house chilli sauce.',
    'Imelowekwa kwa kitunguu saumu, tangawizi na ndimu, ikachomwa kwa mkaa na kuandaliwa na kachumbari na pilipili ya nyumbani.',
    1450,
    JSON.stringify([
      { label_en: 'Single plate', label_sw: 'Sahani ya mtu mmoja', price_kes: 1450 },
      { label_en: 'Sharing platter (for 2)', label_sw: 'Sahani ya watu wawili', price_kes: 2700 }
    ]),
    '400 g / 800 g',
    JSON.stringify(['halal', 'gluten-free', 'spicy']),
    'none',
    1,
    0,
    nyamaImg.imageUrl,
    nyamaImg.thumbUrl,
    2
  );

  insertItem.run(
    seafoodId,
    '[Sample] Grilled Diani Red Snapper',
    '[Mfano] Changu wa Kuchoma wa Diani',
    'Whole local red snapper marinated in lime, garlic and coconut herbs, grilled to order.',
    'Samaki mzima wa changu aliyelowekwa katika ndimu, kitunguu saumu na viungo vya nazi.',
    'Caught locally off Kwale waters and grilled over gentle coals. Served with coconut rice or chips, sautéed greens and lemon butter.',
    'Samaki mbichi kutoka bahari ya Kwale aliyechomwa taratibu. Huja na wali wa nazi au chipsi, mboga za majani na siagi ya ndimu.',
    1850,
    JSON.stringify([
      { label_en: 'Standard catch', label_sw: 'Samaki wa kawaida', price_kes: 1850 },
      { label_en: 'Large catch (sharing)', label_sw: 'Samaki mkubwa', price_kes: 2900 }
    ]),
    'Approx. 550 g',
    JSON.stringify(['halal', 'gluten-free']),
    'chefs_special',
    1,
    1,
    snapperImg.imageUrl,
    snapperImg.thumbUrl,
    1
  );

  insertItem.run(
    seafoodId,
    '[Sample] Coconut Garlic King Prawns',
    '[Mfano] Kamba wa Kitunguu Saumu na Nazi',
    'Pan-seared Indian Ocean king prawns in a rich garlic, ginger and coconut cream sauce.',
    'Kamba wakubwa wa baharini waliopikwa kwa kitunguu saumu, tangawizi na tui zito la nazi.',
    'Juicy Diani king prawns simmered in fresh coconut milk, garlic, mild green chilli and coriander. Best enjoyed with fragrant basmati rice or warm chapati.',
    'Kamba wakubwa waliopikwa kwa tui la nazi, kitunguu saumu, pilipili hoho na giligilani. Hufaa sana na wali wa basmati au chapati.',
    2200,
    JSON.stringify([]),
    '350 g',
    JSON.stringify(['halal', 'gluten-free', 'spicy']),
    'new',
    1,
    1,
    prawnsImg.imageUrl,
    prawnsImg.thumbUrl,
    2
  );

  insertItem.run(
    drinksId,
    '[Sample] Diani Sunset Rum Punch',
    '[Mfano] Kokteli ya Machweo ya Diani',
    'Dark rum, fresh passion fruit, pineapple juice, lime and a splash of grenadine.',
    'Rami nyeusi, juisi halisi ya pasheni, nanasi, ndimu na ladha tamu ya machweo.',
    'Our signature rooftop bar pour: mixed to order over crushed ice with coastal passion fruit and fresh mint.',
    'Kinywaji maarufu cha baa yetu ya ghorofani: kinachanganywa papo hapo na barafu, pasheni mbichi na majani ya nanaa.',
    750,
    JSON.stringify([
      { label_en: 'Glass', label_sw: 'Glasi moja', price_kes: 750 },
      { label_en: 'Sharing pitcher', label_sw: 'Jagi la kushiriki', price_kes: 2600 }
    ]),
    '350 ml / 1.2 L',
    JSON.stringify(['vegan', 'gluten-free', 'alcohol']),
    'popular',
    1,
    1,
    cocktailImg.imageUrl,
    cocktailImg.thumbUrl,
    1
  );

  insertItem.run(
    drinksId,
    '[Sample] Fresh Kwale Passion & Mango Cooler',
    '[Mfano] Juisi Mbichi ya Pasheni na Embe',
    'Cold-pressed local passion fruit and sweet mango blended with mint and lime.',
    'Juisi halisi ya pasheni na embe tamu ya Kwale iliyochanganywa na nanaa na ndimu.',
    'Zero added sugar, pressed fresh from coastal mangoes and passion fruit. Refreshing from sunrise breakfast through afternoon heat.',
    'Bila sukari ya ziada, imekamuliwa kutoka maembe na pasheni mbichi za pwani. Huburudisha asubuhi na mchana.',
    400,
    JSON.stringify([]),
    '450 ml',
    JSON.stringify(['vegetarian', 'vegan', 'halal', 'gluten-free']),
    'none',
    1,
    0,
    juiceImg.imageUrl,
    juiceImg.thumbUrl,
    2
  );

  // Load the real Diani Sparkles menu catalog instead of leaving sample menu items.
  importCatalogFile();

  // 2 sample rooms
  const insertRoom = db.prepare(`
    INSERT INTO rooms (name_en, name_sw, description_en, description_sw, price_from_kes, image_url, thumb_url, visible, sort_order)
    VALUES (?, ?, ?, ?, ?, ?, ?, 1, ?)
  `);

  insertRoom.run(
    '[Sample] Ocean Breeze Double Room',
    '[Mfano] Chumba cha Ocean Breeze (Watu Wawili)',
    'Bright air-conditioned double room with mosquito net, en-suite hot shower, Wi-Fi and easy access to the rooftop bar and beach path.',
    'Chumba chenye kiyoyozi, chandarua, bafu la ndani lenye maji ya moto, Wi-Fi na ufikiaji rahisi wa baa ya ghorofani na ufukwe.',
    6500,
    room1Img.imageUrl,
    room1Img.thumbUrl,
    1
  );

  insertRoom.run(
    '[Sample] Garden Terrace Family Suite',
    '[Mfano] Chumba cha Familia cha Garden Terrace',
    'Spacious suite with a queen bed plus twin bed, shaded private veranda, ceiling fan, air-conditioning and complimentary morning coffee.',
    'Chumba kikubwa chenye kitanda kikubwa na vitanda viwili vidogo, baraza tulivu, feni, kiyoyozi na kahawa ya asubuhi.',
    9800,
    room2Img.imageUrl,
    room2Img.thumbUrl,
    2
  );

  // 2 sample upcoming events + 1 sample past event to demonstrate automatic past-event sorting
  const insertEvent = db.prepare(`
    INSERT INTO events (title_en, title_sw, event_date, start_time, end_time, description_en, description_sw, poster_url, poster_thumb_url, published)
    VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, 1)
  `);

  insertEvent.run(
    '[Sample] Thursday Diani Trivia Night',
    '[Mfano] Usiku wa Chemsha Bongo wa Alhamisi',
    formatDateOffset(4),
    '19:00',
    '22:00',
    'Gather your team of up to 5 friends for coastal trivia, general knowledge, music rounds and bar tab prizes on the rooftop.',
    'Kusanya timu yako ya hadi marafiki 5 kwa mashindano ya maswali, muziki na zawadi za vinywaji ghorofani.',
    event1Img.imageUrl,
    event1Img.thumbUrl
  );

  insertEvent.run(
    '[Sample] Rooftop Sunset Acoustic & Chill',
    '[Mfano] Muziki wa Moja kwa Moja Wakati wa Machweo',
    formatDateOffset(9),
    '17:30',
    '21:30',
    'Watch the sun dip over Diani palms with live acoustic guitar, coastal seafood specials and 2-for-1 sunset cocktails until 19:00.',
    'Tazama jua likizama juu ya minazi ya Diani ukiwa na gitaa la moja kwa moja, vyakula vya baharini na ofa ya kokteli hadi saa moja usiku.',
    event2Img.imageUrl,
    event2Img.thumbUrl
  );

  // 6 sample gallery pictures (with #1 set as hero)
  const insertPic = db.prepare(`
    INSERT INTO pictures (category, caption_en, caption_sw, alt_text, image_url, thumb_url, mobile_url, visible, is_hero, sort_order)
    VALUES (?, ?, ?, ?, ?, ?, ?, 1, ?, ?)
  `);

  insertPic.run('rooftop', '[Sample] Golden hour from the Diani Sparkles rooftop bar', '[Mfano] Saa za dhahabu kutoka baa ya ghorofani ya Diani Sparkles', 'Coastal sunset gradient view from Diani Sparkles rooftop bar', heroImg.imageUrl, heroImg.thumbUrl, heroImg.mobileUrl, 1, 1);
  insertPic.run('food', '[Sample] Freshly grilled Diani red snapper', '[Mfano] Changu wa kuchoma kutoka jikoni kwetu', 'Grilled red snapper dish placeholder at Diani Sparkles', snapperImg.imageUrl, snapperImg.thumbUrl, snapperImg.mobileUrl, 0, 2);
  insertPic.run('drinks', '[Sample] Signature sunset rum punch on the rooftop', '[Mfano] Kokteli yetu maarufu ya machweo', 'Sunset rum punch cocktail placeholder at Diani Sparkles', cocktailImg.imageUrl, cocktailImg.thumbUrl, cocktailImg.mobileUrl, 0, 3);
  insertPic.run('rooms', '[Sample] Ocean Breeze double room', '[Mfano] Chumba cha Ocean Breeze', 'Ocean Breeze double room placeholder at Diani Sparkles', room1Img.imageUrl, room1Img.thumbUrl, room1Img.mobileUrl, 0, 4);
  insertPic.run('events', '[Sample] Weekly trivia night & rooftop gatherings', '[Mfano] Usiku wa chemsha bongo na mikusanyiko ghorofani', 'Trivia night event poster placeholder at Diani Sparkles', event1Img.imageUrl, event1Img.thumbUrl, event1Img.mobileUrl, 0, 5);
  insertPic.run('car_wash', '[Sample] On-site car wash bay while you dine', '[Mfano] Eneo la kuosha magari unapopumzika', 'On-site car wash placeholder at Diani Sparkles', carWashImg.imageUrl, carWashImg.thumbUrl, carWashImg.mobileUrl, 0, 6);

  // 3 sample car wash services
  const insertWash = db.prepare(`
    INSERT INTO car_wash_services (name_en, name_sw, description_en, description_sw, price_kes, visible, sort_order)
    VALUES (?, ?, ?, ?, ?, 1, ?)
  `);

  insertWash.run(
    '[Sample] Express Exterior Wash',
    '[Mfano] Kuosha Nje kwa Haraka',
    'High-pressure rinse, foam hand wash, wheel clean and chamois dry while you grab a coffee or snack.',
    'Kuosha kwa maji ya presha, povu, kusafisha matairi na kukausha kwa kitambaa laini.',
    400,
    1
  );

  insertWash.run(
    '[Sample] Full Interior & Exterior Clean',
    '[Mfano] Usafi Kamili Nje na Ndani',
    'Complete exterior wash plus vacuuming, dashboard wipe-down, mats wash and glass polish.',
    'Kuosha nje kikamilifu pamoja na kufyonza vumbi ndani, kusafisha dashibodi, mikeka na vioo.',
    800,
    2
  );

  insertWash.run(
    '[Sample] Coastal Shine Wash & Wax (SUV / 4x4)',
    '[Mfano] Kuosha na Kung’arisha (SUV / 4x4)',
    'Deep salt-sand underbody rinse, full interior clean and protective hand wax for SUVs and coastal cruisers.',
    'Kusafisha mchanga na chumvi chini ya gari, usafi wa ndani na nta ya kulinda rangi kwa magari makubwa.',
    1300,
    3
  );

  return true;
}

if (require.main === module) {
  const force = process.argv.includes('--force');
  seedIfEmpty({ force })
    .then((seeded) => {
      console.log(seeded ? 'Database seeded successfully.' : 'Database already contains data (use --force to re-seed).');
      process.exit(0);
    })
    .catch((err) => {
      console.error('Seed failed:', err);
      process.exit(1);
    });
}

module.exports = { seedIfEmpty };
