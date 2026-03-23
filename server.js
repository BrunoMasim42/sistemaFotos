require('dotenv').config();
const express = require('express');
const session = require('express-session');
const multer = require('multer');
const path = require('path');
const fs = require('fs');
const Database = require('better-sqlite3');
const bcrypt = require('bcryptjs');

const app = express();
const PORT = Number(process.env.PORT || 3000);
const SESSION_SECRET = process.env.SESSION_SECRET || 'troque-esta-chave';
const ADMIN_EMAIL = process.env.ADMIN_EMAIL || 'admin@admin.com';
const ADMIN_PASSWORD = process.env.ADMIN_PASSWORD || 'admin123';
const BASE_URL = process.env.BASE_URL || `http://localhost:${PORT}`;

const db = new Database(path.join(__dirname, 'data.db'));
db.pragma('journal_mode = WAL');

function initDb() {
  db.exec(`
    CREATE TABLE IF NOT EXISTS users (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      email TEXT NOT NULL UNIQUE,
      password_hash TEXT NOT NULL,
      created_at TEXT NOT NULL DEFAULT CURRENT_TIMESTAMP
    );

    CREATE TABLE IF NOT EXISTS photos (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      title TEXT DEFAULT '',
      filename TEXT NOT NULL,
      original_name TEXT NOT NULL,
      display_seconds INTEGER NOT NULL DEFAULT 5 CHECK(display_seconds >= 5 AND display_seconds <= 30),
      display_order INTEGER NOT NULL DEFAULT 0,
      is_active INTEGER NOT NULL DEFAULT 1,
      created_at TEXT NOT NULL DEFAULT CURRENT_TIMESTAMP,
      updated_at TEXT NOT NULL DEFAULT CURRENT_TIMESTAMP
    );
  `);

  const existingUser = db.prepare('SELECT id FROM users WHERE email = ?').get(ADMIN_EMAIL);
  if (!existingUser) {
    const hash = bcrypt.hashSync(ADMIN_PASSWORD, 10);
    db.prepare('INSERT INTO users (email, password_hash) VALUES (?, ?)').run(ADMIN_EMAIL, hash);
    console.log(`Usuário administrador criado: ${ADMIN_EMAIL}`);
  }
}
initDb();

app.use(express.json({ limit: '10mb' }));
app.use(express.urlencoded({ extended: true }));
app.use(session({
  secret: SESSION_SECRET,
  resave: false,
  saveUninitialized: false,
  cookie: {
    httpOnly: true,
    sameSite: 'lax',
    secure: false,
    maxAge: 1000 * 60 * 60 * 8
  }
}));

const publicDir = path.join(__dirname, 'public');
const uploadsDir = path.join(__dirname, 'uploads');
if (!fs.existsSync(uploadsDir)) fs.mkdirSync(uploadsDir, { recursive: true });

app.use('/uploads', express.static(uploadsDir, { maxAge: '1d' }));
app.use('/static', express.static(publicDir));

const storage = multer.diskStorage({
  destination: (_, __, cb) => cb(null, uploadsDir),
  filename: (_, file, cb) => {
    const ext = path.extname(file.originalname).toLowerCase();
    const safeName = `${Date.now()}-${Math.random().toString(36).slice(2, 10)}${ext}`;
    cb(null, safeName);
  }
});

const upload = multer({
  storage,
  limits: { fileSize: 10 * 1024 * 1024, files: 50 },
  fileFilter: (_, file, cb) => {
    const allowed = ['.jpg', '.jpeg', '.png', '.webp'];
    const ext = path.extname(file.originalname).toLowerCase();
    if (!allowed.includes(ext)) return cb(new Error('Formato não permitido. Use JPG, JPEG, PNG ou WEBP.'));
    cb(null, true);
  }
});

function requireAuth(req, res, next) {
  if (!req.session.userId) {
    return res.status(401).json({ error: 'Não autenticado.' });
  }
  next();
}

function normalizePhoto(row) {
  return {
    id: row.id,
    title: row.title,
    filename: row.filename,
    originalName: row.original_name,
    url: `${BASE_URL}/uploads/${row.filename}`,
    displaySeconds: row.display_seconds,
    displayOrder: row.display_order,
    isActive: Boolean(row.is_active),
    createdAt: row.created_at,
    updatedAt: row.updated_at
  };
}

app.get('/', (_, res) => res.redirect('/admin'));
app.get('/admin', (_, res) => res.sendFile(path.join(publicDir, 'admin.html')));
app.get('/tv', (_, res) => res.sendFile(path.join(publicDir, 'tv.html')));

app.get('/api/session', (req, res) => {
  res.json({ authenticated: Boolean(req.session.userId), email: req.session.email || null });
});

