const api = {
  get: (url) => fetch(url).then((r) => r.json()),
  post: (url, body) => fetch(url, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(body)
  }).then((r) => r.json()),
  put: (url, body) => fetch(url, {
    method: 'PUT',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(body)
  }).then((r) => r.json())
};

let users = [];
let catalog = [];
let cart = [];
let orders = [];
let currentUser = null;

const safeText = (value) => String(value == null ? '' : value)
    .replaceAll('&', '&amp;')
    .replaceAll('<', '&lt;')
    .replaceAll('>', '&gt;')
    .replaceAll('"', '&quot;')
    .replaceAll("'", '&#039;');

const money = (value) => Number(value || 0).toLocaleString('ru-RU') + ' ₽';

const dateText = (value) => {
    if (!value) return '-';
    const date = new Date(value);
    return Number.isNaN(date.getTime()) ? '-' : date.toLocaleDateString('ru-RU');
};

const getCurrentUser = () => {
  try {
    const saved = localStorage.getItem('booknigaUserObj');
    return saved ? JSON.parse(saved) : null;
  } catch { return null; }
};

const setCurrentUser = (user) => {
  if (user) localStorage.setItem('booknigaUserObj', JSON.stringify(user));
  else localStorage.removeItem('booknigaUserObj');
};

const logout = () => {
  setCurrentUser(null);
  window.location.href = 'index.html';
};

async function loadAll() {
  try {
    catalog = await api.get('/api/books');
    orders = await api.get('/api/orders');
    users = await api.get('/api/users');
    currentUser = getCurrentUser();
    if (currentUser) {
      cart = await api.get('/api/cart/' + currentUser.id);
    }
  } catch (err) {
    console.error('Ошибка загрузки данных с сервера:', err);
  }
}

const saveCart = async () => {
  if (!currentUser) return;
  await api.put('/api/cart/' + currentUser.id, { items: cart });
};

const isOrderPage = document.querySelector('.order-page');
const isAdminPage = document.querySelector('.admin-page');

if (isOrderPage && !getCurrentUser()) {
  window.location.replace('account.html?next=order.html');
}

if (isAdminPage && !getCurrentUser()) {
  window.location.replace('account.html?next=admin.html');
} else if (isAdminPage && getCurrentUser() && getCurrentUser().role !== 'admin') {
  window.location.replace('index.html');
}

document.querySelectorAll('a[href="order.html"]').forEach(link => {
  link.addEventListener('click', event => {
    if (!getCurrentUser()) {
      event.preventDefault();
      window.location.href = 'account.html?next=order.html';
    }
  });
});

const loginButton = document.getElementById('loginOpen');
if (loginButton) {
  loginButton.textContent = getCurrentUser() ? 'кабинет' : 'войти';
  loginButton.addEventListener('click', () => {
    window.location.href = 'account.html';
  });
}

if (getCurrentUser() && getCurrentUser().role === 'admin') {
  const nav = document.querySelector('.nav');
  if (nav && !nav.querySelector('.admin-nav-link')) {
    const link = document.createElement('a');
    link.href = 'admin.html';
    link.className = 'nav-link admin-nav-link';
    link.textContent = 'админ-панель';
    nav.insertBefore(link, loginButton || null);
  }
}

let activeFilter = 'all';
const searchInput = document.getElementById('bookSearch');
const filterButtons = document.querySelectorAll('.filter-button');
const catalogStatus = document.getElementById('catalogStatus');
const emptyCatalog = document.getElementById('emptyCatalog');

const applyCatalogToCards = () => {
    document.querySelectorAll('.book-card').forEach(card => {
        const book = catalog.find(item => item.id === card.id);
        if (!book) return;
        card.dataset.name = book.name;
        card.dataset.author = book.author;
        card.dataset.category = book.category;
        card.dataset.price = book.price;
        const title = card.querySelector('.book-title');
        const author = card.querySelector('.book-author');
        const price = card.querySelector('.price');
        const addButton = card.querySelector('.add');
        if (title) title.textContent = book.name;
        if (author) author.textContent = book.author;
        if (price) price.textContent = money(book.price);
        if (addButton) {
            addButton.disabled = Number(book.stock) <= 0;
            addButton.textContent = Number(book.stock) <= 0 ? 'нет в наличии' : '+';
        }
    });
};

