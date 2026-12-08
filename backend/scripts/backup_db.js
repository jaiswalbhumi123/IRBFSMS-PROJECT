const fs = require('fs');
const path = require('path');
const { spawnSync } = require('child_process');
const mysql = require('mysql2/promise');
const env = require('../src/config/env');

const BACKUPS_DIR = path.join(__dirname, '..', 'backups');
const RETENTION_DAYS = 14;

/**
 * Formats a local Date into YYYY-MM-DD_HH-mm-ss for backup filenames.
 */
const formatTimestamp = (date = new Date()) => {
  const pad = (n) => String(n).padStart(2, '0');
  return [
    date.getFullYear(),
    '-',
    pad(date.getMonth() + 1),
    '-',
    pad(date.getDate()),
    '_',
    pad(date.getHours()),
    '-',
    pad(date.getMinutes()),
    '-',
    pad(date.getSeconds()),
  ].join('');
};

/**
 * Finds mysqldump executable in PATH or standard MySQL Windows install paths.
 */
const resolveMysqldumpPath = () => {
  const pathCheck = spawnSync('mysqldump', ['--version'], {
    encoding: 'utf8',
    windowsHide: true,
  });
  if (pathCheck.status === 0) {
    return 'mysqldump';
  }

  const candidatePaths = [
    'C:\\Program Files\\MySQL\\MySQL Server 8.0\\bin\\mysqldump.exe',
    'C:\\Program Files\\MySQL\\MySQL Server 8.4\\bin\\mysqldump.exe',
  ];

  for (const candidate of candidatePaths) {
    if (fs.existsSync(candidate)) {
      return candidate;
    }
  }

  return null;
};

/**
 * Attempts a native mysqldump export without exposing DB_PASSWORD in process arguments.
 */
const tryMysqldump = (mysqldumpBin, db, outputPath) => {
  if (!mysqldumpBin) return false;

  const args = [
    `--host=${db.host}`,
    `--port=${String(db.port)}`,
    `--user=${db.user}`,
    '--single-transaction',
    '--routines',
    '--triggers',
    db.name,
  ];

  const childEnv = { ...process.env };
  if (db.password) {
    childEnv.MYSQL_PWD = db.password;
  }

  const result = spawnSync(mysqldumpBin, args, {
    env: childEnv,
    encoding: 'utf8',
    maxBuffer: 100 * 1024 * 1024,
    windowsHide: true,
  });

  if (result.status !== 0 || !result.stdout || !result.stdout.includes('CREATE TABLE')) {
    if (result.stderr) {
      console.warn(`mysqldump fallback triggered: ${result.stderr.trim()}`);
    }
    return false;
  }

  fs.writeFileSync(outputPath, result.stdout, 'utf8');
  return true;
};

/**
 * Pure Node.js SQL dump fallback via mysql2 when mysqldump is unavailable.
 */
const dumpWithMysql2 = async (db, outputPath) => {
  const connection = await mysql.createConnection({
    host: db.host,
    port: db.port,
    user: db.user,
    password: db.password,
    database: db.name,
    dateStrings: true,
  });

  try {
    const lines = [
      `-- Benefit BBS SQL Backup (mysql2 fallback)`,
      `-- Database: \`${db.name}\``,
      `-- Generated at: ${new Date().toISOString()}`,
      `SET NAMES utf8mb4;`,
      `SET FOREIGN_KEY_CHECKS = 0;`,
      '',
    ];

    const [tableRows] = await connection.query(
      "SHOW FULL TABLES WHERE Table_type = 'BASE TABLE'"
    );
    const tableNames = tableRows.map((row) => Object.values(row)[0]).sort();

    for (const table of tableNames) {
      const [[createInfo]] = await connection.query(`SHOW CREATE TABLE \`${table}\``);
      const createSql = createInfo['Create Table'];

      lines.push(`DROP TABLE IF EXISTS \`${table}\`;`);
      lines.push(`${createSql};`);

      const [rows] = await connection.query(`SELECT * FROM \`${table}\``);
      if (rows.length > 0) {
        const columns = Object.keys(rows[0]).map((col) => `\`${col}\``).join(', ');
        const valueTuples = rows.map((row) => {
          const vals = Object.values(row).map((val) => connection.escape(val));
          return `(${vals.join(', ')})`;
        });
        lines.push(`INSERT INTO \`${table}\` (${columns}) VALUES\n  ${valueTuples.join(',\n  ')};`);
      }

      lines.push('');
    }

    lines.push('SET FOREIGN_KEY_CHECKS = 1;');
    lines.push('');

    fs.writeFileSync(outputPath, lines.join('\n'), 'utf8');
  } finally {
    await connection.end();
  }
};

/**
 * Deletes .sql backups older than RETENTION_DAYS to keep disk usage bounded.
 */
const pruneOldBackups = () => {
  const cutoffMs = Date.now() - RETENTION_DAYS * 24 * 60 * 60 * 1000;
  const files = fs.readdirSync(BACKUPS_DIR);

  for (const file of files) {
    if (!file.endsWith('.sql')) continue;
    const fullPath = path.join(BACKUPS_DIR, file);
    const stat = fs.statSync(fullPath);
    if (stat.mtimeMs < cutoffMs) {
      fs.unlinkSync(fullPath);
    }
  }
};

const runBackup = async () => {
  fs.mkdirSync(BACKUPS_DIR, { recursive: true });

  const db = env.db;
  const filename = `${db.name}_${formatTimestamp()}.sql`;
  const outputPath = path.join(BACKUPS_DIR, filename);

  const mysqldumpBin = resolveMysqldumpPath();
  let method = 'mysqldump';

  if (!tryMysqldump(mysqldumpBin, db, outputPath)) {
    method = 'mysql2-fallback';
    await dumpWithMysql2(db, outputPath);
  }

  pruneOldBackups();

  const stats = fs.statSync(outputPath);
  if (stats.size === 0) {
    throw new Error(`Generated backup file is empty: ${outputPath}`);
  }

  const sizeKb = (stats.size / 1024).toFixed(2);
  console.log(`Database backup created [${method}]: ${outputPath} (${sizeKb} KB)`);
};

runBackup().catch((err) => {
  console.error('Database backup failed:', err.message || err.code || String(err));
  process.exit(1);
});
