const pool = require('../config/db');
const { broadcastEvent } = require('./realtime');

/**
 * Safely coerces a value to a bounded string (or null) for VARCHAR columns.
 */
const toBoundedString = (value, maxLength) => {
  if (value === undefined || value === null) return null;
  const str = typeof value === 'string' ? value : JSON.stringify(value);
  return str.length > maxLength ? str.slice(0, maxLength) : str;
};

/**
 * Inserts an entry into `audit_logs`. Failures are logged and swallowed so
 * primary business workflows never fail solely because of audit logging.
 */
const logAudit = async ({
  userId = null,
  action,
  entityType,
  entityId = null,
  oldValue = null,
  newValue = null,
  details = null,
}) => {
  if (!action || !entityType) return null;

  try {
    const parsedEntityId = entityId !== null && entityId !== undefined && entityId !== ''
      ? Number.parseInt(entityId, 10)
      : null;

    const [result] = await pool.query(
      `INSERT INTO audit_logs
       (user_id, action, entity_type, entity_id, old_value, new_value, details)
       VALUES (?, ?, ?, ?, ?, ?, ?)`,
      [
        userId || null,
        toBoundedString(action, 100),
        toBoundedString(entityType, 50),
        Number.isNaN(parsedEntityId) ? null : parsedEntityId,
        toBoundedString(oldValue, 255),
        toBoundedString(newValue, 255),
        details === undefined || details === null
          ? null
          : (typeof details === 'string' ? details : JSON.stringify(details)),
      ]
    );

    return result.insertId;
  } catch (err) {
    console.error('auditLogger.logAudit error:', err.message);
    return null;
  }
};

/**
 * Inserts an in-app notification into `notifications` and broadcasts an SSE event.
 */
const createNotification = async ({
  userId,
  title,
  message,
  type = 'info',
}) => {
  const parsedUserId = Number.parseInt(userId, 10);
  if (!parsedUserId || Number.isNaN(parsedUserId) || !title || !message) {
    return null;
  }

  try {
    const boundedTitle = toBoundedString(title, 150);
    const boundedType = toBoundedString(type, 50) || 'info';

    const [result] = await pool.query(
      `INSERT INTO notifications (user_id, title, message, type)
       VALUES (?, ?, ?, ?)`,
      [parsedUserId, boundedTitle, String(message), boundedType]
    );

    broadcastEvent('NOTIFICATION_CREATED', {
      id: result.insertId,
      userId: parsedUserId,
      title: boundedTitle,
      message: String(message),
      type: boundedType,
    });

    return result.insertId;
  } catch (err) {
    console.error('auditLogger.createNotification error:', err.message);
    return null;
  }
};

module.exports = {
  logAudit,
  createNotification,
};