const updateCatalog = () => {
    if (!searchInput) return;
    const query = searchInput.value.toLowerCase().trim();
    let visible = 0;
    document.querySelectorAll('.book-card').forEach(card => {
        const name = (card.dataset.name || '').toLowerCase();
        const author = (card.dataset.author || '').toLowerCase();
        const category = card.dataset.category;
        const matches = (name.includes(query) || author.includes(query)) &&
                        (activeFilter === 'all' || category === activeFilter);
        card.hidden = !matches;
        if (matches) visible++;
    });
    if (catalogStatus) catalogStatus.textContent = 'Найдено книг: ' + visible;
    if (emptyCatalog) emptyCatalog.hidden = visible !== 0;
};

if (searchInput) searchInput.addEventListener('input', updateCatalog);
filterButtons.forEach(button => {
    button.addEventListener('click', () => {
        activeFilter = button.dataset.filter;
        filterButtons.forEach(item => {
            item.classList.remove('is-active');
            item.setAttribute('aria-pressed', 'false');
        });
        button.classList.add('is-active');
        button.setAttribute('aria-pressed', 'true');
        updateCatalog();
    });
});

const updateCart = () => {
    let count = 0;
    let total = 0;
    cart.forEach(book => {
        count += Number(book.quantity) || 0;
        total += Number(book.price) * Number(book.quantity);
    });
    document.querySelectorAll('.count').forEach(element => {
        element.textContent = count ? '(' + count + ')' : '';
    });
    const totalElement = document.getElementById('orderTotal');
    if (totalElement) totalElement.textContent = money(total);
    const list = document.getElementById('orderItems');
    if (!list) return;
    list.innerHTML = '';
    if (cart.length === 0) {
        const empty = document.createElement('li');
        empty.textContent = 'Корзина пока пуста';
        list.appendChild(empty);
        return;
    }
    cart.forEach((book, index) => {
        const item = document.createElement('li');
        const name = document.createElement('span');
        name.className = 'order-item-name';
        const title = book.name || book.bookName;
        name.textContent = title + ' - ' + money(book.price);
        item.appendChild(name);
        if (isOrderPage) {
            const controls = document.createElement('span');
            controls.className = 'order-item-controls';
            const minus = document.createElement('button');
            minus.type = 'button';
            minus.className = 'order-qty-button';
            minus.textContent = '−';
            minus.addEventListener('click', async () => {
                cart[index].quantity--;
                if (cart[index].quantity <= 0) cart.splice(index, 1);
                await saveCart();
                updateCart();
            });
            const quantity = document.createElement('span');
            quantity.textContent = book.quantity;
            const plus = document.createElement('button');
            plus.type = 'button';
            plus.className = 'order-qty-button';
            plus.textContent = '+';
            plus.addEventListener('click', async () => {
                const product = catalog.find(item => item.name === book.name);
                if (product && book.quantity >= Number(product.stock)) {
                    alert('Больше книг нет в наличии.');
                    return;
                }
                cart[index].quantity++;
                await saveCart();
                updateCart();
            });
            controls.append(minus, quantity, plus);
            item.appendChild(controls);
        } else {
            const quantity = document.createElement('span');
            quantity.textContent = ' × ' + book.quantity;
            item.appendChild(quantity);
        }
        list.appendChild(item);
    });
};

document.addEventListener('click', async (event) => {
    const button = event.target.closest('.add');
    if (!button || button.disabled) return;
    if (!getCurrentUser()) {
        alert('Войдите в аккаунт, чтобы добавлять книги в корзину.');
        window.location.href = 'account.html';
        return;
    }
    const card = button.closest('.book-card');
    if (!card) return;
    const bookName = card.dataset.name || card.querySelector('.book-title').textContent;
    const bookPriceText = card.querySelector('.price').textContent;
    const bookPrice = Number(bookPriceText.replace(/[^\d]/g, ''));
    const book = catalog.find(item => item.name === bookName);
    if (!book) {
        alert('Книга не найдена в каталоге.');
        return;
    }
    const inCart = cart.find(item => item.name === bookName);
    if (inCart && inCart.quantity >= Number(book.stock)) {
        alert('В корзине уже максимальное доступное количество этой книги.');
        return;
    }
    if (inCart) {
        inCart.quantity++;
        if (!inCart.bookName) inCart.bookName = bookName;
    } else {
        cart.push({ name: bookName, bookName: bookName, price: bookPrice, quantity: 1 });
    }
    await saveCart();
    updateCart();
});

