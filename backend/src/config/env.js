const path = require('path');
const dotenv = require('dotenv');

// Load backend/.env explicitly regardless of current working directory
dotenv.config({ path: path.join(__dirname, '../../.env') });
dotenv.config();

const parseClientUrls = (raw = '') =>
  raw
    .split(',')
    .map((url) => url.trim())
    .filter(Boolean);

const env = {
  port: Number(process.env.PORT) || 5000,
  nodeEnv: process.env.NODE_ENV || 'development',
  isProduction: process.env.NODE_ENV === 'production',
  clientUrls: parseClientUrls(process.env.CLIENT_URL || ''),
  jwtSecret: process.env.JWT_SECRET || '',
  jwtExpiresIn: process.env.JWT_EXPIRES_IN || '1d',
  db: {
    host: process.env.DB_HOST || 'localhost',
    port: Number(process.env.DB_PORT) || 3306,
    user: process.env.DB_USER || 'root',
    password: process.env.DB_PASSWORD || '',
    name: process.env.DB_NAME || 'benefit_bbs'
  },
  email: {
    user: process.env.EMAIL_USER || '',
    pass: process.env.EMAIL_PASS || ''
  }
};

if (!env.jwtSecret) {
  console.warn('⚠️ Warning: JWT_SECRET is not set in backend/.env. Falling back to temporary dev secret.');
  env.jwtSecret = 'dev_fallback_secret_change_in_production';
}

module.exports = env;
