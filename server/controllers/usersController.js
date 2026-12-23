import User from '../models/User.js';

export const getUsers = async (_req, res) => {
  const users = await User.find().sort({ createdAt: -1 });
  return res.json({ users });
};
