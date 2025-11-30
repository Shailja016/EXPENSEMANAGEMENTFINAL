const pool = require('../config/database');

const logActivity = async (activity, userId, expenseId = null, details = null, ipAddress = null) => {
  try {
    await pool.execute(
      'INSERT INTO logs (activity, user_id, expense_id, details, ip_address) VALUES (?, ?, ?, ?, ?)',
      [activity, userId, expenseId, details ? JSON.stringify(details) : null, ipAddress]
    );
  } catch (error) {
    console.error('Error logging activity:', error);
  }
};

module.exports = { logActivity };

