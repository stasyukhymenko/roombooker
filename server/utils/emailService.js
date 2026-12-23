import nodemailer from 'nodemailer';
import {
  bookingCreatedTemplate,
  bookingStatusTemplate,
  emailVerificationTemplate,
  managerBookingRequestTemplate,
  passwordResetTemplate,
} from './emailTemplates.js';

const clientUrl = (process.env.CLIENT_URL || 'http://localhost:5173').replace(/\/+$/, '');

const isEmailConfigured = () => {
  return Boolean(process.env.EMAIL_HOST && process.env.EMAIL_USER && process.env.EMAIL_PASS);
};

const getEmailPassword = () => {
  const password = process.env.EMAIL_PASS || '';

  if (process.env.EMAIL_HOST === 'smtp.gmail.com') {
    return password.replace(/\s+/g, '');
  }

  return password;
};

const getTransporter = () => {
  if (!isEmailConfigured()) {
    return null;
  }

  return nodemailer.createTransport({
    host: process.env.EMAIL_HOST,
    port: Number(process.env.EMAIL_PORT || 587),
    secure: process.env.EMAIL_SECURE === 'true',
    auth: {
      user: process.env.EMAIL_USER,
      pass: getEmailPassword(),
    },
  });
};

const getFromAddress = () => {
  const fromName = process.env.EMAIL_FROM_NAME || 'RoomBooker';
  const fromEmail = process.env.EMAIL_FROM || process.env.EMAIL_USER;

  return `${fromName} <${fromEmail}>`;
};

export const buildClientLink = (path, token) => {
  return `${clientUrl}/#${path}?token=${encodeURIComponent(token)}`;
};

export const sendEmail = async ({ to, subject, html, text, devLink = '' }) => {
  const transporter = getTransporter();

  if (!transporter) {
    console.info(`Email is not configured. Would send "${subject}" to ${to}.`);

    if (devLink) {
      console.info(`Development email link: ${devLink}`);
    }

    return { sent: false };
  }

  try {
    await transporter.sendMail({
      from: getFromAddress(),
      to,
      subject,
      html,
      text,
    });

    return { sent: true };
  } catch (error) {
    console.warn(`Failed to send email "${subject}" to ${to}:`, error.message);

    if (devLink) {
      console.info(`Development email link: ${devLink}`);
    }

    return { sent: false, error: error.message };
  }
};

export const sendEmailVerification = async (user, token) => {
  const verifyUrl = buildClientLink('/verify-email', token);
  const email = emailVerificationTemplate({ name: user.name, verifyUrl });

  return sendEmail({
    to: user.email,
    ...email,
    devLink: verifyUrl,
  });
};

export const sendPasswordReset = async (user, token) => {
  const resetUrl = buildClientLink('/reset-password', token);
  const email = passwordResetTemplate({ name: user.name, resetUrl });

  return sendEmail({
    to: user.email,
    ...email,
    devLink: resetUrl,
  });
};

export const sendBookingCreated = async ({ user, booking, room }) => {
  const email = bookingCreatedTemplate({
    name: user.name,
    roomName: room.name,
    startTime: booking.startTime,
    endTime: booking.endTime,
  });

  return sendEmail({
    to: user.email,
    ...email,
  });
};

export const sendManagerBookingRequest = async ({ manager, requester, booking, room }) => {
  const panelUrl = `${clientUrl}/#/admin/bookings`;
  const email = managerBookingRequestTemplate({
    managerName: manager.name,
    requesterName: requester.name,
    roomName: room.name,
    startTime: booking.startTime,
    endTime: booking.endTime,
    comment: booking.comment,
    panelUrl,
  });

  return sendEmail({
    to: manager.email,
    ...email,
  });
};

export const sendBookingStatusEmail = async ({ user, booking, room }) => {
  const email = bookingStatusTemplate({
    name: user.name,
    roomName: room?.name || booking.roomNameSnapshot || 'Кімната',
    status: booking.status,
    startTime: booking.startTime,
    endTime: booking.endTime,
    contactInfo: room?.bookingContactInfo || '',
    cancellationReason: booking.cancellationReason || '',
  });

  return sendEmail({
    to: user.email,
    ...email,
  });
};