const enterAccount = (user) => {
    setCurrentUser(user);
    const next = new URLSearchParams(window.location.search).get('next');
    if (next === 'admin.html' && user.role !== 'admin') {
        window.location.href = 'order.html';
    } else if (next === 'order.html' || next === 'admin.html') {
        window.location.href = next;
    } else {
        window.location.href = user.role === 'admin' ? 'admin.html' : 'order.html';
    }
};

const loginForm = document.getElementById('pageLoginForm');
const registerForm = document.getElementById('registerForm');
const authMessage = document.getElementById('authMessage');

if (loginForm) {
  loginForm.addEventListener('submit', async (event) => {
    event.preventDefault();
    const email = document.getElementById('pageLoginEmail').value.trim().toLowerCase();
    const password = document.getElementById('pageLoginPassword').value;
    const result = await api.post('/api/login', { email, password });
    if (result.error) {
      authMessage.textContent = result.error;
      return;
    }
    enterAccount(result);
  });
}

if (registerForm) {
  registerForm.addEventListener('submit', async (event) => {
    event.preventDefault();
    const name = document.getElementById('registerName').value.trim();
    const email = document.getElementById('registerEmail').value.trim().toLowerCase();
    const password = document.getElementById('registerPassword').value;
    const repeat = document.getElementById('registerPasswordAgain').value;
    if (password.length < 6) {
      authMessage.textContent = 'Пароль должен содержать не менее 6 символов.';
      return;
    }
    if (password !== repeat) {
      authMessage.textContent = 'Пароли не совпадают.';
      return;
    }
    const result = await api.post('/api/register', { name, email, password });
    if (result.error) {
      authMessage.textContent = result.error;
      return;
    }
    enterAccount(result);
  });
}

const authCurrentUser = document.getElementById('authCurrentUser');
if (authCurrentUser && getCurrentUser()) {
    const active = getCurrentUser();
    authCurrentUser.hidden = false;
    authCurrentUser.innerHTML =
        '<p>Вы уже вошли как <strong>' + safeText(active.name) +
        '</strong> (' + safeText(active.email) + ')</p>' +
        '<button type="button" class="auth-logout" id="authLogout">выйти из аккаунта</button>';
    document.getElementById('authLogout').addEventListener('click', logout);
}

const updateAccount = () => {
    const user = getCurrentUser();
    if (!user) return;
    const name = document.getElementById('userName');
    const email = document.getElementById('userEmail');
    const phone = document.getElementById('userPhone');
    const address = document.getElementById('userAddress');
    const greeting = document.getElementById('accountGreeting');
    if (greeting) greeting.textContent = 'личная библиотека ' + user.name;
    if (name) name.textContent = user.name || 'не указано';
    if (email) email.textContent = user.email || 'не указана';
    if (phone) phone.textContent = user.phone || 'не указан';
    if (address) address.textContent = user.address || 'не указан';
    const userOrders = orders.filter(item => item.userId === user.id);
    const ordersMade = document.getElementById('ordersMade');
    if (ordersMade) ordersMade.textContent = userOrders.length;
    const history = document.getElementById('orderHistoryList');
    if (history) {
        history.innerHTML = '';
        if (userOrders.length === 0) {
            history.innerHTML = '<p class="history-empty">Здесь появятся ваши оформленные покупки.</p>';
        } else {
            userOrders.slice().reverse().forEach(item => {
                const card = document.createElement('article');
                card.className = 'history-item';
                const books = (item.books || []).map(book => (book.name || book.bookName || book.title || 'Книга') + ' × ' + book.quantity).join(', ');
                card.innerHTML =
                    '<div><strong>Заказ №' + safeText(item.id) + '</strong><span>' + safeText(dateText(item.createdAt)) + '</span></div>' +
                    '<p>' + safeText(books) + '</p>' +
                    '<div><span class="history-status">' + safeText(item.status) + '</span><strong>' + safeText(money(item.total)) + '</strong></div>';
                history.appendChild(card);
            });
        }
    }
    const customerName = document.getElementById('customerName');
    const customerPhone = document.getElementById('customerPhone');
    const customerAddress = document.getElementById('customerAddress');
    if (customerName && !customerName.value) customerName.value = user.name || '';
    if (customerPhone && !customerPhone.value) customerPhone.value = user.phone || '';
    if (customerAddress && !customerAddress.value) customerAddress.value = user.address || '';
};

