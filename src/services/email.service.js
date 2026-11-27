const nodemailer = require('nodemailer');
const config = require('../config');
const { MESSAGES } = require('../constants');

let transporter;

// Lazily create the shared SMTP transport, or return null when SMTP is not configured.
const getTransporter = () => {
  const { host, port, user, pass } = config.smtp;
  if (!host || !user || !pass) return null;
  if (!transporter) {
    transporter = nodemailer.createTransport({
      host,
      port,
      secure: port === 465,
      auth: { user, pass },
    });
  }
  return transporter;
};

// Send a token link by email, logging it only in development when SMTP is unavailable.
const sendEmail = async ({ user, recipient = user.email, token, path, subject, text }) => {
  const link = `${config.clientUrl.replace(/\/$/, '')}/${path}/${encodeURIComponent(token)}`;
  const transport = getTransporter();
  if (!transport) {
    if (config.env === 'development') {
      console.info(`${subject} for ${recipient}: ${link}`);
      return;
    }
    throw new Error(MESSAGES.SMTP_CONFIG_REQUIRED);
  }

  await transport.sendMail({
    from: config.smtp.from || config.smtp.user,
    to: recipient,
    subject,
    text: `${text}\n\n${link}`,
  });
};

module.exports = {
  // Deliver an account email-verification link to its current or pending email address.
  sendVerificationEmail: (user, token, recipient = user.email) =>
    sendEmail({
      user,
      recipient,
      token,
      path: 'verify-email',
      subject: MESSAGES.EMAIL_VERIFY_SUBJECT,
      text: MESSAGES.EMAIL_VERIFY_TEXT,
    }),
  // Deliver a password-reset link.
  sendPasswordResetEmail: (user, token) =>
    sendEmail({
      user,
      token,
      path: 'reset-password',
      subject: MESSAGES.PASSWORD_RESET_SUBJECT,
      text: MESSAGES.PASSWORD_RESET_TEXT,
    }),
};
