const searchInput = document.getElementById('bookSearch');
const filterButtons = document.querySelectorAll('.filter-button');
const bookCards = document.querySelectorAll('.book-card');
const catalogStatus = document.getElementById('catalogStatus');
const emptyCatalog = document.getElementById('emptyCatalog');

let activeFilter = 'all';

function updateCatalog() {
    if (!searchInput) return;

    const searchText = searchInput.value.toLowerCase().trim();
    let visibleBooks = 0;

    bookCards.forEach(function (card) {
        const title = (card.dataset.name || '').toLowerCase();
        const author = (card.dataset.author || '').toLowerCase();
        const category = card.dataset.category;

        const matchesSearch =
            title.includes(searchText) || author.includes(searchText);

        const matchesFilter =
            activeFilter === 'all' || category === activeFilter;

        if (matchesSearch && matchesFilter) {
            card.hidden = false;
            visibleBooks++;
        } else {
            card.hidden = true;
        }
    });

    catalogStatus.textContent = 'Найдено книг: ' + visibleBooks;
    emptyCatalog.hidden = visibleBooks !== 0;
}

if (searchInput) {
    searchInput.addEventListener('input', updateCatalog);
}

filterButtons.forEach(function (button) {
    button.addEventListener('click', function () {
        activeFilter = button.dataset.filter;

        filterButtons.forEach(function (item) {
            item.classList.remove('is-active');
            item.setAttribute('aria-pressed', 'false');
        });

        button.classList.add('is-active');
        button.setAttribute('aria-pressed', 'true');

        updateCatalog();
    });
});

const order = [];

const countElement = document.getElementById('count');
const orderItems = document.getElementById('orderItems');
const orderTotal = document.getElementById('orderTotal');

function updateOrder() {
    let totalCount = 0;
    let totalPrice = 0;

    if (!orderItems) return;

    orderItems.innerHTML = '';

    if (order.length === 0) {
        orderItems.innerHTML = '<li>Корзина пока пуста</li>';
    }

    order.forEach(function (book) {
        totalCount += book.quantity;
        totalPrice += book.price * book.quantity;

        const item = document.createElement('li');

        item.textContent =
            book.name + ' — ' + book.price + ' ₽ × ' + book.quantity;

        orderItems.appendChild(item);
    });

    if (countElement) {
        countElement.textContent =
            totalCount > 0 ? '(' + totalCount + ')' : '';
    }

    if (orderTotal) {
        orderTotal.textContent = 'Итого: ' + totalPrice + ' ₽';
    }
}

bookCards.forEach(function (card) {
    const addButton = card.querySelector('.add');

    if (!addButton) return;

    addButton.addEventListener('click', function () {
        const name = card.dataset.name;
        const price = Number(
            card.dataset.price ||
            card.querySelector('.price').textContent.replace(/[^\d]/g, '')
        );

        const existingBook = order.find(function (book) {
            return book.name === name;
        });

        if (existingBook) {
            existingBook.quantity++;
        } else {
            order.push({
                name: name,
                price: price,
                quantity: 1
            });
        }

        updateOrder();
    });
});

const loginDialog = document.getElementById('loginDialog');
const orderDialog = document.getElementById('orderDialog');

const loginOpen = document.getElementById('loginOpen');
const orderOpen = document.getElementById('orderOpen');

if (loginOpen && loginDialog) {
    loginOpen.addEventListener('click', function () {
        loginDialog.showModal();
    });
}

if (orderOpen && orderDialog) {
    orderOpen.addEventListener('click', function () {
        orderDialog.showModal();
    });
}

document.querySelectorAll('[data-close]').forEach(function (button) {
    button.addEventListener('click', function () {
        const dialog = button.closest('dialog');

        if (dialog) {
            dialog.close();
        }
    });
});

const loginForm = document.getElementById('loginForm');

if (loginForm) {
    loginForm.addEventListener('submit', function (event) {
        event.preventDefault();

        document.getElementById('loginMessage').textContent =
            'Форма входа пока работает в демонстрационном режиме.';
    });
}

updateOrder();


const contactForm = document.getElementById('contactForm');

if (contactForm) {
    const contactFormMessage = document.getElementById('contactFormMessage');

    contactForm.addEventListener('submit', function (event) {
        event.preventDefault();

        contactFormMessage.textContent =
            'Спасибо за сообщение! Форма пока работает в демонстрационном режиме.';

        contactForm.reset();
    });
}