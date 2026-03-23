require('dotenv').config();

module.exports = {
  port: Number(process.env.PORT || 3000),
  jwtSecret: process.env.JWT_SECRET || 'dev_secret_change_me',
  adminEmail: process.env.ADMIN_EMAIL || 'admin@local.test',
  adminPassword: process.env.ADMIN_PASSWORD || '123456',
  tvRefreshSeconds: Math.max(5, Number(process.env.TV_REFRESH_SECONDS || 15))
};
