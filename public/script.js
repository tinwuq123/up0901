const STORAGE = {
    users: 'booknigaUsers',
    currentUser: 'booknigaCurrentUser',
    cart: 'booknigaOrder',
    orders: 'booknigaOrders',
    catalog: 'booknigaCatalog'
};

const readData = (key, fallback) => {
    try {
        const saved = localStorage.getItem(key);
        return saved ? JSON.parse(saved) : fallback;
    } catch {
        return fallback;
    }
};

const saveData = (key, value) => {
    try {
        localStorage.setItem(key, JSON.stringify(value));
    } catch (error) {
        console.error('Не удалось сохранить данные:', error);
    }
};

const safeText = value => String(value == null ? '' : value)
    .replaceAll('&', '&amp;')
    .replaceAll('<', '&lt;')
    .replaceAll('>', '&gt;')
    .replaceAll('"', '&quot;')
    .replaceAll("'", '&#039;');

const money = value => Number(value || 0).toLocaleString('ru-RU') + ' ₽';

const dateText = value => {
    if (!value) return '-';
    const date = new Date(value);
    return Number.isNaN(date.getTime()) ? '-' : date.toLocaleDateString('ru-RU');
};

const defaultCatalog = [
    { id: 'book-little-prince', name: 'Маленький принц', author: 'Антуан де Сент-Экзюпери', price: 690, category: 'soul', stock: 12 },
    { id: 'book-harry-potter', name: 'Гарри Поттер и философский камень', author: 'Джоан Роулинг', price: 890, category: 'magic', stock: 8 },
    { id: 'book-sherlock', name: 'Приключения Шерлока Холмса', author: 'Артур Конан Дойл', price: 720, category: 'detective', stock: 10 },
    { id: 'book-dune', name: 'Дюна', author: 'Фрэнк Герберт', price: 850, category: 'magic', stock: 7 },
    { id: 'book-master-margarita', name: 'Мастер и Маргарита', author: 'Михаил Булгаков', price: 790, category: 'soul', stock: 9 },
    { id: 'book-jane-eyre', name: 'Джейн Эйр', author: 'Шарлотта Бронте', price: 650, category: 'soul', stock: 6 },
    { id: 'book-pride-prejudice', name: 'Гордость и предубеждение', author: 'Джейн Остен', price: 680, category: 'soul', stock: 8 },
    { id: 'book-1984', name: '1984', author: 'Джордж Оруэлл', price: 710, category: 'detective', stock: 11 },
    { id: 'book-hobbit', name: 'Хоббит', author: 'Дж. Р. Р. Толкин', price: 750, category: 'magic', stock: 10 },
    { id: 'book-crime-punishment', name: 'Преступление и наказание', author: 'Ф. М. Достоевский', price: 820, category: 'detective', stock: 5 },
    { id: 'book-sea-wolf', name: 'Морской волк', author: 'Джек Лондон', price: 640, category: 'detective', stock: 7 },
    { id: 'book-atomic-habits', name: 'Атомные привычки', author: 'Джеймс Клир', price: 900, category: 'soul', stock: 13 }
];

let users = readData(STORAGE.users, []);
let catalog = readData(STORAGE.catalog, null);
let cart = readData(STORAGE.cart, []);
let orders = readData(STORAGE.orders, []);

if (!Array.isArray(users)) users = [];
if (!Array.isArray(cart)) cart = [];
if (!Array.isArray(orders)) orders = [];

if (!Array.isArray(catalog) || catalog.length === 0) {
    catalog = defaultCatalog.slice();
    saveData(STORAGE.catalog, catalog);
}

const adminEmail = 'admin@bookniga.ru';

if (!users.some(user => user.email === adminEmail)) {
    users.push({
        id: 'bookniga-admin',
        name: 'Администратор',
        email: adminEmail,
        password: 'admin123',
        phone: '',
        address: '',
        role: 'admin',
        registeredAt: new Date().toISOString()
    });
    saveData(STORAGE.users, users);
}

