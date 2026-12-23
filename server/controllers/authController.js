import bcrypt from 'bcrypt';
import crypto from 'crypto';
import Booking from '../models/Booking.js';
import User from '../models/User.js';
import { sendEmailVerification, sendPasswordReset } from '../utils/emailService.js';
import generateToken from '../utils/generateToken.js';

const emailPattern = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
const minPasswordLength = 8;
const primaryAdminEmail = (process.env.ADMIN_EMAIL || 'admin@roombooker.local').toLowerCase();
const emailVerificationTtlMs = 24 * 60 * 60 * 1000;
const passwordResetTtlMs = 60 * 60 * 1000;

const isPrimaryAdmin = (user) => {
  return user.role === 'admin' && user.email.toLowerCase() === primaryAdminEmail;
};

const publicUser = (user) => ({
  id: user._id,
  name: user.name,
  email: user.email,
  role: user.role,
  isEmailVerified: user.isEmailVerified !== false,
  isPrimaryAdmin: isPrimaryAdmin(user),
  createdAt: user.createdAt,
});

const validatePassword = (password) => {
  if (!password || password.length < minPasswordLength) {
    return 'Password must contain at least 8 characters';
  }

  return null;
};

const createRawToken = () => crypto.randomBytes(32).toString('hex');

const hashToken = (token) => {
  return crypto.createHash('sha256').update(token).digest('hex');
};

const setEmailVerificationToken = (user) => {
  const token = createRawToken();

  user.emailVerificationTokenHash = hashToken(token);
  user.emailVerificationExpiresAt = new Date(Date.now() + emailVerificationTtlMs);

  return token;
};

const setPasswordResetToken = (user) => {
  const token = createRawToken();

  user.passwordResetTokenHash = hashToken(token);
  user.passwordResetExpiresAt = new Date(Date.now() + passwordResetTtlMs);

  return token;
};

const clearEmailVerificationToken = (user) => {
  user.emailVerificationTokenHash = '';
  user.emailVerificationExpiresAt = null;
};

const clearPasswordResetToken = (user) => {
  user.passwordResetTokenHash = '';
  user.passwordResetExpiresAt = null;
};

export const register = async (req, res) => {
  const { name, email, password, confirmPassword } = req.body;

  if (!name || !email || !password || !confirmPassword) {
    return res.status(400).json({
      message: 'Name, email, password, and password confirmation are required',
    });
  }

  if (!emailPattern.test(email)) {
    return res.status(400).json({ message: 'Please enter a valid email address' });
  }

  if (password !== confirmPassword) {
    return res.status(400).json({ message: 'Passwords do not match' });
  }

  const passwordError = validatePassword(password);

  if (passwordError) {
    return res.status(400).json({ message: passwordError });
  }

  const existingUser = await User.findOne({ email: email.toLowerCase() });

  if (existingUser) {
    return res.status(409).json({ message: 'A user with this email already exists' });
  }

  const passwordHash = await bcrypt.hash(password, 10);
  const user = new User({
    name,
    email: email.toLowerCase(),
    passwordHash,
    role: 'user',
    isEmailVerified: false,
  });
  const verificationToken = setEmailVerificationToken(user);

  await user.save();
  await sendEmailVerification(user, verificationToken);

  return res.status(201).json({
    message: 'Registration successful. Please verify your email before logging in.',
    user: publicUser(user),
  });
};

export const login = async (req, res) => {
  const { email, password } = req.body;

  if (!email || !password) {
    return res.status(400).json({ message: 'Email and password are required' });
  }

  const user = await User.findOne({ email: email.toLowerCase() }).select('+passwordHash');

  if (!user) {
    return res.status(401).json({ message: 'Invalid email or password' });
  }

  const passwordsMatch = await bcrypt.compare(password, user.passwordHash);

  if (!passwordsMatch) {
    return res.status(401).json({ message: 'Invalid email or password' });
  }

  if (user.isEmailVerified === false) {
    return res.status(403).json({ message: 'Email is not verified' });
  }

  return res.json({
    user: publicUser(user),
    token: generateToken(user),
  });
};

export const me = async (req, res) => {
  return res.json({ user: publicUser(req.user) });
};

