const fs = require('node:fs');
const path = require('node:path');
const { db } = require('../db');

const CATALOG_PATH = path.join(__dirname, '..', 'diani_sparkles_menu_catalog_meta_upload.csv');

const FEATURED_NAMES = new Set([
  'Full Swahili Breakfast',
  'Samaki wa Kupaka',
  'Sea Food Platter',
  'Grilled Pork Ribs (1 kg)',
  'Chicken Pizza',
  'Blue Lagoon'
]);

const VEGETARIAN_NAMES = new Set([
  'Viazi Karai',
  'Bhajia',
  'Maru Bhajia',
  'Mahamri',
  'Chapati',
  'Pancake',
  'Omelette',
  'Toast',
  'Boiled Egg',
  'Veggie Sandwich',
  'Kachumbari',
  'Naan',
  'Coconut Rice',
  'White Rice',
  'Chips (Side)',
  'Ugali',
  'Mixed Vegetables',
  'Roasted Potato Wedges',
  'Sautee Potatoes',
  'Coconut Sauce',
  'Veg Curry',
  'Vegetable Rice',
  'Vegetable Curry',
  'Plain Matoke',
  'Margherita Pizza',
  'Mushroom Pizza'
]);

const ALCOHOL_CATEGORY = /cocktail|beer|cider|whiskey|whisky|gin|spirit|rum|vodka|tequila|brandy|cream|wine/i;

function parseCsv(text) {
  const rows = [];
  let row = [];
  let field = '';
  let inQuotes = false;
  const src = String(text || '').replace(/^\uFEFF/, '');

  for (let i = 0; i < src.length; i += 1) {
    const ch = src[i];
    if (inQuotes) {
      if (ch === '"') {
        if (src[i + 1] === '"') {
          field += '"';
          i += 1;
        } else {
          inQuotes = false;
        }
      } else {
        field += ch;
      }
      continue;
    }
    if (ch === '"') {
      inQuotes = true;
    } else if (ch === ',') {
      row.push(field);
      field = '';
    } else if (ch === '\n' || ch === '\r') {
      if (ch === '\r' && src[i + 1] === '\n') i += 1;
      row.push(field);
      field = '';
      if (row.some((cell) => cell.trim() !== '')) rows.push(row);
      row = [];
    } else {
      field += ch;
    }
  }

  if (field.length || row.length) {
    row.push(field);
    if (row.some((cell) => cell.trim() !== '')) rows.push(row);
  }
  return rows;
}

function cleanDescription(title, description) {
  const text = String(description || '').trim();
  if (!text) return '';
  const lower = text.toLowerCase();
  const name = String(title || '').trim().toLowerCase();
  if (lower === name) return '';
  if (name && lower.startsWith(`${name} - `)) return '';
  return text;
}

function parsePriceKes(raw) {
  const match = String(raw || '').replace(/,/g, '').match(/(\d+(?:\.\d+)?)/);
  if (!match) return 0;
  return Math.max(0, Math.round(Number(match[1])));
}

function rowsToItems(records) {
  if (!records.length) {
    throw new Error('The menu file is empty.');
  }
  const header = records[0].map((cell) => cell.trim().toLowerCase());
  const titleIdx = header.indexOf('title');
  const descIdx = header.indexOf('description');
  const availIdx = header.indexOf('availability');
  const priceIdx = header.indexOf('price');
  const typeIdx = header.indexOf('product_type');
  if (titleIdx < 0 || priceIdx < 0 || typeIdx < 0) {
    throw new Error('Menu file must include title, price, and product_type columns.');
  }

  const items = [];
  for (const cells of records.slice(1)) {
    const title = String(cells[titleIdx] || '').trim();
    const category = String(cells[typeIdx] || '').trim() || 'Menu';
    if (!title) continue;
    const description = cleanDescription(title, descIdx >= 0 ? cells[descIdx] : '');
    const availability = availIdx >= 0 ? String(cells[availIdx] || '').trim().toLowerCase() : 'in stock';
    const tags = [];
    if (ALCOHOL_CATEGORY.test(category)) tags.push('alcohol');
    if (VEGETARIAN_NAMES.has(title)) tags.push('vegetarian');
    items.push({
      category,
      name: title,
      description,
      priceKes: parsePriceKes(cells[priceIdx]),
      available: availability === '' || availability === 'in stock' ? 1 : 0,
      featured: FEATURED_NAMES.has(title) ? 1 : 0,
      tags
    });
  }

  if (!items.length) {
    throw new Error('No menu items were found in that file.');
  }
  return items;
}

function replaceMenuItems(items) {
  const insertCat = db.prepare('INSERT INTO menu_categories (name_en, name_sw, sort_order) VALUES (?, ?, ?)');
  const insertItem = db.prepare(`
    INSERT INTO menu_items (
      category_id, name_en, name_sw, short_desc_en, short_desc_sw,
      details_en, details_sw, price_kes, options_json, portion,
      tags_json, badge, available, featured_home, image_url, thumb_url, sort_order
    ) VALUES (?, ?, '', ?, '', ?, '', ?, '[]', '', ?, 'none', ?, ?, '', '', ?)
  `);

  const categoryIds = new Map();
  let categoryOrder = 0;
  const itemOrder = new Map();

  db.exec('BEGIN');
  try {
    db.exec('DELETE FROM menu_items; DELETE FROM menu_categories;');
    for (const item of items) {
      if (!categoryIds.has(item.category)) {
        categoryOrder += 1;
        const result = insertCat.run(item.category, '', categoryOrder);
        categoryIds.set(item.category, Number(result.lastInsertRowid));
        itemOrder.set(item.category, 0);
      }
      const nextOrder = itemOrder.get(item.category) + 1;
      itemOrder.set(item.category, nextOrder);
      const shortDesc = item.description.length > 180
        ? `${item.description.slice(0, 177).trim()}…`
        : item.description;
      insertItem.run(
        categoryIds.get(item.category),
        item.name,
        shortDesc,
        item.description,
        item.priceKes,
        JSON.stringify(item.tags),
        item.available,
        item.featured,
        nextOrder
      );
    }
    db.exec('COMMIT');
  } catch (err) {
    db.exec('ROLLBACK');
    throw err;
  }

  return {
    items: items.length,
    categories: categoryIds.size
  };
}

function importCatalogText(csvText) {
  return replaceMenuItems(rowsToItems(parseCsv(csvText)));
}

function importCatalogFile(filePath = CATALOG_PATH) {
  const csvText = fs.readFileSync(filePath, 'utf8');
  return importCatalogText(csvText);
}

module.exports = {
  CATALOG_PATH,
  parseCsv,
  importCatalogText,
  importCatalogFile
};