const saveUsers = () => saveData(STORAGE.users, users);
const saveCatalog = () => saveData(STORAGE.catalog, catalog);
const saveCart = () => saveData(STORAGE.cart, cart);
const saveOrders = () => saveData(STORAGE.orders, orders);

const getCurrentUser = () => {
    const id = localStorage.getItem(STORAGE.currentUser);
    return users.find(user => user.id === id) || null;
};

const logout = () => {
    localStorage.removeItem(STORAGE.currentUser);
    window.location.href = 'index.html';
};

const isOrderPage = document.querySelector('.order-page');
const isAdminPage = document.querySelector('.admin-page');
const isAccountPage = document.querySelector('.account-auth-page');

let currentUser = getCurrentUser();

if (isOrderPage && !currentUser) {
    window.location.replace('account.html?next=order.html');
}

if (isAdminPage && !currentUser) {
    window.location.replace('account.html?next=admin.html');
} else if (isAdminPage && currentUser && currentUser.role !== 'admin') {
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

if (currentUser && currentUser.role === 'admin') {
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

    const container = document.querySelector('.catalog-page .books');
    if (!container) return;

    catalog.forEach(book => {
        if (document.getElementById(book.id)) return;

        const card = document.createElement('article');
        card.className = 'book-card';
        card.id = book.id;
        card.dataset.name = book.name;
        card.dataset.author = book.author;
        card.dataset.category = book.category;
        card.dataset.price = book.price;

        const tag = document.createElement('span');
        tag.className = 'book-tag';
        tag.textContent =
            book.category === 'magic' ? 'фэнтези' :
            book.category === 'detective' ? 'детектив' : 'душевная история';

        const cover = document.createElement('div');
        cover.className = 'cover';

        const image = document.createElement('img');
        image.src = 'images/book-1.jpg';
        image.alt = 'Обложка книги «' + book.name + '»';
        cover.appendChild(image);

        const title = document.createElement('h3');
        title.className = 'book-title';
        title.textContent = book.name;

        const author = document.createElement('p');
        author.className = 'book-author';
        author.textContent = book.author;

        const description = document.createElement('p');
        description.className = 'description';
        description.textContent = 'Книга из ассортимента Bookniga.';

        const price = document.createElement('p');
        price.className = 'price';
        price.textContent = money(book.price);

        const add = document.createElement('button');
        add.type = 'button';
        add.className = 'add';
        add.textContent = Number(book.stock) > 0 ? '+' : 'нет в наличии';
        add.disabled = Number(book.stock) <= 0;

        card.append(tag, cover, title, author, description, price, add);
        container.appendChild(card);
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

        const matches =
            (name.includes(query) || author.includes(query)) &&
            (activeFilter === 'all' || category === activeFilter);

        card.hidden = !matches;
        if (matches) visible++;
    });

    if (catalogStatus) catalogStatus.textContent = 'Найдено книг: ' + visible;
    if (emptyCatalog) emptyCatalog.hidden = visible !== 0;
};

applyCatalogToCards();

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

if (searchInput) updateCatalog();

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
        name.textContent = book.name + ' - ' + money(book.price);
        item.appendChild(name);

        if (isOrderPage) {
            const controls = document.createElement('span');
            controls.className = 'order-item-controls';

            const minus = document.createElement('button');
            minus.type = 'button';
            minus.className = 'order-qty-button';
            minus.textContent = '−';
            minus.addEventListener('click', () => {
                cart[index].quantity--;
                if (cart[index].quantity <= 0) cart.splice(index, 1);
                saveCart();
                updateCart();
            });

            const quantity = document.createElement('span');
            quantity.textContent = book.quantity;

            const plus = document.createElement('button');
            plus.type = 'button';
            plus.className = 'order-qty-button';
            plus.textContent = '+';
            plus.addEventListener('click', () => {
                const product = catalog.find(item => item.name === book.name);
                if (product && book.quantity >= Number(product.stock)) {
                    alert('Больше книг нет в наличии.');
                    return;
                }
                cart[index].quantity++;
                saveCart();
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

document.addEventListener('click', event => {
    const button = event.target.closest('.add');
    if (!button || button.disabled) return;

    const card = button.closest('.book-card');
    if (!card) return;

    const book = catalog.find(item => item.id === card.id);
    if (!book) return;

    const inCart = cart.find(item => item.name === book.name);

    if (inCart && inCart.quantity >= Number(book.stock)) {
        alert('В корзине уже максимальное доступное количество этой книги.');
        return;
    }

    if (inCart) {
        inCart.quantity++;
    } else {
        cart.push({ name: book.name, price: Number(book.price), quantity: 1 });
    }

    saveCart();
    updateCart();
});

const enterAccount = user => {
    localStorage.setItem(STORAGE.currentUser, user.id);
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
    loginForm.addEventListener('submit', event => {
        event.preventDefault();

        const email = document.getElementById('pageLoginEmail').value.trim().toLowerCase();
        const password = document.getElementById('pageLoginPassword').value;

        const user = users.find(item =>
            item.email.toLowerCase() === email && item.password === password
        );

        if (!user) {
            authMessage.textContent = 'Неверная почта или пароль. Проверьте данные или зарегистрируйтесь.';
            return;
        }

        enterAccount(user);
    });
}

if (registerForm) {
    registerForm.addEventListener('submit', event => {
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

        if (users.some(user => user.email.toLowerCase() === email)) {
            authMessage.textContent = 'Пользователь с такой почтой уже зарегистрирован.';
            return;
        }

        const newUser = {
            id: 'user-' + Date.now(),
            name,
            email,
            password,
            phone: '',
            address: '',
            role: 'user',
            registeredAt: new Date().toISOString()
        };

        users.push(newUser);
        saveUsers();
        enterAccount(newUser);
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

                const books = (item.books || [])
                    .map(book => book.name + ' × ' + book.quantity)
                    .join(', ');

                card.innerHTML =
                    '<div><strong>Заказ №' + safeText(item.id) +
                    '</strong><span>' + safeText(dateText(item.createdAt)) + '</span></div>' +
                    '<p>' + safeText(books) + '</p>' +
                    '<div><span class="history-status">' + safeText(item.status) +
                    '</span><strong>' + safeText(money(item.total)) + '</strong></div>';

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
    checkoutForm.addEventListener('submit', event => {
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

        user.name = customer.name;
        user.phone = customer.phone;
        user.address = customer.address;
        saveUsers();

        const total = cart.reduce(
            (sum, book) => sum + Number(book.price) * Number(book.quantity),
            0
        );

        const newOrder = {
            id: String(Date.now()).slice(-8),
            userId: user.id,
            customer,
            email: user.email,
            books: cart.map(book => ({
                name: book.name,
                price: Number(book.price),
                quantity: Number(book.quantity)
            })),
            total,
            status: 'Новый',
            createdAt: new Date().toISOString()
        };

        cart.forEach(item => {
            const product = catalog.find(book => book.name === item.name);
            if (product) {
                product.stock = Math.max(0, Number(product.stock) - Number(item.quantity));
            }
        });

        saveCatalog();

        orders.unshift(newOrder);
        saveOrders();

        cart = [];
        saveCart();

        checkoutForm.reset();
        updateCart();
        updateAccount();

        message.textContent =
            'Спасибо! Заказ №' + newOrder.id +
            ' оформлен. Его статус можно посмотреть в истории заказов.';
    });
}

const contactForm = document.getElementById('contactForm');

if (contactForm) {
    contactForm.addEventListener('submit', event => {
        event.preventDefault();
        const message = document.getElementById('contactFormMessage');
        if (message) {
            message.textContent = 'Спасибо за сообщение! Форма пока работает в демонстрационном режиме.';
        }
        contactForm.reset();
    });
}

const updateAdminStats = () => {
    const statOrders = document.getElementById('statOrders');
    const statUsers = document.getElementById('statUsers');
    const statBooks = document.getElementById('statBooks');
    const statRevenue = document.getElementById('statRevenue');

    if (statOrders) statOrders.textContent = orders.length;
    if (statUsers) statUsers.textContent = users.filter(user => user.role !== 'admin').length;
    if (statBooks) statBooks.textContent = catalog.length;

    const revenue = orders
        .filter(item => item.status !== 'Отменён')
        .reduce((sum, item) => sum + Number(item.total || 0), 0);

    if (statRevenue) statRevenue.textContent = money(revenue);
};

const adminOrdersHTML = query => {
    const rows = orders.filter(item => {
        const customer = item.customer || {};
        return [item.id, customer.name, item.email, item.status]
            .join(' ').toLowerCase().includes(query);
    });

    if (!rows.length) return '<p class="admin-empty">Заказов пока нет.</p>';

    const statuses = ['Новый', 'Собирается', 'Отправлен', 'Выполнен', 'Отменён'];

    return '<div class="admin-table-wrap"><table class="admin-table"><thead><tr>' +
        '<th>Заказ</th><th>Покупатель</th><th>Состав заказа</th><th>Сумма</th><th>Статус</th>' +
        '</tr></thead><tbody>' +
        rows.map(item => {
            const customer = item.customer || {};
            const books = (item.books || [])
                .map(book => book.name + ' × ' + book.quantity)
                .join(', ');

            return '<tr>' +
                '<td>№' + safeText(item.id) +
                '<small>' + safeText(dateText(item.createdAt)) + '</small></td>' +
                '<td>' + safeText(customer.name || '-') +
                '<small>' + safeText(item.email || '') + '</small></td>' +
                '<td>' + safeText(books) + '</td>' +
                '<td>' + safeText(money(item.total)) + '</td>' +
                '<td><select class="admin-status" data-order-id="' + safeText(item.id) + '">' +
                statuses.map(status =>
                    '<option ' + (item.status === status ? 'selected' : '') + '>' + status + '</option>'
                ).join('') +
                '</select></td></tr>';
        }).join('') +
        '</tbody></table></div>';
};

const adminUsersHTML = query => {
    const list = users.filter(user =>
        user.role !== 'admin' &&
        [user.name, user.email, user.phone].join(' ').toLowerCase().includes(query)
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
        }).join('') +
        '</tbody></table></div>';
};

const adminCatalogHTML = query => {
    const list = catalog.filter(book =>
        (book.name + ' ' + book.author).toLowerCase().includes(query)
    );

    const rows = list.map(book => {
        const category =
            book.category === 'magic' ? 'фэнтези' :
            book.category === 'detective' ? 'детективы' : 'душевные';

        return '<tr data-book-row="' + safeText(book.id) + '">' +
            '<td>' + safeText(book.name) + '<small>' + safeText(book.author) + '</small></td>' +
            '<td><input class="admin-edit-input" data-field="price" type="number" min="1" value="' +
            safeText(book.price) + '"></td>' +
            '<td><input class="admin-edit-input" data-field="stock" type="number" min="0" value="' +
            safeText(book.stock) + '"></td>' +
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
        '<select name="category">' +
        '<option value="soul">душевные</option>' +
        '<option value="magic">фэнтези</option>' +
        '<option value="detective">детективы</option>' +
        '</select>' +
        '<button class="admin-save-button2" type="submit">добавить книгу</button>' +
        '</form>';
};

const renderAdminSection = () => {
    const content = document.getElementById('adminContent');
    const select = document.getElementById('adminSectionSelect');
    const search = document.getElementById('adminSearch');

    if (!content || !select) return;

    const query = search ? search.value.trim().toLowerCase() : '';

    if (select.value === 'orders') {
        content.innerHTML =
            '<div class="admin-section-heading">' +
            '<div><span>РАБОЧИЙ РАЗДЕЛ</span><h2>заказы покупателей</h2></div>' +
            '<p>Проверяйте состав заказов и меняйте статус заказа.</p>' +
            '</div>' + adminOrdersHTML(query);

    } else if (select.value === 'users') {
        content.innerHTML =
            '<div class="admin-section-heading">' +
            '<div><span>БАЗА КЛИЕНТОВ</span><h2>пользователи</h2></div>' +
            '<p>Список зарегистрированных покупателей и их активности.</p>' +
            '</div>' + adminUsersHTML(query);

    } else {
        content.innerHTML =
            '<div class="admin-section-heading">' +
            '<div><span>УПРАВЛЕНИЕ МАГАЗИНОМ</span><h2>ассортимент книг</h2></div>' +
            '<p>Изменяйте цены и остатки, добавляйте новые книги.</p>' +
            '</div>' + adminCatalogHTML(query);

        const saveButton = document.getElementById('saveCatalogButton');
        if (saveButton) {
            saveButton.addEventListener('click', () => {
                document.querySelectorAll('[data-book-row]').forEach(row => {
                    const book = catalog.find(item => item.id === row.dataset.bookRow);
                    if (!book) return;

                    book.price = Math.max(
                        1,
                        Number(row.querySelector('[data-field="price"]').value) || 1
                    );

                    book.stock = Math.max(
                        0,
                        Number(row.querySelector('[data-field="stock"]').value) || 0
                    );
                });

                saveCatalog();
                updateAdminStats();
                alert('Изменения ассортимента сохранены.');
            });
        }

        const addForm = document.getElementById('addBookForm');
        if (addForm) {
            addForm.addEventListener('submit', event => {
                event.preventDefault();

                const data = new FormData(addForm);

                catalog.push({
                    id: 'book-new-' + Date.now(),
                    name: String(data.get('name')).trim(),
                    author: String(data.get('author')).trim(),
                    price: Number(data.get('price')),
                    stock: Number(data.get('stock')),
                    category: String(data.get('category'))
                });

                saveCatalog();
                updateAdminStats();
                addForm.reset();
                alert('Книга добавлена. Она появится в каталоге.');
                renderAdminSection();
            });
        }
    }
};

if (isAdminPage && currentUser && currentUser.role === 'admin') {
    updateAdminStats();

    const sectionSelect = document.getElementById('adminSectionSelect');
    const adminSearch = document.getElementById('adminSearch');

    if (sectionSelect) sectionSelect.addEventListener('change', renderAdminSection);
    if (adminSearch) adminSearch.addEventListener('input', renderAdminSection);

    renderAdminSection();

    const content = document.getElementById('adminContent');

    if (content) {
        content.addEventListener('change', event => {
            const select = event.target.closest('.admin-status');
            if (!select) return;

            const order = orders.find(item => item.id === select.dataset.orderId);
            if (!order) return;

            order.status = select.value;
            saveOrders();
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

    nextReviewButton.addEventListener('click', () => {
        showReviewPage(reviewPage + 1);
    });
}

const moodButtons = document.querySelectorAll('.mood-button');
const moodResult = document.getElementById('moodResult');
const moodLink = document.getElementById('moodLink');

moodButtons.forEach(button => {
    button.addEventListener('click', () => {
        moodButtons.forEach(item => item.classList.remove('is-selected'));
        button.classList.add('is-selected');

        const bookName = button.dataset.book;
        if (moodResult) {
            moodResult.textContent = 'Мы советуем: «' + bookName + '» - отличный выбор для вашего настроения.';
        }
        if (moodLink) {
            moodLink.hidden = false;
            moodLink.href = 'catalog.html#' + (
                bookName === 'Маленький принц' ? 'book-little-prince' :
                bookName === 'Гарри Поттер и философский камень' ? 'book-harry-potter' :
                'book-little-prince'
            );
        }
    });
});

updateCart();
updateAccount();