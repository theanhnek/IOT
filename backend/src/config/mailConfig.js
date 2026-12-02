const nodemailer = require('nodemailer');
require('dotenv').config();

const mailUser = process.env.MAIL_USER || '';
const mailPass = process.env.MAIL_PASS || '';

const isMailConfigured =
  Boolean(mailUser) &&
  Boolean(mailPass) &&
  !mailUser.includes('your_email') &&
  !mailPass.includes('your_gmail_app_password') &&
  !mailPass.includes('your_app_password');

const transporter = nodemailer.createTransport({
  host: process.env.MAIL_HOST || 'smtp.gmail.com',
  port: Number(process.env.MAIL_PORT || 587),
  secure: Number(process.env.MAIL_PORT) === 465,
  auth: {
    user: mailUser,
    pass: mailPass,
  },
});

module.exports = {
  transporter,
  mailUser,
  isMailConfigured,
  ALERT_EMAIL: process.env.ALERT_EMAIL || '',
  MOISTURE_ALERT_THRESHOLD: Number(process.env.MOISTURE_ALERT_THRESHOLD || 35),
  EMAIL_ALERT_COOLDOWN_MS: Number(process.env.EMAIL_ALERT_COOLDOWN_MINUTES || 5) * 60 * 1000,
};
