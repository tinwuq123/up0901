const path = require('path');
const sqlite3 = require('sqlite3').verbose();
const dbPath = path.join(__dirname, '../../bookniga.db');
const db = new sqlite3.Database(dbPath);

db.serialize(() => {
  db.run(`
    CREATE TABLE IF NOT EXISTS users (
      id TEXT PRIMARY KEY,
      name TEXT NOT NULL,
      email TEXT UNIQUE NOT NULL,
      password TEXT NOT NULL,
      phone TEXT DEFAULT '',
      address TEXT DEFAULT '',
      role TEXT DEFAULT 'user',
      registeredAt TEXT
    )
  `);

  db.run(`
    CREATE TABLE IF NOT EXISTS books (
      id TEXT PRIMARY KEY,
      name TEXT NOT NULL,
      author TEXT NOT NULL,
      price INTEGER NOT NULL,
      category TEXT NOT NULL,
      stock INTEGER DEFAULT 0
    )
  `);

  db.run(`
    CREATE TABLE IF NOT EXISTS orders (
      id TEXT PRIMARY KEY,
      userId TEXT NOT NULL,
      customerName TEXT,
      customerPhone TEXT,
      customerAddress TEXT,
      email TEXT,
      total INTEGER,
      status TEXT DEFAULT 'Новый',
      createdAt TEXT,
      booksJson TEXT
    )
  `);

  db.run(`
    CREATE TABLE IF NOT EXISTS cart (
      userId TEXT NOT NULL,
      bookName TEXT NOT NULL,
      price INTEGER NOT NULL,
      quantity INTEGER NOT NULL
    )
  `);

  db.get(`SELECT id FROM users WHERE email = ?`, ['admin@bookniga.ru'], (err, row) => {
    if (!row) {
      db.run(
        `INSERT INTO users (id, name, email, password, role, registeredAt)
         VALUES (?, ?, ?, ?, ?, ?)`,
        [
          'bookniga-admin',
          'Администратор',
          'admin@bookniga.ru',
          'admin123',
          'admin',
          new Date().toISOString()
        ]
      );
    }
  });
});

module.exports = db;