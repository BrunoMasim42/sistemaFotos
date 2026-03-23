const path = require('path');
const fs = require('fs');
const express = require('express');
const cookieParser = require('cookie-parser');
const cors = require('cors');
const rateLimit = require('express-rate-limit');
const { port } = require('./config/env');
require('./scripts/initDb');

const authRoutes = require('./routes/authRoutes');
const screenRoutes = require('./routes/screenRoutes');
const photoRoutes = require('./routes/photoRoutes');

const app = express();
const uploadsDir = path.join(__dirname, '..', 'uploads');
if (!fs.existsSync(uploadsDir)) {
  fs.mkdirSync(uploadsDir, { recursive: true });
}

app.use(cors());
app.use(express.json());
app.use(express.urlencoded({ extended: true }));
app.use(cookieParser());
app.use(rateLimit({ windowMs: 15 * 60 * 1000, max: 500 }));

app.use('/uploads', express.static(uploadsDir));
app.use('/api/auth', authRoutes);
app.use('/api/screens', screenRoutes);
app.use('/api/photos', photoRoutes);

app.use('/admin', express.static(path.join(__dirname, '..', 'public', 'admin')));
app.use('/tv', express.static(path.join(__dirname, '..', 'public', 'player')));
app.get('/', (_, res) => res.redirect('/admin'));
app.get('/health', (_, res) => res.json({ ok: true }));

app.use((err, req, res, _next) => {
  console.error(err);
  return res.status(400).json({ message: err.message || 'Erro interno.' });
});

app.listen(port, () => {
  console.log(`Servidor rodando em http://localhost:${port}`);
  console.log(`Painel admin: http://localhost:${port}/admin`);
  console.log(`Player TV: http://localhost:${port}/tv?slug=recepcao`);
});
