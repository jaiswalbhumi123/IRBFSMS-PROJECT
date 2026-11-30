const bcrypt = require('bcryptjs');

/**
 * Generates a bcrypt password hash for CLI / DB seeding usage.
 * Usage: node scripts/hash.js [plainPassword]
 */
const password = process.argv[2] || 'emp123';
const hash = bcrypt.hashSync(password, 10);
console.log('Generated bcrypt hash:', hash);
