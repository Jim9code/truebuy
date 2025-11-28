const mysql = require('mysql2/promise');
const config = require('./env');

let pool;

function getPool() {
  if (pool) return pool;
  if (!config.dbUrl) {
    console.warn('[db] DATABASE_URL is not configured. Database queries will fail.');
    return null;
  }
  pool = mysql.createPool(config.dbUrl);
  return pool;
}

module.exports = {
  getPool,
};

