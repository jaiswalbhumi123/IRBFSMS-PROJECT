const env = require('./config/env');
const app = require('./app');
const pool = require('./config/db');

(async () => {
  try {
    const conn = await pool.getConnection();
    console.log('✅ MySQL connected');
    conn.release();
    app.listen(env.port, () => {
      console.log(`🚀 Server running on port ${env.port} (${env.nodeEnv})`);
    });
  } catch (err) {
    console.error('❌ DB connection failed:', err.message);
    process.exit(1);
  }
})();