app.post('/api/login', (req, res) => {
  const { email, password } = req.body;
  if (!email || !password) return res.status(400).json({ error: 'Informe e-mail e senha.' });

  const user = db.prepare('SELECT * FROM users WHERE email = ?').get(email.trim());
  if (!user || !bcrypt.compareSync(password, user.password_hash)) {
    return res.status(401).json({ error: 'Credenciais inválidas.' });
  }

  req.session.userId = user.id;
  req.session.email = user.email;
  res.json({ ok: true, email: user.email });
});

app.post('/api/logout', (req, res) => {
  req.session.destroy(() => res.json({ ok: true }));
});

app.get('/api/photos', requireAuth, (_, res) => {
  const rows = db.prepare('SELECT * FROM photos ORDER BY display_order ASC, id ASC').all();
  res.json(rows.map(normalizePhoto));
});

app.get('/api/public/photos', (_, res) => {
  const rows = db.prepare('SELECT * FROM photos WHERE is_active = 1 ORDER BY display_order ASC, id ASC').all();
  res.json(rows.map(normalizePhoto));
});

app.post('/api/photos/upload', requireAuth, upload.array('photos', 50), (req, res) => {
  const files = req.files || [];
  if (!files.length) return res.status(400).json({ error: 'Nenhuma foto enviada.' });

  const lastOrderRow = db.prepare('SELECT COALESCE(MAX(display_order), -1) AS maxOrder FROM photos').get();
  let nextOrder = (lastOrderRow?.maxOrder ?? -1) + 1;
  const insert = db.prepare(`
    INSERT INTO photos (title, filename, original_name, display_seconds, display_order, is_active, updated_at)
    VALUES (?, ?, ?, ?, ?, 1, CURRENT_TIMESTAMP)
  `);

  const defaultSeconds = Math.max(5, Math.min(30, Number(req.body.displaySeconds || 5)));

  const transaction = db.transaction(() => {
    for (const file of files) {
      const title = path.parse(file.originalname).name;
      insert.run(title, file.filename, file.originalname, defaultSeconds, nextOrder++);
    }
  });

  transaction();
  res.json({ ok: true, uploaded: files.length });
});

app.put('/api/photos/:id', requireAuth, (req, res) => {
  const id = Number(req.params.id);
  const current = db.prepare('SELECT * FROM photos WHERE id = ?').get(id);
  if (!current) return res.status(404).json({ error: 'Foto não encontrada.' });

  const title = typeof req.body.title === 'string' ? req.body.title.trim() : current.title;
  const displaySeconds = req.body.displaySeconds !== undefined ? Number(req.body.displaySeconds) : current.display_seconds;
  const isActive = req.body.isActive !== undefined ? (req.body.isActive ? 1 : 0) : current.is_active;

  if (!Number.isInteger(displaySeconds) || displaySeconds < 5 || displaySeconds > 30) {
    return res.status(400).json({ error: 'O tempo deve estar entre 5 e 30 segundos.' });
  }

  db.prepare(`
    UPDATE photos
    SET title = ?, display_seconds = ?, is_active = ?, updated_at = CURRENT_TIMESTAMP
    WHERE id = ?
  `).run(title, displaySeconds, isActive, id);

  const updated = db.prepare('SELECT * FROM photos WHERE id = ?').get(id);
  res.json(normalizePhoto(updated));
});

app.put('/api/photos/reorder', requireAuth, (req, res) => {
  const items = Array.isArray(req.body.items) ? req.body.items : [];
  const update = db.prepare('UPDATE photos SET display_order = ?, updated_at = CURRENT_TIMESTAMP WHERE id = ?');

  const transaction = db.transaction(() => {
    items.forEach((item, index) => {
      update.run(index, Number(item.id));
    });
  });

  transaction();
  res.json({ ok: true });
});

app.delete('/api/photos/:id', requireAuth, (req, res) => {
  const id = Number(req.params.id);
  const photo = db.prepare('SELECT * FROM photos WHERE id = ?').get(id);
  if (!photo) return res.status(404).json({ error: 'Foto não encontrada.' });

  db.prepare('DELETE FROM photos WHERE id = ?').run(id);
  const filePath = path.join(uploadsDir, photo.filename);
  if (fs.existsSync(filePath)) fs.unlinkSync(filePath);

  const rows = db.prepare('SELECT id FROM photos ORDER BY display_order ASC, id ASC').all();
  const reorder = db.prepare('UPDATE photos SET display_order = ?, updated_at = CURRENT_TIMESTAMP WHERE id = ?');
  const transaction = db.transaction(() => {
    rows.forEach((row, index) => reorder.run(index, row.id));
  });
  transaction();

  res.json({ ok: true });
});

app.use((err, _, res, __) => {
  console.error(err);
  res.status(400).json({ error: err.message || 'Erro interno.' });
});

app.listen(PORT, () => {
  console.log(`Servidor rodando em ${BASE_URL}`);
  console.log(`Painel: ${BASE_URL}/admin`);
  console.log(`TV: ${BASE_URL}/tv`);
});
