const db = require('../config/database');
const slugify = require('../utils/slugify');

function listScreens() {
  return db.prepare(`
    SELECT s.*, COUNT(p.id) AS photo_count
    FROM screens s
    LEFT JOIN photos p ON p.screen_id = s.id
    GROUP BY s.id
    ORDER BY s.created_at DESC
  `).all();
}

function getScreenById(id) {
  return db.prepare('SELECT * FROM screens WHERE id = ?').get(id);
}

function getScreenBySlug(slug) {
  return db.prepare('SELECT * FROM screens WHERE slug = ? AND is_active = 1').get(slug);
}

function createScreen({ name, location }) {
  let baseSlug = slugify(name);
  if (!baseSlug) baseSlug = `tela-${Date.now()}`;

  let slug = baseSlug;
  let counter = 2;
  while (db.prepare('SELECT id FROM screens WHERE slug = ?').get(slug)) {
    slug = `${baseSlug}-${counter++}`;
  }

  const result = db.prepare(`
    INSERT INTO screens (name, slug, location, is_active, updated_at)
    VALUES (?, ?, ?, 1, CURRENT_TIMESTAMP)
  `).run(name, location || null, slug);

  return getScreenById(result.lastInsertRowid);
}

function updateScreen(id, { name, location, is_active }) {
  db.prepare(`
    UPDATE screens
    SET name = ?, location = ?, is_active = ?, updated_at = CURRENT_TIMESTAMP
    WHERE id = ?
  `).run(name, location || null, is_active ? 1 : 0, id);

  return getScreenById(id);
}

module.exports = {
  listScreens,
  getScreenById,
  getScreenBySlug,
  createScreen,
  updateScreen
};
