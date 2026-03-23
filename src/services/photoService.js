const fs = require('fs');
const path = require('path');
const db = require('../config/database');

function listPhotosByScreen(screenId) {
  return db.prepare(`
    SELECT * FROM photos
    WHERE screen_id = ?
    ORDER BY display_order ASC, created_at ASC
  `).all(screenId);
}

function listActivePhotosByScreen(screenId) {
  return db.prepare(`
    SELECT id, title, file_url, display_seconds, display_order
    FROM photos
    WHERE screen_id = ? AND is_active = 1
    ORDER BY display_order ASC, created_at ASC
  `).all(screenId);
}

function getPhotoById(id) {
  return db.prepare('SELECT * FROM photos WHERE id = ?').get(id);
}

function createPhoto({ screenId, title, file, displaySeconds }) {
  const maxOrderRow = db.prepare('SELECT COALESCE(MAX(display_order), -1) AS max_order FROM photos WHERE screen_id = ?').get(screenId);
  const nextOrder = Number(maxOrderRow.max_order) + 1;

  const result = db.prepare(`
    INSERT INTO photos (
      screen_id, title, filename, original_name, file_url, mime_type, size_bytes,
      display_order, display_seconds, is_active, updated_at
    ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, 1, CURRENT_TIMESTAMP)
  `).run(
    screenId,
    title,
    file.filename,
    file.originalname,
    `/uploads/${file.filename}`,
    file.mimetype,
    file.size,
    nextOrder,
    displaySeconds
  );

  return getPhotoById(result.lastInsertRowid);
}

function updatePhoto(id, { title, displaySeconds, isActive }) {
  db.prepare(`
    UPDATE photos
    SET title = ?, display_seconds = ?, is_active = ?, updated_at = CURRENT_TIMESTAMP
    WHERE id = ?
  `).run(title, displaySeconds, isActive ? 1 : 0, id);
  return getPhotoById(id);
}

function reorderPhotos(screenId, photoIds) {
  const update = db.prepare('UPDATE photos SET display_order = ?, updated_at = CURRENT_TIMESTAMP WHERE id = ? AND screen_id = ?');
  const transaction = db.transaction((ids) => {
    ids.forEach((id, index) => update.run(index, id, screenId));
  });
  transaction(photoIds);
}

function deletePhoto(id) {
  const photo = getPhotoById(id);
  if (!photo) return false;

  db.prepare('DELETE FROM photos WHERE id = ?').run(id);
  const absoluteFile = path.join(__dirname, '..', '..', photo.file_url.replace(/^\//, ''));
  if (fs.existsSync(absoluteFile)) {
    fs.unlinkSync(absoluteFile);
  }
  return true;
}

module.exports = {
  listPhotosByScreen,
  listActivePhotosByScreen,
  getPhotoById,
  createPhoto,
  updatePhoto,
  reorderPhotos,
  deletePhoto
};
