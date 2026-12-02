const { Pool } = require('pg');
require('dotenv').config();

const pool = new Pool({
  host: process.env.PGHOST || 'localhost',
  port: Number(process.env.PGPORT || 5432),
  database: process.env.PGDATABASE || 'smart_plant_pot',
  user: process.env.PGUSER || 'postgres',
  password: process.env.PGPASSWORD || 'postgres',
});

let dbConnected = false;

async function initDatabase() {
  try {
    await pool.query('SELECT 1');
    await pool.query(`
      CREATE TABLE IF NOT EXISTS users (
        id SERIAL PRIMARY KEY,
        full_name VARCHAR(120) NOT NULL,
        email VARCHAR(150) UNIQUE NOT NULL,
        phone VARCHAR(20) NOT NULL,
        username VARCHAR(60) UNIQUE NOT NULL,
        password_hash VARCHAR(255) NOT NULL,
        created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
      );
    `);
    dbConnected = true;
    console.log('[PostgreSQL] Kết nối thành công & đã sẵn sàng bảng users!');
  } catch (err) {
    dbConnected = false;
    console.error('[PostgreSQL] Không thể kết nối Database:', err.message);
    console.error('[PostgreSQL] Hãy kiểm tra PostgreSQL đã chạy và tạo database trong file .env chưa.');
  }
}

function isDbConnected() {
  return dbConnected;
}

module.exports = {
  pool,
  initDatabase,
  isDbConnected,
};