const checkoutForm = document.getElementById('checkoutForm');
if (checkoutForm) {
    checkoutForm.addEventListener('submit', async (event) => {
        event.preventDefault();
        const user = getCurrentUser();
        const message = document.getElementById('checkoutMessage');
        if (!user) {
            window.location.href = 'account.html?next=order.html';
            return;
        }
        if (cart.length === 0) {
            message.textContent = 'Сначала добавьте книги в заказ.';
            return;
        }
        const customer = {
            name: document.getElementById('customerName').value.trim(),
            phone: document.getElementById('customerPhone').value.trim(),
            address: document.getElementById('customerAddress').value.trim()
        };
        await api.put('/api/users/' + user.id, customer);
        user.name = customer.name;
        user.phone = customer.phone;
        user.address = customer.address;
        setCurrentUser(user);
        const total = cart.reduce((sum, book) => sum + Number(book.price) * Number(book.quantity), 0);
        const newOrderData = {
            userId: user.id,
            customer,
            email: user.email,
            books: cart.map(book => ({ name: book.name, price: Number(book.price), quantity: Number(book.quantity) })),
            total
        };
        const createdOrder = await api.post('/api/orders', newOrderData);
        for (const item of cart) {
            const product = catalog.find(book => book.name === item.name);
            if (product) {
                const newStock = Math.max(0, Number(product.stock) - Number(item.quantity));
                await api.put('/api/books/' + product.id, { price: product.price, stock: newStock });
            }
        }
        cart = [];
        await saveCart();
        await loadAll();
        checkoutForm.reset();
        updateCart();
        updateAccount();
        message.textContent = 'Спасибо! Заказ №' + createdOrder.id + ' оформлен. Его статус можно посмотреть в истории заказов.';
    });
}

const contactForm = document.getElementById('contactForm');
if (contactForm) {
    contactForm.addEventListener('submit', event => {
        event.preventDefault();
        const message = document.getElementById('contactFormMessage');
        if (message) message.textContent = 'Спасибо за сообщение!';
        contactForm.reset();
    });
}

const updateAdminStats = () => {
    const statOrders = document.getElementById('statOrders');
    const statUsers = document.getElementById('statUsers');
    const statBooks = document.getElementById('statBooks');
    const statRevenue = document.getElementById('statRevenue');
    if (statOrders) statOrders.textContent = orders.length;
    if (statUsers) statUsers.textContent = users.length;
    if (statBooks) statBooks.textContent = catalog.length;
    const revenue = orders.filter(item => item.status !== 'Отменён').reduce((sum, item) => sum + Number(item.total || 0), 0);
    if (statRevenue) statRevenue.textContent = money(revenue);
};

const adminOrdersHTML = query => {
    const rows = orders.filter(item => {
        const customer = item.customer || {};
        return [item.id, customer.name, item.email, item.status].join(' ').toLowerCase().includes(query);
    });
    if (!rows.length) return '<p class="admin-empty">Заказов пока нет.</p>';
    const statuses = ['Новый', 'Собирается', 'Отправлен', 'Выполнен', 'Отменён'];
    return '<div class="admin-table-wrap"><table class="admin-table"><thead><tr>' +
        '<th>Заказ</th><th>Покупатель</th><th>Состав заказа</th><th>Сумма</th><th>Статус</th>' +
        '</tr></thead><tbody>' +
        rows.map(item => {
            const customer = item.customer || {};
            const books = (item.books || []).map(book => (book.name || book.bookName || book.title || 'Книга') + ' × ' + book.quantity).join(', ');
            return '<tr>' +
                '<td>№' + safeText(item.id) + '<small>' + safeText(dateText(item.createdAt)) + '</small></td>' +
                '<td>' + safeText(customer.name || '-') + '<small>' + safeText(item.email || '') + '</small></td>' +
                '<td>' + safeText(books) + '</td>' +
                '<td>' + safeText(money(item.total)) + '</td>' +
                '<td><select class="admin-status" data-order-id="' + safeText(item.id) + '">' +
                statuses.map(status => '<option ' + (item.status === status ? 'selected' : '') + '>' + status + '</option>').join('') +
                '</select></td></tr>';
        }).join('') + '</tbody></table></div>';
};

