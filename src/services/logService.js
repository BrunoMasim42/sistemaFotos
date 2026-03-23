const db = require('../config/database');

function logPublish(screenId, action, description) {
  db.prepare('INSERT INTO publish_logs (screen_id, action, description) VALUES (?, ?, ?)').run(screenId, action, description || null);
}

function getLastPublish(screenId) {
  return db.prepare('SELECT * FROM publish_logs WHERE screen_id = ? ORDER BY created_at DESC, id DESC LIMIT 1').get(screenId);
}

module.exports = { logPublish, getLastPublish };
