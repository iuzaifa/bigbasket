const nodemailer = require('nodemailer');
const config = require('../config');
const { MESSAGES } = require('../constants');

let transporter;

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

const sendEmail = async ({ user, token, path, subject, text }) => {
  const link = `${config.clientUrl.replace(/\/$/, '')}/${path}/${encodeURIComponent(token)}`;
  const transport = getTransporter();
  if (!transport) {
    if (config.env === 'development') {
      console.info(`${subject} for ${user.email}: ${link}`);
      return;
    }
    throw new Error(MESSAGES.SMTP_CONFIG_REQUIRED);
  }

  await transport.sendMail({
    from: config.smtp.from || config.smtp.user,
    to: user.email,
    subject,
    text: `${text}\n\n${link}`,
  });
};

module.exports = {
  sendVerificationEmail: (user, token) =>
    sendEmail({
      user,
      token,
      path: 'verify-email',
      subject: MESSAGES.EMAIL_VERIFY_SUBJECT,
      text: MESSAGES.EMAIL_VERIFY_TEXT,
    }),
  sendPasswordResetEmail: (user, token) =>
    sendEmail({
      user,
      token,
      path: 'reset-password',
      subject: MESSAGES.PASSWORD_RESET_SUBJECT,
      text: MESSAGES.PASSWORD_RESET_TEXT,
    }),
};