const adminUsersHTML = query => {
    const list = users.filter(user =>
        user.role !== 'admin' && [user.name, user.email, user.phone].join(' ').toLowerCase().includes(query)
    );
    if (!list.length) return '<p class="admin-empty">Пользователи не найдены.</p>';
    return '<div class="admin-table-wrap"><table class="admin-table"><thead><tr>' +
        '<th>Имя</th><th>Почта</th><th>Телефон</th><th>Заказы</th><th>Регистрация</th>' +
        '</tr></thead><tbody>' +
        list.map(user => {
            const orderCount = orders.filter(item => item.userId === user.id).length;
            return '<tr>' +
                '<td>' + safeText(user.name) + '</td>' +
                '<td>' + safeText(user.email) + '</td>' +
                '<td>' + safeText(user.phone || '-') + '</td>' +
                '<td>' + orderCount + '</td>' +
                '<td>' + safeText(dateText(user.registeredAt)) + '</td>' +
                '</tr>';
        }).join('') + '</tbody></table></div>';
};

const adminCatalogHTML = query => {
    const list = catalog.filter(book => (book.name + ' ' + book.author).toLowerCase().includes(query));
    const rows = list.map(book => {
        const category = book.category === 'magic' ? 'фэнтези' : book.category === 'detective' ? 'детективы' : 'душевные';
        return '<tr data-book-row="' + safeText(book.id) + '">' +
            '<td>' + safeText(book.name) + '<small>' + safeText(book.author) + '</small></td>' +
            '<td><input class="admin-edit-input" data-field="price" type="number" min="1" value="' + safeText(book.price) + '"></td>' +
            '<td><input class="admin-edit-input" data-field="stock" type="number" min="0" value="' + safeText(book.stock) + '"></td>' +
            '<td>' + category + '</td></tr>';
    }).join('');
    return '<div class="admin-table-wrap"><table class="admin-table"><thead><tr>' +
        '<th>Книга и автор</th><th>Цена, ₽</th><th>Остаток</th><th>Категория</th>' +
        '</tr></thead><tbody>' + rows + '</tbody></table></div>' +
        '<button class="admin-save-button" id="saveCatalogButton" type="button">сохранить изменения</button>' +
        '<form class="admin-add-book" id="addBookForm">' +
        '<h3>добавить новую книгу</h3>' +
        '<input name="name" placeholder="Название книги" required>' +
        '<input name="author" placeholder="Автор" required>' +
        '<input name="price" type="number" min="1" placeholder="Цена, ₽" required>' +
        '<input name="stock" type="number" min="0" placeholder="Количество" required>' +
        '<select name="category"><option value="soul">душевные</option><option value="magic">фэнтези</option><option value="detective">детективы</option></select>' +
        '<button class="admin-save-button2" type="submit">добавить книгу</button></form>';
};

