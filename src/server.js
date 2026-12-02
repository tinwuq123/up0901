const express = require('express');
const path = require('path');
const db = require('./models/db');

const app = express();
const PORT = 3000;

app.use(express.json());
app.use(express.static(path.join(__dirname, '../public')));
app.use((req, res, next) => {
  res.setHeader('X-UA-Compatible', 'IE=edge');
  next();
});

app.get('/api/books', (req, res) => {
  db.all('SELECT * FROM books ORDER BY rowid', [], (err, rows) => {
    if (err) return res.status(500).json({ error: err.message });
    res.json(rows);
  });
});

app.post('/api/books', (req, res) => {
  const { id, name, author, price, category, stock } = req.body;
  db.run(
    `INSERT INTO books (id, name, author, price, category, stock)
     VALUES (?, ?, ?, ?, ?, ?)`,
    [id, name, author, price, category, stock],
    function (err) {
      if (err) return res.status(500).json({ error: err.message });
      res.json({ ok: true });
    }
  );
});

app.put('/api/books/:id', (req, res) => {
  const { price, stock } = req.body;
  db.run(
    `UPDATE books SET price = ?, stock = ? WHERE id = ?`,
    [price, stock, req.params.id],
    function (err) {
      if (err) return res.status(500).json({ error: err.message });
      res.json({ ok: true });
    }
  );
});

app.post('/api/register', (req, res) => {
  const { name, email, password } = req.body;
  db.get('SELECT id FROM users WHERE email = ?', [email], (err, row) => {
    if (row) return res.status(400).json({ error: 'Email уже используется' });
    const id = 'user-' + Date.now();
    db.run(
      `INSERT INTO users (id, name, email, password, registeredAt)
       VALUES (?, ?, ?, ?, ?)`,
      [id, name, email, password, new Date().toISOString()],
      function (err2) {
        if (err2) return res.status(500).json({ error: err2.message });
        res.json({ id, name, email, role: 'user' });
      }
    );
  });
});

app.post('/api/login', (req, res) => {
  const { email, password } = req.body;
  db.get(
    'SELECT * FROM users WHERE email = ? AND password = ?',
    [email, password],
    (err, user) => {
      if (err) return res.status(500).json({ error: err.message });
      if (!user) return res.status(401).json({ error: 'Неверная почта или пароль' });
      res.json({
        id: user.id,
        name: user.name,
        email: user.email,
        phone: user.phone,
        address: user.address,
        role: user.role
      });
    }
  );
});

app.get('/api/users', (req, res) => {
  db.all('SELECT * FROM users WHERE role != ?', ['admin'], (err, rows) => {
    if (err) return res.status(500).json({ error: err.message });
    res.json(rows);
  });
});

app.put('/api/users/:id', (req, res) => {
  const { name, phone, address } = req.body;
  db.run(
    `UPDATE users SET name = ?, phone = ?, address = ? WHERE id = ?`,
    [name, phone, address, req.params.id],
    function (err) {
      if (err) return res.status(500).json({ error: err.message });
      res.json({ ok: true });
    }
  );
});

app.get('/api/cart/:userId', (req, res) => {
  db.all('SELECT * FROM cart WHERE userId = ?', [req.params.userId], (err, rows) => {
    if (err) return res.status(500).json({ error: err.message });
    res.json(rows);
  });
});

app.put('/api/cart/:userId', (req, res) => {
  const userId = req.params.userId;
  const items = req.body.items || [];
  db.run('DELETE FROM cart WHERE userId = ?', [userId], (err) => {
    if (err) return res.status(500).json({ error: err.message });
    const stmt = db.prepare(
      'INSERT INTO cart (userId, bookName, price, quantity) VALUES (?, ?, ?, ?)'
    );
    items.forEach(item => stmt.run(userId, item.name, item.price, item.quantity));
    stmt.finalize();
    res.json({ ok: true });
  });
});

app.post('/api/orders', (req, res) => {
  const { userId, customer, email, books, total } = req.body;
  const id = String(Date.now()).slice(-8);
  db.run(
    `INSERT INTO orders (id, userId, customerName, customerPhone, customerAddress,
      email, total, status, createdAt, booksJson)
     VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`,
    [
      id, userId, customer.name, customer.phone, customer.address,
      email, total, 'Новый', new Date().toISOString(), JSON.stringify(books)
    ],
    function (err) {
      if (err) return res.status(500).json({ error: err.message });
      res.json({ id, status: 'Новый', createdAt: new Date().toISOString() });
    }
  );
});

app.get('/api/orders', (req, res) => {
  db.all('SELECT * FROM orders ORDER BY createdAt DESC', [], (err, rows) => {
    if (err) return res.status(500).json({ error: err.message });
    res.json(rows.map(r => ({ ...r, books: JSON.parse(r.booksJson || '[]') })));
  });
});

app.get('/api/orders/user/:userId', (req, res) => {
  db.all('SELECT * FROM orders WHERE userId = ? ORDER BY createdAt DESC',
    [req.params.userId],
    (err, rows) => {
      if (err) return res.status(500).json({ error: err.message });
      res.json(rows.map(r => ({ ...r, books: JSON.parse(r.booksJson || '[]') })));
    });
});

app.put('/api/orders/:id/status', (req, res) => {
  db.run('UPDATE orders SET status = ? WHERE id = ?',
    [req.body.status, req.params.id],
    function (err) {
      if (err) return res.status(500).json({ error: err.message });
      res.json({ ok: true });
    });
});

db.get('SELECT COUNT(*) as cnt FROM books', [], (err, row) => {
  if (row && row.cnt === 0) {
    const defaultBooks = [
      ['book-little-prince', 'Маленький принц', 'Антуан де Сент-Экзюпери', 690, 'soul', 12],
      ['book-harry-potter', 'Гарри Поттер и философский камень', 'Джоан Роулинг', 890, 'magic', 8],
      ['book-sherlock', 'Приключения Шерлока Холмса', 'Артур Конан Дойл', 720, 'detective', 10],
      ['book-dune', 'Дюна', 'Фрэнк Герберт', 850, 'magic', 7],
      ['book-master-margarita', 'Мастер и Маргарита', 'Михаил Булгаков', 790, 'soul', 9],
      ['book-jane-eyre', 'Джейн Эйр', 'Шарлотта Бронте', 650, 'soul', 6],
      ['book-pride-prejudice', 'Гордость и предубеждение', 'Джейн Остен', 680, 'soul', 8],
      ['book-1984', '1984', 'Джордж Оруэлл', 710, 'detective', 11],
      ['book-hobbit', 'Хоббит', 'Дж. Р. Р. Толкин', 750, 'magic', 10],
      ['book-crime-punishment', 'Преступление и наказание', 'Ф. М. Достоевский', 820, 'detective', 5],
      ['book-sea-wolf', 'Морской волк', 'Джек Лондон', 640, 'detective', 7],
      ['book-atomic-habits', 'Атомные привычки', 'Джеймс Клир', 900, 'soul', 13]
    ];
    const stmt = db.prepare(
      'INSERT INTO books (id, name, author, price, category, stock) VALUES (?, ?, ?, ?, ?, ?)'
    );
    defaultBooks.forEach(b => stmt.run(b));
    stmt.finalize();
  }
});

app.listen(PORT, () => {
  console.log(`Сервер запущен: http://localhost:${PORT}`);
});