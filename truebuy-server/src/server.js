const express = require('express');
const cors = require('cors');
require('dotenv').config();

const config = require('./config/env');
const db = require('../models');
const authRoutes = require('./routes/auth');
const checkRoutes = require('./routes/check');
const historyRoutes = require('./routes/history');

const app = express();

app.use(cors());
app.use(express.json({ limit: '50mb' })); // Increased for large image uploads

// Request logging middleware
app.use((req, res, next) => {
  const contentLength = req.get('content-length');
  const sizeInfo = contentLength ? ` (${(parseInt(contentLength) / 1024 / 1024).toFixed(2)}MB)` : '';
  console.log(`[${new Date().toISOString()}] ${req.method} ${req.path}${sizeInfo}`);
  next();
});

app.get('/', (_, res) => {
  res.json({ status: 'ok', message: 'TrueBuy API' });
});

// Mount all routes under /api prefix to match frontend
app.use('/api/auth', authRoutes);
app.use('/api/check', checkRoutes);
app.use('/api/history', historyRoutes);

app.use((err, req, res, next) => {
  console.error('[unhandled]', err);
  res.status(500).json({ message: 'Internal server error' });
});

db.sequelize
  .authenticate()
  .then(() => {
    console.log('[db] Connection established');
    return db.sequelize.sync();
  })
  .catch((err) => {
    console.warn('[db] Unable to connect to database', err.message);
  })
  .finally(() => {
    app.listen(config.port, '0.0.0.0', () => {
      console.log(`TrueBuy server listening on port ${config.port}`);
      console.log(`Server accessible at http://192.168.1.239:${config.port}`);
    });
  });