const renderAdminSection = () => {
    const content = document.getElementById('adminContent');
    const select = document.getElementById('adminSectionSelect');
    const search = document.getElementById('adminSearch');
    if (!content || !select) return;
    const query = search ? search.value.trim().toLowerCase() : '';
    if (select.value === 'orders') {
        content.innerHTML = '<div class="admin-section-heading"><div><span>РАБОЧИЙ РАЗДЕЛ</span><h2>заказы покупателей</h2></div><p>Проверяйте состав заказов и меняйте статус заказа.</p></div>' + adminOrdersHTML(query);
    } else if (select.value === 'users') {
        content.innerHTML = '<div class="admin-section-heading"><div><span>БАЗА КЛИЕНТОВ</span><h2>пользователи</h2></div><p>Список зарегистрированных покупателей и их активности.</p></div>' + adminUsersHTML(query);
    } else {
        content.innerHTML = '<div class="admin-section-heading"><div><span>УПРАВЛЕНИЕ МАГАЗИНОМ</span><h2>ассортимент книг</h2></div><p>Изменяйте цены и остатки, добавляйте новые книги.</p></div>' + adminCatalogHTML(query);
        const saveButton = document.getElementById('saveCatalogButton');
        if (saveButton) {
            saveButton.addEventListener('click', async () => {
                for (const row of document.querySelectorAll('[data-book-row]')) {
                    const book = catalog.find(item => item.id === row.dataset.bookRow);
                    if (!book) continue;
                    const price = Math.max(1, Number(row.querySelector('[data-field="price"]').value) || 1);
                    const stock = Math.max(0, Number(row.querySelector('[data-field="stock"]').value) || 0);
                    await api.put('/api/books/' + book.id, { price, stock });
                    book.price = price;
                    book.stock = stock;
                }
                alert('Изменения сохранены.');
            });
        }
        const addForm = document.getElementById('addBookForm');
        if (addForm) {
            addForm.addEventListener('submit', async event => {
                event.preventDefault();
                const data = new FormData(addForm);
                const newBook = {
                    id: 'book-new-' + Date.now(),
                    name: String(data.get('name')).trim(),
                    author: String(data.get('author')).trim(),
                    price: Number(data.get('price')),
                    stock: Number(data.get('stock')),
                    category: String(data.get('category'))
                };
                await api.post('/api/books', newBook);
                catalog.push(newBook);
                renderAdminSection();
            });
        }
    }
};

if (isAdminPage && getCurrentUser() && getCurrentUser().role === 'admin') {
    updateAdminStats();
    const sectionSelect = document.getElementById('adminSectionSelect');
    const adminSearch = document.getElementById('adminSearch');
    if (sectionSelect) sectionSelect.addEventListener('change', renderAdminSection);
    if (adminSearch) adminSearch.addEventListener('input', renderAdminSection);
    renderAdminSection();
    const content = document.getElementById('adminContent');
    if (content) {
        content.addEventListener('change', async event => {
            const select = event.target.closest('.admin-status');
            if (!select) return;
            await api.put('/api/orders/' + select.dataset.orderId + '/status', { status: select.value });
            updateAdminStats();
        });
    }
    const adminLogout = document.getElementById('adminLogout');
    if (adminLogout) adminLogout.addEventListener('click', logout);
}

document.querySelectorAll('[data-close]').forEach(button => {
    button.addEventListener('click', () => {
        const dialog = button.closest('dialog');
        if (dialog) dialog.close();
    });
});

const nextReviewButton = document.getElementById('nextReview');
if (nextReviewButton) {
    const reviewsPerPage = 3;
    let reviewPage = 0;
    const showReviewPage = page => {
        const reviews = Array.from(document.querySelectorAll('#reviewList .review'));
        if (!reviews.length) return;
        const pages = Math.ceil(reviews.length / reviewsPerPage);
        reviewPage = ((page % pages) + pages) % pages;
        const start = reviewPage * reviewsPerPage;
        reviews.forEach((review, index) => {
            review.hidden = index < start || index >= start + reviewsPerPage;
        });
    };
    showReviewPage(0);
    nextReviewButton.addEventListener('click', () => showReviewPage(reviewPage + 1));
}

const moodButtons = document.querySelectorAll('.mood-button');
const moodResult = document.getElementById('moodResult');
const moodLink = document.getElementById('moodLink');
moodButtons.forEach(button => {
    button.addEventListener('click', () => {
        moodButtons.forEach(item => item.classList.remove('is-selected'));
        button.classList.add('is-selected');
        const bookName = button.dataset.book;
        if (moodResult) moodResult.textContent = 'Мы советуем: «' + bookName + '» - отличный выбор для вашего настроения.';
        if (moodLink) {
            moodLink.hidden = false;
            moodLink.href = 'catalog.html#' + (bookName === 'Маленький принц' ? 'book-little-prince' : bookName === 'Гарри Поттер и философский камень' ? 'book-harry-potter' : 'book-little-prince');
        }
    });
});

(async () => {
  await loadAll();
  applyCatalogToCards();
  updateCatalog();
  updateCart();
  updateAccount();
  if (isAdminPage && getCurrentUser()?.role === 'admin') {
    updateAdminStats();
    renderAdminSection();
  }
})();