export const updateProfile = async (req, res) => {
  const { name, email } = req.body;

  if (!name || !email) {
    return res.status(400).json({ message: 'Name and email are required' });
  }

  if (!emailPattern.test(email)) {
    return res.status(400).json({ message: 'Please enter a valid email address' });
  }

  const existingUser = await User.findOne({
    email: email.toLowerCase(),
    _id: { $ne: req.user._id },
  });

  if (existingUser) {
    return res.status(409).json({ message: 'A user with this email already exists' });
  }

  const nextEmail = email.toLowerCase();
  const emailChanged = req.user.email !== nextEmail;

  req.user.name = name;
  req.user.email = nextEmail;

  let verificationToken = '';

  if (emailChanged) {
    req.user.isEmailVerified = false;
    verificationToken = setEmailVerificationToken(req.user);
  }

  await req.user.save();

  if (verificationToken) {
    await sendEmailVerification(req.user, verificationToken);
  }

  return res.json({ user: publicUser(req.user) });
};

export const changePassword = async (req, res) => {
  const { currentPassword, newPassword, confirmPassword } = req.body;

  if (!currentPassword || !newPassword || !confirmPassword) {
    return res.status(400).json({
      message: 'Current password, new password, and confirmation are required',
    });
  }

  if (newPassword !== confirmPassword) {
    return res.status(400).json({ message: 'Passwords do not match' });
  }

  const passwordError = validatePassword(newPassword);

  if (passwordError) {
    return res.status(400).json({ message: passwordError });
  }

  const user = await User.findById(req.user._id).select('+passwordHash');
  const passwordsMatch = await bcrypt.compare(currentPassword, user.passwordHash);

  if (!passwordsMatch) {
    return res.status(401).json({ message: 'Current password is incorrect' });
  }

  user.passwordHash = await bcrypt.hash(newPassword, 10);
  await user.save();

  return res.json({ message: 'Password changed successfully' });
};

export const verifyEmail = async (req, res) => {
  const { token } = req.body;

  if (!token) {
    return res.status(400).json({ message: 'Email verification token is required' });
  }

  const user = await User.findOne({
    emailVerificationTokenHash: hashToken(token),
    emailVerificationExpiresAt: { $gt: new Date() },
  }).select('+emailVerificationTokenHash +emailVerificationExpiresAt');

  if (!user) {
    return res.status(400).json({ message: 'Email verification link is invalid or expired' });
  }

  user.isEmailVerified = true;
  clearEmailVerificationToken(user);
  await user.save();

  return res.json({ message: 'Email verified successfully' });
};

export const resendVerification = async (req, res) => {
  const { email } = req.body;

  if (!email) {
    return res.status(400).json({ message: 'Email is required' });
  }

  const user = await User.findOne({ email: email.toLowerCase() }).select(
    '+emailVerificationTokenHash +emailVerificationExpiresAt',
  );

  if (user && user.isEmailVerified === false) {
    const verificationToken = setEmailVerificationToken(user);
    await user.save();
    await sendEmailVerification(user, verificationToken);
  }

  return res.json({ message: 'If this email exists, a verification email has been sent.' });
};

export const forgotPassword = async (req, res) => {
  const { email } = req.body;

  if (!email) {
    return res.status(400).json({ message: 'Email is required' });
  }

  const user = await User.findOne({ email: email.toLowerCase() }).select(
    '+passwordResetTokenHash +passwordResetExpiresAt',
  );

  if (user) {
    const resetToken = setPasswordResetToken(user);
    await user.save();
    await sendPasswordReset(user, resetToken);
  }

  return res.json({ message: 'If this email exists, a password reset email has been sent.' });
};

export const resetPassword = async (req, res) => {
  const { token, password, confirmPassword } = req.body;

  if (!token || !password || !confirmPassword) {
    return res.status(400).json({
      message: 'Password reset token, password, and confirmation are required',
    });
  }

  if (password !== confirmPassword) {
    return res.status(400).json({ message: 'Passwords do not match' });
  }

  const passwordError = validatePassword(password);

  if (passwordError) {
    return res.status(400).json({ message: passwordError });
  }

  const user = await User.findOne({
    passwordResetTokenHash: hashToken(token),
    passwordResetExpiresAt: { $gt: new Date() },
  }).select('+passwordHash +passwordResetTokenHash +passwordResetExpiresAt');

  if (!user) {
    return res.status(400).json({ message: 'Password reset link is invalid or expired' });
  }

  user.passwordHash = await bcrypt.hash(password, 10);
  user.isEmailVerified = true;
  clearPasswordResetToken(user);
  clearEmailVerificationToken(user);
  await user.save();

  return res.json({ message: 'Password reset successfully' });
};

export const deleteProfile = async (req, res) => {
  if (isPrimaryAdmin(req.user)) {
    return res.status(403).json({ message: 'Primary administrator account cannot be deleted' });
  }

  await Booking.deleteMany({ userId: req.user._id });
  await User.deleteOne({ _id: req.user._id });

  return res.json({ message: 'Profile deleted successfully' });
};
