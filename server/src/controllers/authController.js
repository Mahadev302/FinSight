import bcrypt from 'bcrypt';
import { validationResult } from 'express-validator';
import User from '../models/User.js';
import { createToken } from '../utils/auth.js';

function validationError(req, res) {
  const errors = validationResult(req);
  if (!errors.isEmpty()) {
    res.status(400).json({ ok: false, message: 'Validation failed', errors: errors.array() });
    return true;
  }
  return false;
}

function publicUser(user) {
  return { id: user._id, name: user.name, email: user.email, createdAt: user.createdAt };
}

export async function register(req, res, next) {
  try {
    if (validationError(req, res)) return;
    const { name, email, password } = req.body;
    const existing = await User.findOne({ email });
    if (existing) return res.status(409).json({ ok: false, message: 'An account with that email already exists' });
    const user = await User.create({ name, email, password: await bcrypt.hash(password, 12) });
    return res.status(201).json({ ok: true, token: createToken(user._id.toString()), user: publicUser(user) });
  } catch (error) { return next(error); }
}

export async function login(req, res, next) {
  try {
    if (validationError(req, res)) return;
    const { email, password } = req.body;
    const user = await User.findOne({ email }).select('+password');
    if (!user || !(await bcrypt.compare(password, user.password))) {
      return res.status(401).json({ ok: false, message: 'Invalid email or password' });
    }
    return res.json({ ok: true, token: createToken(user._id.toString()), user: publicUser(user) });
  } catch (error) { return next(error); }
}

export async function me(req, res, next) {
  try {
    const user = await User.findById(req.user.userId);
    if (!user) return res.status(404).json({ ok: false, message: 'User not found' });
    return res.json({ ok: true, user: publicUser(user) });
  } catch (error) { return next(error); }
}
