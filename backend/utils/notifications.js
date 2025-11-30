const pool = require('../config/database');
const nodemailer = require('nodemailer');

// Email transporter setup
const transporter = nodemailer.createTransport({
  host: process.env.EMAIL_HOST,
  port: process.env.EMAIL_PORT,
  secure: false,
  auth: {
    user: process.env.EMAIL_USER,
    pass: process.env.EMAIL_PASS
  }
});

const createNotification = async (userId, type, message, expenseId = null) => {
  try {
    await pool.execute(
      'INSERT INTO notifications (user_id, expense_id, type, message) VALUES (?, ?, ?, ?)',
      [userId, expenseId, type, message]
    );
  } catch (error) {
    console.error('Error creating notification:', error);
  }
};

const sendEmailNotification = async (email, subject, message) => {
  try {
    if (!process.env.EMAIL_USER || !process.env.EMAIL_PASS) {
      console.log('Email not configured, skipping email notification');
      return;
    }

    await transporter.sendMail({
      from: process.env.EMAIL_FROM || process.env.EMAIL_USER,
      to: email,
      subject: subject,
      html: message
    });
  } catch (error) {
    console.error('Error sending email:', error);
  }
};

const notifyUser = async (userId, type, subject, message, expenseId = null) => {
  // Create in-app notification
  await createNotification(userId, type, message, expenseId);

  // Get user email
  const pool = require('../config/database');
  const [users] = await pool.execute('SELECT email FROM users WHERE id = ?', [userId]);
  
  if (users.length > 0) {
    // Send email notification
    await sendEmailNotification(users[0].email, subject, message);
  }
};

module.exports = { createNotification, sendEmailNotification, notifyUser };

