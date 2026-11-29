/**
 * Bilingual dictionary (English & Kiswahili) and field fallback helpers.
 */

const translations = {
  en: {
    langName: 'English',
    switchTo: 'SW',
    siteName: 'Diani Sparkles',
    skipToContent: 'Skip to main content',
    nav: {
      home: 'Home',
      menu: 'Menu',
      rooftop: 'Rooftop bar',
      rooms: 'Rooms',
      events: 'Events',
      gallery: 'Gallery',
      carWash: 'Car wash',
      contact: 'Contact',
      reserve: 'Reserve a table',
      openMenu: 'Open navigation menu',
      closeMenu: 'Close navigation menu'
    },
    cta: {
      seeMenu: 'See the menu',
      reserveTable: 'Reserve a table',
      orderWhatsApp: 'Order on WhatsApp',
      callToOrder: 'Call to order',
      callNow: 'Call now',
      whatsapp: 'WhatsApp',
      viewAllMenu: 'Browse full menu',
      viewRooftop: 'Explore rooftop bar',
      viewRooms: 'See rooms',
      viewEvents: 'All events',
      viewGallery: 'View full gallery',
      sendRoomEnquiry: 'Send room enquiry',
      reserveSpot: 'Reserve a spot on WhatsApp',
      confirmWhatsApp: 'Confirm on WhatsApp',
      openMaps: 'Open in Google Maps',
      addToOrder: 'Add to order',
      chooseSize: 'Choose option',
      viewDetails: 'Details',
      sendOrderWhatsApp: 'Send order on WhatsApp',
      clearBasket: 'Clear basket'
    },
    home: {
      hoursLabel: 'Open daily',
      highlightsTitle: 'Everything in one coastal spot',
      highlightsSubtitle: 'Fresh coastal cooking, sunset rooftop drinks, comfortable rooms and an on-site car wash on Diani Beach.',
      highlightRestaurantTitle: 'Bar & restaurant',
      highlightRestaurantText: 'Fresh Indian Ocean seafood, Kenyan classics, grilled platters and cold drinks served all day.',
      highlightRooftopTitle: 'Rooftop bar',
      highlightRooftopText: 'Uninterrupted sunrise and sunset views with chilled cocktails, music and sea breeze.',
      highlightRoomsTitle: 'Accommodation',
      highlightRoomsText: 'Relaxed, clean coastal rooms steps away from the beach, bar and kitchen.',
      highlightCarWashTitle: 'On-site car wash',
      highlightCarWashText: 'Drop your car for a thorough exterior wash and interior clean while you dine or unwind.',
      featuredMenuTitle: 'Guest favourites from the kitchen',
      featuredMenuSubtitle: 'Tap any dish for full ingredients, size options or to add it straight to your WhatsApp order.',
      upcomingEventsTitle: 'Upcoming events',
      upcomingEventsSubtitle: 'Trivia nights, community walks, live acoustic evenings and rooftop gatherings.',
      noUpcomingEvents: 'New events are being planned. Check back soon or message us on WhatsApp for this week’s schedule.',
      galleryTitle: 'Life at Diani Sparkles',
      gallerySubtitle: 'A glimpse of the food, rooftop skies, rooms and coastal vibes.',
      reserveBannerTitle: 'Book your table',
      reserveBannerSubtitle: 'Dinner with friends, sunset drinks upstairs or a relaxed family lunch — save your spot in seconds.'
    },
    menu: {
      title: 'Food & drinks menu',
      subtitle: 'Freshly prepared to order. Tap any item for full details, or add straight to your WhatsApp order.',
      searchPlaceholder: 'Search dishes, drinks or ingredients…',
      allDietary: 'All items',
      available: 'Available',
      soldOut: 'Sold out',
      fromPrice: 'From',
      portion: 'Portion',
      ingredients: 'Ingredients & serving notes',
      optionsLabel: 'Size / price option',
      noResults: 'No menu items match your search or filter.',
      resetFilters: 'Show all items',
      sampleNotice: 'Sample menu shown below — prices and dishes can be updated anytime in the admin panel.',
      dietary: {
        vegetarian: 'Vegetarian',
        vegan: 'Vegan',
        halal: 'Halal',
        'gluten-free': 'Gluten-free',
        spicy: 'Spicy',
        alcohol: 'Contains alcohol'
      },
      badges: {
        none: '',
        chefs_special: "Chef's special",
        new: 'New',
        popular: 'Popular'
      }
    },
    basket: {
      title: 'Your order',
      empty: 'Your order is empty. Add dishes or drinks from the menu to send via WhatsApp.',
      itemSingular: 'item',
      itemPlural: 'items',
      total: 'Total',
      notesLabel: 'Order notes (optional)',
      notesPlaceholder: 'E.g. table number, delivery around Diani, spice level or pickup time…',
      viewBasket: 'View order',
      waHeader: 'Hello Diani Sparkles, I would like to place an order:',
      waNotes: 'Notes:',
      waTotal: 'Estimated total:',
      addedFeedback: 'Added to order'
    },
    reservation: {
      title: 'Reserve a table',
      subtitle: 'Tell us when you are coming and how many seats you need. No prepayment required.',
      name: 'Your name',
      phone: 'Phone / WhatsApp number',
      date: 'Date',
      time: 'Preferred time',
      guests: 'Number of guests',
      notes: 'Notes (optional)',
      notesPlaceholder: 'Rooftop table, birthday, high chair, dietary request…',
      submit: 'Send table reservation',
      successTitle: 'Asante! Your reservation request is saved.',
      successText: 'We have received your booking request. Tap below to confirm directly with our team on WhatsApp if you would like an instant reply.',
      waConfirmPrefix: 'Hello Diani Sparkles, I just submitted a table reservation:',
      errorRequired: 'Please fill in your name, phone number, date, time and number of guests.',
      rateLimit: 'Too many requests in a short time. Please wait a few minutes or call us directly.'
    },
    rooms: {
      title: 'Accommodation on Diani Beach',
      subtitle: 'Comfortable coastal rooms close to the beach, restaurant and rooftop bar. Send an enquiry and we will confirm availability and rates directly.',
      fromPerNight: 'From KES {price} per night',
      enquiryTitle: 'Send room enquiry',
      enquiryFor: 'Enquiry for',
      name: 'Your name',
      phone: 'Phone / WhatsApp number',
      checkIn: 'Check-in date',
      checkOut: 'Check-out date',
      guests: 'Number of guests',
      message: 'Message or questions (optional)',
      messagePlaceholder: 'Airport transfer, extra bed, late check-in…',
      submit: 'Send room enquiry',
      successTitle: 'Room enquiry received!',
      successText: 'Thank you for reaching out. You can also message us on WhatsApp right now for a quick response.',
      waConfirmPrefix: 'Hello Diani Sparkles, I sent a room enquiry:',
      errorRequired: 'Please fill in your name, phone number, check-in date, check-out date and guests.',
      noRooms: 'Room details are being updated. Please call or WhatsApp us for current availability and rates.'
    },
    rooftop: {
      title: 'The Rooftop Bar',
      subtitle: 'Sunrise coffees, golden-hour cocktails and ocean breezes above Diani Beach.',
      sunriseTitle: 'Early risers & sunrise views',
      sunriseText: 'Catch the coastal sky turning gold over the palms with fresh Kenyan coffee, fruit platters and a quiet breeze.',
      sunsetTitle: 'Sunset sessions & cocktails',
      sunsetText: 'As the sun dips, the rooftop comes alive with chilled beers, coastal cocktails, shared bites and relaxed music.',
      drinksTitle: 'From the rooftop bar',
      photosTitle: 'Views from upstairs'
    },
    events: {
      title: 'Events & gatherings',
      subtitle: 'Trivia nights, community awareness walks, acoustic live music and weekend specials.',
      upcoming: 'Upcoming events',
      past: 'Past events',
      noUpcoming: 'No upcoming events posted yet — check back soon or chat with us on WhatsApp.',
      showPast: 'Show past events',
      hidePast: 'Hide past events',
      waReservePrefix: 'Hello Diani Sparkles, I would like to reserve a spot for the event:'
    },
    gallery: {
      title: 'Photo gallery',
      subtitle: 'Explore our dishes, rooftop sunsets, rooms, events and car wash.',
      all: 'All',
      categories: {
        food: 'Food',
        drinks: 'Drinks',
        rooftop: 'Rooftop',
        rooms: 'Rooms',
        events: 'Events',
        car_wash: 'Car wash'
      },
      empty: 'No photos in this category yet.',
      closeLightbox: 'Close photo viewer',
      prevPhoto: 'Previous photo',
      nextPhoto: 'Next photo'
    },
    carWash: {
      title: 'On-site car wash',
      subtitle: 'Leave your vehicle with our team while you enjoy a meal, drink or rooftop sunset.',
      empty: 'Car wash packages are being updated. Call or message us for current rates.'
    },
    contact: {
      title: 'Visit or contact us',
      subtitle: 'Right on Diani Beach, Kwale County, Kenya. Walk in, call or send us a WhatsApp message.',
      phoneLabel: 'Phone',
      whatsappLabel: 'WhatsApp',
      emailLabel: 'Email',
      addressLabel: 'Address',
      hoursLabel: 'Opening hours',
      socialLabel: 'Follow us',
      directionsNote: 'Tap to open directions in Google Maps or start a WhatsApp chat.'
    },
    footer: {
      quickLinks: 'Explore',
      contactHeading: 'Find & reach us',
      languageLabel: 'Language',
      rights: 'Diani Sparkles, Diani Beach, Kwale County, Kenya.'
    },
    seo: {
      homeTitle: 'Diani Sparkles | Restaurant, Rooftop Bar & Accommodation in Diani Beach',
      homeDesc: 'Diani Sparkles on Diani Beach, Kwale County, Kenya. Enjoy fresh seafood, a sunrise and sunset rooftop bar, comfortable rooms, live events and an on-site car wash.',
      menuTitle: 'Menu | Diani Sparkles Restaurant & Bar in Diani Beach',
      menuDesc: 'Browse the Diani Sparkles food, seafood, drinks and cocktail menu with KES prices and instant WhatsApp ordering.',
      rooftopTitle: 'Rooftop Bar | Diani Sparkles Diani Beach',
      rooftopDesc: 'Sunrise and sunset views, cocktails and coastal music at the Diani Sparkles rooftop bar in Diani Beach.',
      roomsTitle: 'Accommodation | Rooms at Diani Sparkles Diani Beach',
      roomsDesc: 'Comfortable accommodation in Diani Beach near the ocean, restaurant and rooftop bar. Send a quick room enquiry.',
      eventsTitle: 'Events | Trivia, Live Music & Walks at Diani Sparkles',
      eventsDesc: 'Upcoming trivia nights, awareness walks, live music and rooftop events at Diani Sparkles, Diani Beach.',
      galleryTitle: 'Gallery | Diani Sparkles Diani Beach',
      galleryDesc: 'Photos of food, drinks, rooftop views, rooms, events and car wash at Diani Sparkles.',
      carWashTitle: 'Car Wash | Diani Sparkles Diani Beach',
      carWashDesc: 'Convenient on-site car wash packages and prices while you dine or stay at Diani Sparkles.',
      contactTitle: 'Contact & Reservations | Diani Sparkles Diani Beach',
      contactDesc: 'Reserve a table, call, WhatsApp or get Google Maps directions to Diani Sparkles in Diani Beach, Kwale County.'
    }
  },
  sw: {
    langName: 'Kiswahili',
    switchTo: 'EN',
    siteName: 'Diani Sparkles',
    skipToContent: 'Ruka hadi maudhui makuu',
    nav: {
      home: 'Nyumbani',
      menu: 'Menyu',
      rooftop: 'Baa ya ghorofani',
      rooms: 'Vyumba',
      events: 'Matukio',
      gallery: 'Picha',
      carWash: 'Kuosha magari',
      contact: 'Wasiliana',
      reserve: 'Hifadhi meza',
      openMenu: 'Fungua menyu ya urambazaji',
      closeMenu: 'Funga menyu ya urambazaji'
    },
    cta: {
      seeMenu: 'Tazama menyu',
      reserveTable: 'Hifadhi meza',
      orderWhatsApp: 'Agiza kwa WhatsApp',
      callToOrder: 'Piga simu kuagiza',
      callNow: 'Piga simu',
      whatsapp: 'WhatsApp',
      viewAllMenu: 'Tazama menyu yote',
      viewRooftop: 'Gundua baa ya ghorofani',
      viewRooms: 'Tazama vyumba',
      viewEvents: 'Matukio yote',
      viewGallery: 'Tazama picha zote',
      sendRoomEnquiry: 'Uliza kuhusu chumba',
      reserveSpot: 'Hifadhi nafasi kwa WhatsApp',
      confirmWhatsApp: 'Thibitisha kwa WhatsApp',
      openMaps: 'Fungua kwenye Google Maps',
      addToOrder: 'Ongeza kwenye oda',
      chooseSize: 'Chagua kipimo',
      viewDetails: 'Maelezo',
      sendOrderWhatsApp: 'Tuma oda kwa WhatsApp',
      clearBasket: 'Futa oda'
    },
    home: {
      hoursLabel: 'Tunafungua kila siku',
      highlightsTitle: 'Kila kitu mahali pamoja pwani',
      highlightsSubtitle: 'Chakula kibichi cha pwani, vinywaji ghorofani wakati wa machweo, vyumba vya kupumzika na huduma ya kuosha magari Diani Beach.',
      highlightRestaurantTitle: 'Baa na mgahawa',
      highlightRestaurantText: 'Samaki na vyakula vya baharini, mapishi ya kienyeji, nyama choma na vinywaji baridi kutwa nzima.',
      highlightRooftopTitle: 'Baa ya ghorofani',
      highlightRooftopText: 'Mandhari ya kupendeza ya mawio na machweo ya jua pamoja na vinywaji, muziki na upepo wa bahari.',
      highlightRoomsTitle: 'Malazi',
      highlightRoomsText: 'Vyumba safi na tulivu vya pwani karibu na ufukwe, baa na mgahawa.',
      highlightCarWashTitle: 'Kuosha magari',
      highlightCarWashText: 'Acha gari lako lioshwe vizuri nje na ndani unapoendelea kula au kupumzika.',
      featuredMenuTitle: 'Vyakula pendwa kutoka jikoni',
      featuredMenuSubtitle: 'Gusa chakula chochote kuona viungo vyake, vipimo au kukiongeza moja kwa moja kwenye oda ya WhatsApp.',
      upcomingEventsTitle: 'Matukio yajayo',
      upcomingEventsSubtitle: 'Usiku wa maswali ya chemsha bongo, matembezi ya uhamasishaji, muziki wa moja kwa moja na burudani ghorofani.',
      noUpcomingEvents: 'Matukio mapya yanaandaliwa. Rudi hivi karibuni au tuandikie kwenye WhatsApp kwa ratiba ya wiki hii.',
      galleryTitle: 'Maisha katika Diani Sparkles',
      gallerySubtitle: 'Taswira ya vyakula, anga la ghorofani, vyumba na ukarimu wa pwani.',
      reserveBannerTitle: 'Hifadhi meza yako',
      reserveBannerSubtitle: 'Chakula cha jioni na marafiki, vinywaji vya machweo ghorofani au chakula cha mchana cha familia — weka nafasi kwa sekunde chache.'
    },
    menu: {
      title: 'Menyu ya chakula na vinywaji',
      subtitle: 'Vimepikwa vikiwa vibichi unapoviagiza. Gusa chochote kuona maelezo kamili au kuongeza kwenye oda yako ya WhatsApp.',
      searchPlaceholder: 'Tafuta chakula, kinywaji au kiungo…',
      allDietary: 'Vyote',
      available: 'Vinapatikana',
      soldOut: 'Vimeisha',
      fromPrice: 'Kuanzia',
      portion: 'Kipimo',
      ingredients: 'Viungo na maelezo ya kutumiwa',
      optionsLabel: 'Chagua kipimo / bei',
      noResults: 'Hakuna vyakula vinavyolingana na utafutaji au kichujio chako.',
      resetFilters: 'Onyesha vyote',
      sampleNotice: 'Hii ni menyu ya mfano — bei na vyakula vinaweza kubadilishwa muda wowote kwenye ukurasa wa msimamizi.',
      dietary: {
        vegetarian: 'Mboga pekee',
        vegan: 'Vegan',
        halal: 'Halal',
        'gluten-free': 'Bila gluteni',
        spicy: 'Ina pilipili',
        alcohol: 'Ina kileo'
      },
      badges: {
        none: '',
        chefs_special: 'Pendekezo la mpishi',
        new: 'Mpya',
        popular: 'Maarufu'
      }
    },
    basket: {
      title: 'Oda yako',
      empty: 'Oda yako haina kitu. Ongeza vyakula au vinywaji kutoka kwenye menyu ili utume kupitia WhatsApp.',
      itemSingular: 'kitu',
      itemPlural: 'vitu',
      total: 'Jumla',
      notesLabel: 'Maelezo ya ziada (si lazima)',
      notesPlaceholder: 'Mfano: namba ya meza, kuletwa Diani, kiwango cha pilipili au muda wa kuchukua…',
      viewBasket: 'Tazama oda',
      waHeader: 'Habari Diani Sparkles, ningependa kuagiza:',
      waNotes: 'Maelezo:',
      waTotal: 'Makadirio ya jumla:',
      addedFeedback: 'Imeongezwa kwenye oda'
    },
    reservation: {
      title: 'Hifadhi meza',
      subtitle: 'Tuambie muda unaofika na idadi ya viti unavyohitaji. Hakuna malipo ya awali.',
      name: 'Jina lako',
      phone: 'Namba ya simu / WhatsApp',
      date: 'Tarehe',
      time: 'Muda unaopendelea',
      guests: 'Idadi ya wageni',
      notes: 'Maelezo (si lazima)',
      notesPlaceholder: 'Meza ya ghorofani, siku ya kuzaliwa, mahitaji maalum ya chakula…',
      submit: 'Tuma maombi ya meza',
      successTitle: 'Asante! Maombi yako ya meza yamehifadhiwa.',
      successText: 'Tumepokea ombi lako. Gusa hapa chini kuthibitisha moja kwa moja nasi kwenye WhatsApp ukitaka jibu la haraka.',
      waConfirmPrefix: 'Habari Diani Sparkles, nimetuma ombi la kuhifadhi meza:',
      errorRequired: 'Tafadhali jaza jina lako, namba ya simu, tarehe, muda na idadi ya wageni.',
      rateLimit: 'Maombi mengi kwa muda mfupi. Tafadhali subiri dakika chache au tupigie simu moja kwa moja.'
    },
    rooms: {
      title: 'Malazi katika Diani Beach',
      subtitle: 'Vyumba vizuri vya pwani karibu na bahari, mgahawa na baa ya ghorofani. Tuma swali nasi tutathibitisha upatikanaji na bei moja kwa moja.',
      fromPerNight: 'Kuanzia KES {price} kwa usiku',
      enquiryTitle: 'Uliza kuhusu chumba',
      enquiryFor: 'Swali kuhusu',
      name: 'Jina lako',
      phone: 'Namba ya simu / WhatsApp',
      checkIn: 'Tarehe ya kuingia',
      checkOut: 'Tarehe ya kutoka',
      guests: 'Idadi ya wageni',
      message: 'Ujumbe au maswali (si lazima)',
      messagePlaceholder: 'Usafiri wa uwanja wa ndege, kitanda cha ziada, kuingia usiku…',
      submit: 'Tuma swali la chumba',
      successTitle: 'Swali lako la chumba limepokelewa!',
      successText: 'Asante kwa kuwasiliana nasi. Unaweza pia kututumia ujumbe kwenye WhatsApp sasa hivi kwa jibu la haraka.',
      waConfirmPrefix: 'Habari Diani Sparkles, nimetuma swali kuhusu chumba:',
      errorRequired: 'Tafadhali jaza jina lako, namba ya simu, tarehe ya kuingia, tarehe ya kutoka na idadi ya wageni.',
      noRooms: 'Taarifa za vyumba zinasasishwa. Tafadhali tupigie simu au ututumie WhatsApp kwa bei na upatikanaji.'
    },
    rooftop: {
      title: 'Baa ya ghorofani',
      subtitle: 'Kahawa ya mawio ya jua, vinywaji vya jioni na upepo mwanana wa bahari juu ya Diani Beach.',
      sunriseTitle: 'Mawio ya jua na asubuhi tulivu',
      sunriseText: 'Furahia anga likigeuka dhahabu juu ya minazi ukiwa na kahawa ya Kenya, matunda na utulivu wa asubuhi.',
      sunsetTitle: 'Machweo ya jua na vinywaji',
      sunsetText: 'Jua linapozama, ghorofa letu linachangamka kwa bia baridi, kokteli, vitafunio na muziki mwanana.',
      drinksTitle: 'Kutoka baa ya ghorofani',
      photosTitle: 'Mandhari kutoka juu'
    },
    events: {
      title: 'Matukio na mikusanyiko',
      subtitle: 'Usiku wa maswali, matembezi ya uhamasishaji, muziki wa moja kwa moja na burudani za wikendi.',
      upcoming: 'Matukio yajayo',
      past: 'Matukio yaliyopita',
      noUpcoming: 'Hakuna matukio yaliyotangazwa bado — rudi hivi karibuni au tuulize kwenye WhatsApp.',
      showPast: 'Onyesha matukio yaliyopita',
      hidePast: 'Ficha matukio yaliyopita',
      waReservePrefix: 'Habari Diani Sparkles, ningependa kuhifadhi nafasi kwa tukio hili:'
    },
    gallery: {
      title: 'Mkusanyiko wa picha',
      subtitle: 'Tazama vyakula vyetu, machweo ghorofani, vyumba, matukio na huduma ya kuosha magari.',
      all: 'Zote',
      categories: {
        food: 'Vyakula',
        drinks: 'Vinywaji',
        rooftop: 'Ghorofani',
        rooms: 'Vyumba',
        events: 'Matukio',
        car_wash: 'Kuosha magari'
      },
      empty: 'Hakuna picha katika kundi hili bado.',
      closeLightbox: 'Funga picha',
      prevPhoto: 'Picha iliyotangulia',
      nextPhoto: 'Picha inayofuata'
    },
    carWash: {
      title: 'Huduma ya kuosha magari',
      subtitle: 'Acha gari lako na timu yetu unapoendelea kufurahia chakula, kinywaji au machweo ghorofani.',
      empty: 'Orodha ya huduma za kuosha magari inasasishwa. Tupigie simu au WhatsApp kwa bei za sasa.'
    },
    contact: {
      title: 'Tembelea au wasiliana nasi',
      subtitle: 'Tuko Diani Beach, Kaunti ya Kwale, Kenya. Karibu moja kwa moja, tupigie simu au tuma ujumbe wa WhatsApp.',
      phoneLabel: 'Simu',
      whatsappLabel: 'WhatsApp',
      emailLabel: 'Barua pepe',
      addressLabel: 'Anwani',
      hoursLabel: 'Saa za kazi',
      socialLabel: 'Tufuate',
      directionsNote: 'Gusa kupata maelekezo kwenye Google Maps au kuanzisha mazungumzo ya WhatsApp.'
    },
    footer: {
      quickLinks: 'Kurasa',
      contactHeading: 'Tupate na uwasiliane nasi',
      languageLabel: 'Lugha',
      rights: 'Diani Sparkles, Diani Beach, Kaunti ya Kwale, Kenya.'
    },
    seo: {
      homeTitle: 'Diani Sparkles | Mgahawa, Baa ya Ghorofani na Malazi Diani Beach',
      homeDesc: 'Diani Sparkles katika Diani Beach, Kaunti ya Kwale, Kenya. Furahia vyakula vya baharini, baa ya ghorofani, vyumba vya malazi, matukio na kuosha magari.',
      menuTitle: 'Menyu | Mgahawa na Baa ya Diani Sparkles Diani Beach',
      menuDesc: 'Tazama menyu ya vyakula, samaki, vinywaji na kokteli za Diani Sparkles kwa bei za KES na kuagiza haraka kwa WhatsApp.',
      rooftopTitle: 'Baa ya Ghorofani | Diani Sparkles Diani Beach',
      rooftopDesc: 'Mandhari ya mawio na machweo ya jua, vinywaji na muziki katika baa ya ghorofani ya Diani Sparkles, Diani Beach.',
      roomsTitle: 'Malazi | Vyumba katika Diani Sparkles Diani Beach',
      roomsDesc: 'Vyumba vya kupumzika Diani Beach karibu na bahari, mgahawa na baa ya ghorofani. Tuma swali lako kwa urahisi.',
      eventsTitle: 'Matukio | Burudani na Muziki Diani Sparkles',
      eventsDesc: 'Matukio yajayo ikiwemo chemsha bongo, matembezi ya kijamii na muziki wa moja kwa moja katika Diani Sparkles.',
      galleryTitle: 'Picha | Diani Sparkles Diani Beach',
      galleryDesc: 'Picha za vyakula, vinywaji, mandhari ya ghorofani, vyumba, matukio na kuosha magari katika Diani Sparkles.',
      carWashTitle: 'Kuosha Magari | Diani Sparkles Diani Beach',
      carWashDesc: 'Huduma bora ya kuosha magari na bei zake unapoendelea kula au kupumzika Diani Sparkles.',
      contactTitle: 'Wasiliana Nasi | Diani Sparkles Diani Beach',
      contactDesc: 'Hifadhi meza, piga simu, tuma WhatsApp au pata ramani ya Google Maps kufika Diani Sparkles, Diani Beach.'
    }
  }
};

function getTranslations(lang) {
  return lang === 'sw' ? translations.sw : translations.en;
}

/**
 * Bilingual database field lookup with automatic English fallback.
 * Checks e.g. row.name_sw when lang === 'sw'; falls back to row.name_en if empty.
 */
function pickLang(row, baseField, lang) {
  if (!row) return '';
  const enVal = (row[`${baseField}_en`] || '').trim();
  if (lang === 'sw') {
    const swVal = (row[`${baseField}_sw`] || '').trim();
    return swVal || enVal;
  }
  return enVal;
}

function formatKes(amount) {
  const num = Number(amount) || 0;
  return `KES ${num.toLocaleString('en-KE')}`;
}

module.exports = {
  translations,
  getTranslations,
  pickLang,
  formatKes
};
