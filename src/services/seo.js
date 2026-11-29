const config = require('../config');
const { pickLang } = require('../i18n');

function getBaseUrl(settings, req) {
  const configured = (settings.base_url || config.BASE_URL || '').trim().replace(/\/+$/, '');
  if (configured) return configured;
  if (req) {
    return `${req.protocol}://${req.get('host')}`;
  }
  return 'http://localhost:3000';
}

function buildJsonLd(settings, menuGrouped, baseUrl, lang) {
  const phone = settings.phone || '';
  const email = settings.email || '';
  const heroImage = settings._heroImageUrl ? `${baseUrl}${settings._heroImageUrl}` : undefined;
  const socialLinks = [settings.facebook_url, settings.instagram_url, settings.tiktok_url]
    .filter((u) => u && /^https?:\/\//i.test(u) && !/^https?:\/\/(facebook|instagram|tiktok)\.com\/?$/i.test(u));

  const menuSections = (menuGrouped || [])
    .filter((cat) => cat.items && cat.items.length > 0)
    .map((cat) => ({
      '@type': 'MenuSection',
      name: pickLang(cat, 'name', lang),
      hasMenuItem: cat.items
        .filter((i) => i.available)
        .slice(0, 30)
        .map((item) => ({
          '@type': 'MenuItem',
          name: pickLang(item, 'name', lang),
          description: pickLang(item, 'short_desc', lang) || undefined,
          offers: {
            '@type': 'Offer',
            price: String(item.display_price_kes || item.price_kes || 0),
            priceCurrency: 'KES',
            availability: item.available ? 'https://schema.org/InStock' : 'https://schema.org/OutOfStock'
          }
        }))
    }));

  return [
    {
      '@context': 'https://schema.org',
      '@type': ['Restaurant', 'BarOrPub', 'LocalBusiness'],
      '@id': `${baseUrl}/#business`,
      name: settings.site_name || 'Diani Sparkles',
      description: pickLang(settings, 'tagline', lang),
      url: baseUrl,
      telephone: phone || undefined,
      email: email || undefined,
      image: heroImage,
      priceRange: 'KES',
      servesCuisine: ['Kenyan', 'Seafood', 'Coastal', 'Grill'],
      address: {
        '@type': 'PostalAddress',
        streetAddress: pickLang(settings, 'address', lang) || 'Diani Beach, Kwale County',
        addressLocality: 'Diani Beach',
        addressRegion: 'Kwale County',
        addressCountry: 'KE'
      },
      sameAs: socialLinks.length ? socialLinks : undefined,
      hasMenu: {
        '@type': 'Menu',
        name: lang === 'sw' ? 'Menyu ya Diani Sparkles' : 'Diani Sparkles Menu',
        url: `${baseUrl}/menu`,
        hasMenuSection: menuSections
      }
    }
  ];
}

module.exports = {
  getBaseUrl,
  buildJsonLd
};
