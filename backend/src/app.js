const express = require('express');
const cors = require('cors');
const rateLimit = require('express-rate-limit');
const helmet = require('helmet');
const path = require('path');

const env = require('./config/env');
const apiRouter = require('./routes');
const { notFoundHandler, errorHandler } = require('./middleware/errorMiddleware');

const app = express();
app.set('trust proxy', 1);

const allowedOrigins = [
  'http://localhost:5173',
  'http://127.0.0.1:5173',
  ...env.clientUrls
];

app.use(cors({
  origin: (origin, callback) => {
    // Allow requests without origin (mobile apps / curl), localhost, devtunnels, or configured CLIENT_URL(s)
    if (
      !origin ||
      allowedOrigins.includes(origin) ||
      origin.includes('localhost') ||
      origin.includes('127.0.0.1') ||
      origin.endsWith('.devtunnels.ms')
    ) {
      return callback(null, true);
    }
    if (env.clientUrls.length > 0) {
      return callback(new Error(`CORS blocked for origin: ${origin}`));
    }
    return callback(null, true);
  },
  credentials: true
}));

app.use(helmet({ crossOriginResourcePolicy: false }));
app.use(express.json({ limit: '5mb' }));
app.use(express.urlencoded({ extended: true, limit: '5mb' }));

// Apply general API rate limiter in production only so local polling stays responsive
if (env.isProduction) {
  const generalLimiter = rateLimit({
    windowMs: 15 * 60 * 1000,
    max: 1000,
    message: { message: 'Too many requests from this IP, please try again later.' },
    standardHeaders: true,
    legacyHeaders: false
  });
  app.use('/api', generalLimiter);
}

// Serve static uploaded files
app.use('/uploads', express.static(path.join(__dirname, '../uploads')));

// Root health check
app.get('/', (req, res) => {
  res.json({
    success: true,
    message: 'Benefit BBS API is running',
    apiVersions: ['/api/v1', '/api']
  });
});

// Scalable versioned API routes (/api/v1) + backward-compatible /api alias
app.use('/api/v1', apiRouter);
app.use('/api', apiRouter);

// Global 404 & error handlers
app.use(notFoundHandler);
app.use(errorHandler);

module.exports = app;
