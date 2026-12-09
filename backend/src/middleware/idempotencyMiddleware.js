const DEFAULT_TTL_MS = 5 * 60 * 1000; // 5 minutes
const completedStore = new Map();
const inFlightKeys = new Set();

const cleanupExpired = () => {
  const now = Date.now();
  for (const [key, entry] of completedStore.entries()) {
    if (entry.expiresAt <= now) {
      completedStore.delete(key);
    }
  }
};

/**
 * Prevents duplicate writes when a client retries with the same `Idempotency-Key` header.
 */
const idempotencyGuard = (ttlMs = DEFAULT_TTL_MS) => (req, res, next) => {
  const rawKey = req.headers['idempotency-key'];
  if (!rawKey || typeof rawKey !== 'string' || !rawKey.trim()) {
    return next();
  }

  cleanupExpired();

  const actor = req.user ? `${req.user.role || 'user'}:${req.user.id}` : req.ip;
  const cacheKey = `${actor}:${req.method}:${req.originalUrl}:${rawKey.trim()}`;

  const cached = completedStore.get(cacheKey);
  if (cached && cached.expiresAt > Date.now()) {
    return res.status(cached.statusCode).json(cached.body);
  }

  if (inFlightKeys.has(cacheKey)) {
    return res.status(409).json({ message: 'Duplicate request is already being processed' });
  }

  inFlightKeys.add(cacheKey);

  const originalJson = res.json.bind(res);
  res.json = (body) => {
    if (res.statusCode >= 200 && res.statusCode < 300) {
      completedStore.set(cacheKey, {
        statusCode: res.statusCode,
        body,
        expiresAt: Date.now() + ttlMs,
      });
    }
    return originalJson(body);
  };

  res.on('close', () => inFlightKeys.delete(cacheKey));
  res.on('finish', () => inFlightKeys.delete(cacheKey));

  next();
};

module.exports = { idempotencyGuard };