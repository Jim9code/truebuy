const bcrypt = require('bcrypt');
const jwt = require('jsonwebtoken');
const config = require('../config/env');
const { User } = require('../../models');

const SALT_ROUNDS = 10;

function generateToken(user) {
  return jwt.sign({ id: user.id, email: user.email, name: user.name }, config.jwtSecret, {
    expiresIn: '7d',
  });
}

exports.register = async (req, res) => {
  console.log('[register] Request received:', { email: req.body.email, hasPassword: !!req.body.password });
  const { email, password, name } = req.body;
  if (!email || !password) {
    console.log('[register] Missing email or password');
    return res.status(400).json({ message: 'Email and password are required' });
  }

  try {
    console.log('[register] Checking for existing user...');
    const existing = await User.findOne({ where: { email } });
    if (existing) {
      console.log('[register] Email already exists');
      return res.status(409).json({ message: 'Email already registered' });
    }

    console.log('[register] Hashing password...');
    const passwordHash = await bcrypt.hash(password, SALT_ROUNDS);
    console.log('[register] Creating user...');
    const user = await User.create({ email, passwordHash, name, provider: 'password' });
    console.log('[register] User created, generating token...');
    const token = generateToken(user);
    console.log('[register] Registration successful');
    return res.status(201).json({ token, user: { id: user.id, email: user.email, name: user.name } });
  } catch (error) {
    console.error('[register] Error:', error);
    res.status(500).json({ message: 'Registration failed', error: error.message });
  }
};

exports.login = async (req, res) => {
  const { email, password } = req.body;
  if (!email || !password) {
    return res.status(400).json({ message: 'Email and password are required' });
  }

  try {
    const user = await User.findOne({ where: { email } });
    if (!user || !user.passwordHash) {
      return res.status(401).json({ message: 'Invalid credentials' });
    }

    const isValid = await bcrypt.compare(password, user.passwordHash);
    if (!isValid) {
      return res.status(401).json({ message: 'Invalid credentials' });
    }

    const token = generateToken(user);
    return res.json({ token, user: { id: user.id, email: user.email, name: user.name } });
  } catch (error) {
    console.error('[login]', error);
    res.status(500).json({ message: 'Login failed', error: error.message });
  }
};

exports.googleAuth = async (req, res) => {
  const { email, name } = req.body;
  if (!email) {
    return res.status(400).json({ message: 'Email is required' });
  }

  try {
    const [user] = await User.findOrCreate({
      where: { email },
      defaults: { email, name, provider: 'google' },
    });
    const token = generateToken(user);
    res.json({ token, user: { id: user.id, email: user.email, name: user.name } });
  } catch (error) {
    console.error('[googleAuth]', error);
    res.status(500).json({ message: 'Google auth failed', error: error.message });
  }
};

exports.getMe = async (req, res) => {
  try {
    const user = await User.findByPk(req.user.id, {
      attributes: ['id', 'email', 'name'],
    });
    if (!user) {
      return res.status(404).json({ message: 'User not found' });
    }
    res.json({ user: { id: user.id, email: user.email, name: user.name } });
  } catch (error) {
    console.error('[getMe]', error);
    res.status(500).json({ message: 'Failed to get user', error: error.message });
  }
};

