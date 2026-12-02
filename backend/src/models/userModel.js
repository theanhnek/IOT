const { pool } = require('../config/dbConfig');

async function createUser({ fullName, email, phone, username, passwordHash }) {
  const query = `
    INSERT INTO users (full_name, email, phone, username, password_hash)
    VALUES ($1, $2, $3, $4, $5)
    RETURNING id, full_name, email, phone, username, created_at;
  `;
  const values = [fullName, email, phone, username, passwordHash];
  const { rows } = await pool.query(query, values);
  return rows[0];
}

async function findByUsername(username) {
  const { rows } = await pool.query('SELECT * FROM users WHERE username = $1 LIMIT 1;', [username]);
  return rows[0] || null;
}

async function findByEmail(email) {
  const { rows } = await pool.query('SELECT * FROM users WHERE email = $1 LIMIT 1;', [email]);
  return rows[0] || null;
}

async function findById(id) {
  const { rows } = await pool.query(
    'SELECT id, full_name, email, phone, username, created_at FROM users WHERE id = $1 LIMIT 1;',
    [id]
  );
  return rows[0] || null;
}

async function updatePasswordByEmail(email, passwordHash) {
  const { rows } = await pool.query(
    'UPDATE users SET password_hash = $1 WHERE email = $2 RETURNING id, full_name, email, username;',
    [passwordHash, email]
  );
  return rows[0] || null;
}

async function getLatestUserEmail() {
  const { rows } = await pool.query('SELECT email FROM users ORDER BY id DESC LIMIT 1;');
  return rows[0]?.email || null;
}

module.exports = {
  createUser,
  findByUsername,
  findByEmail,
  findById,
  updatePasswordByEmail,
  getLatestUserEmail,
};
