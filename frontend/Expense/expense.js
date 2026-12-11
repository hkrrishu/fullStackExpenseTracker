const token = localStorage.getItem('token');
if (!token) {
    window.location.href = '../Login/login.html';
}
const authHeaders = {
    headers: {
        Authorization: token
    }
};
const currency = value => new Intl.NumberFormat('en-IN', {
    style: 'currency',
    currency: 'INR',
    maximumFractionDigits: 0
}).format(Number(value) || 0);
const dateFmt = value => new Date(value).toLocaleDateString('en-IN', {
    day: 'numeric',
    month: 'short',
    year: 'numeric'
});
let currentPage = 1,
    totalPages = 1,
    totalExpenses = 0,
    itemsPerPage = Number(localStorage.getItem('itemsPerPage')) || 10,
    fullExpenses = [],
    premium = false,
    newlyAddedExpenseId = null;
const allowedSizes = [5, 10, 25, 50, 100];
if (!allowedSizes.includes(itemsPerPage)) {
    itemsPerPage = 10;
}
const expenseList = document.getElementById('expenseList'),
    pagination = document.getElementById('pagination'),
    sizeSelect = document.getElementById('itemsPerPage');
sizeSelect.value = itemsPerPage;

function decodeToken() {
    try {
        return JSON.parse(atob(token.split('.')[1]));
    } catch {
        return {};
    }
}

const claims = decodeToken();
premium = claims.ispremiumuser === true;
const storedName = localStorage.getItem('name') || 'there';
const greeting = document.getElementById('greeting');
greeting.textContent =
    `Good ${new Date().getHours()<12?'morning':new Date().getHours()<18?'afternoon':'evening'}, ${storedName}`;
document.getElementById('todayDate').textContent = new Date().toLocaleDateString('en-IN', {
    weekday: 'long',
    day: 'numeric',
    month: 'long',
    year: 'numeric'
});
document.getElementById('userName').textContent = storedName;
document.getElementById('userStatus').textContent = premium ? 'Premium member' : 'Personal account';
const initials = storedName.split(/[\s.@_-]+/).filter(Boolean).slice(0, 2).map(v => v[0]
    .toUpperCase()).join('') || 'E';
document.querySelectorAll('#userAvatar,#topAvatar').forEach(el => el.textContent = initials);
if (premium) {
    document.getElementById('premiumBanner').classList.add('hidden');
} else {
    document.getElementById('premiumBanner').classList.remove('hidden');
}
const spendChart = document.getElementById('spendChart');

async function fetchAllExpenses() {
    const first = await axios.get('/expense/getexpenses?page=1&limit=100', authHeaders);
    let expenses = first.data.expenses.slice();

    // Fetch every API page so account totals and charts use the full history.
    for (let p = 2; p <= first.data.totalPages; p++) {
        const next = await axios.get(`/expense/getexpenses?page=${p}&limit=100`, authHeaders);
        expenses = expenses.concat(next.data.expenses);
    }
    return expenses;
}

function renderSummary(expenses) {
    const total = expenses.reduce((sum, e) => sum + Number(e.expenseamount || 0), 0);
    const monthStart = new Date();
    monthStart.setDate(1);
    monthStart.setHours(0, 0, 0, 0);
    const monthItems = expenses.filter(e => new Date(e.createdAt) >= monthStart);
    const monthTotal = monthItems.reduce((sum, e) => sum + Number(e.expenseamount || 0), 0);
    updateCounter('totalSpend', total, currency);
    updateCounter('transactionCount', expenses.length, value =>
        Math.round(value).toLocaleString('en-IN'));
    updateCounter('monthSpend', monthTotal, currency);
    updateCounter('averageSpend', expenses.length ? total / expenses.length : 0, currency);
    updateCounter('glanceMonth', monthTotal, currency);
    const largest = expenses.reduce((best, e) => !best || Number(e.expenseamount) > Number(best
        .expenseamount) ? e : best, null);
    updateCounter('largestExpense', largest ? Number(largest.expenseamount) : 0, currency);
    if (!largest) {
        document.getElementById('largestExpense').textContent = '—';
    }
    const latest = expenses.slice().sort((a, b) => new Date(b.createdAt) - new Date(a.createdAt))[
    0];
    document.getElementById('latestExpense').textContent = latest ? dateFmt(latest.createdAt) : '—';
    document.getElementById('monthLabel').textContent = new Date().toLocaleDateString('en-IN', {
        month: 'long',
        year: 'numeric'
    });
    renderChart(expenses);
}

function updateCounter(id, value, formatter) {
    const element = document.getElementById(id);
    updateElementCounter(element, value, formatter);
}

function updateElementCounter(element, value, formatter = currency) {
    if (window.expenseFlowMotion) {
        window.expenseFlowMotion.animateCounter(element, value, formatter);
    } else {
        element.textContent = formatter(value);
    }
}

function renderChart(expenses) {
    const months = [];
    const now = new Date();
    for (let i = 5; i >= 0; i--) {
        const d = new Date(now.getFullYear(), now.getMonth() - i, 1);
        months.push({
            date: d,
            label: d.toLocaleDateString('en-IN', {
                month: 'short'
            }),
            value: 0
        });
    }
    expenses.forEach(e => {
        const d = new Date(e.createdAt);
        const match = months.find(m => m.date.getMonth() === d.getMonth() && m.date
            .getFullYear() === d.getFullYear());
        if (match) {
            match.value += Number(e.expenseamount) || 0;
        }
    });
    if (!expenses.length) {
        spendChart.innerHTML =
            '<div class="chart-empty">Your spending activity will appear here<br>once you add an expense.</div>';
        return;
    }
    const w = 600,
        h = 190,
        left = 34,
        right = 12,
        top = 12,
        bottom = 28,
        max = Math.max(...months.map(m => m.value), 1),
        points = months.map((m, i) => ({
            x: left + i * (w - left - right) / (months.length - 1),
            y: top + (h - top - bottom) * (1 - m.value / max)
        }));
    const path = points.map((point, index) =>
        `${index ? 'L' : 'M'}${point.x},${point.y}`
    ).join(' ');
    const area = `${path} L${points.at(-1).x},${h - bottom} L${points[0].x},${h - bottom} Z`;
    const gridLines = [0, 1, 2].map(index => {
        const y = top + index * (h - top - bottom) / 2;
        return `<line class="chart-grid" x1="${left}" y1="${y}" x2="${w - right}" y2="${y}"/>`;
    }).join('');
    const chartPoints = points.map((point, index) => `
        <circle class="chart-point" cx="${point.x}" cy="${point.y}" r="3">
            <title>${months[index].label}: ${currency(months[index].value)}</title>
        </circle>
        <text class="chart-label" x="${point.x}" y="${h - 7}" text-anchor="middle">
            ${months[index].label}
        </text>
    `).join('');

    spendChart.innerHTML = `
        <svg
            class="chart-svg"
            viewBox="0 0 ${w} ${h}"
            role="img"
            aria-label="Monthly expense trend for last six months"
        >
            ${gridLines}
            <path class="chart-area" d="${area}" />
            <path class="chart-line" d="${path}" />
            ${chartPoints}
        </svg>
    `;
}
async function getExpenses(page = 1) {
    expenseList.innerHTML =
        '<tr class="loading-row"><td colspan="5">Loading transactions…</td></tr>';
    pagination.classList.add('pagination-loading');
    try {
        const isFivePerPage = itemsPerPage === 5;
        const apiLimit = isFivePerPage ? 10 : itemsPerPage;
        const apiPage = isFivePerPage ? Math.ceil(page / 2) : page;
        const response = await axios.get(
            `/expense/getexpenses?page=${apiPage}&limit=${apiLimit}`, authHeaders);
        totalExpenses = response.data.totalExpenses;
        totalPages = Math.max(1, Math.ceil(totalExpenses / itemsPerPage));

        const requestedPage = Math.min(page, totalPages);
        if (requestedPage !== page) {
            return getExpenses(requestedPage);
        }

        currentPage = isFivePerPage ? requestedPage : response.data.currentPage;
        let expenses = response.data.expenses;
        if (isFivePerPage) {
            const offset = (currentPage - 1) % 2 === 0 ? 0 : 5;
            expenses = expenses.slice(offset, offset + itemsPerPage);
        }

        renderTransactions(expenses);
        pagination.classList.remove('pagination-loading');
    } catch (err) {
        expenseList.innerHTML =
            '<tr><td colspan="5" class="table-empty">Unable to load transactions. Please refresh to try again.</td></tr>';
        showToast(err.response?.data?.message || 'Unable to load expenses.', 'error');
        pagination.classList.remove('pagination-loading');
    }
}

function renderTransactions(expenses) {
    expenseList.replaceChildren();
    if (!expenses.length) {
        const row = document.createElement('tr'),
            cell = document.createElement('td');
        cell.colSpan = 5;
        cell.className = 'table-empty';
        cell.textContent = 'No expenses recorded yet. Add your first expense to get started.';
        row.append(cell);
        expenseList.append(row);
    }
    const renderedRows = [];
    expenses.forEach((expense, index) => {
        const row = document.createElement('tr');
        row.className = 'transaction-row';
        row.style.setProperty('--row-index', index);
        if (String(expense.id) === String(newlyAddedExpenseId)) {
            row.classList.add('transaction-new');
            newlyAddedExpenseId = null;
        }
        const desc = document.createElement('td');
        desc.textContent = expense.description;
        desc.className = 'description-cell';
        const cat = document.createElement('td');
        cat.textContent = expense.category || 'Uncategorized';
        cat.className = 'muted';
        const date = document.createElement('td');
        date.textContent = dateFmt(expense.createdAt);
        date.className = 'muted';
        const amount = document.createElement('td');
        amount.textContent = `− ${currency(expense.expenseamount)}`;
        amount.className = 'amount expense-amount';
        const actions = document.createElement('td');
        const del = document.createElement('button');
        del.className = 'delete-btn';
        del.type = 'button';
        del.textContent = 'Delete';
        del.setAttribute('aria-label',
            `Delete ${expense.description}, ${currency(expense.expenseamount)}`);
        del.addEventListener('click', () => deleteExpense(expense, row));
        actions.append(del);
        row.append(desc, cat, date, amount, actions);
        expenseList.append(row);
        renderedRows.push(row);
    });
    window.expenseFlowMotion?.enterRows(renderedRows);
    const start = totalExpenses ? (currentPage - 1) * itemsPerPage + 1 : 0,
        end = Math.min(currentPage * itemsPerPage, totalExpenses);
    pagination.replaceChildren();
    const prev = document.createElement('button');
    prev.className = 'btn';
    prev.textContent = '←';
    prev.setAttribute('aria-label', 'Previous page');
    prev.disabled = currentPage <= 1;
    prev.onclick = () => getExpenses(currentPage - 1);
    const info = document.createElement('span');
    info.textContent = `${start}–${end} of ${totalExpenses}`;
    const next = document.createElement('button');
    next.className = 'btn';
    next.textContent = '→';
    next.setAttribute('aria-label', 'Next page');
    next.disabled = currentPage >= totalPages;
    next.onclick = () => getExpenses(currentPage + 1);
    pagination.append(prev, info, next);
    document.getElementById('transactionSub').textContent =
        `${totalExpenses} recorded ${totalExpenses===1?'expense':'expenses'}`;
}
async function deleteExpense(expense, row) {
    const confirmed = await askDeleteConfirmation(expense);
    if (!confirmed) {
        return;
    }
    try {
        await axios.delete(`/expense/deleteexpense/${expense.id}`, authHeaders);
        await window.expenseFlowMotion?.exitRow(row);
        showToast('Expense deleted.');
        await Promise.all([getExpenses(Math.min(currentPage, totalPages)), refreshSummary()]);
    } catch (err) {
        showToast(err.response?.data?.message || 'Unable to delete expense.', 'error');
    }
}
async function refreshSummary() {
    try {
        fullExpenses = await fetchAllExpenses();
        renderSummary(fullExpenses);
    } catch (err) {
        document.getElementById('totalSpend').textContent = '—';
        document.getElementById('transactionCount').textContent = '—';
        showToast('Could not refresh account totals.', 'error');
    }
}
sizeSelect.addEventListener('change', () => {
    itemsPerPage = Number(sizeSelect.value);
    localStorage.setItem('itemsPerPage', itemsPerPage);
    getExpenses(1);
});
const expenseModal = document.getElementById('expenseModal'),
    premiumModal = document.getElementById('premiumModal'),
    deleteConfirmModal = document.getElementById('deleteConfirmModal');
let lastFocus = null;
let deleteConfirmationResolver = null;

function openModal(modal) {
    lastFocus = document.activeElement;
    modal.classList.add('open');
    const modalContent = modal.querySelector('.modal');
    if (modalContent) {
        modalContent.classList.remove('motion-entering');
        void modalContent.offsetWidth;
        modalContent.classList.add('motion-entering');
    }
    modal.setAttribute('aria-hidden', 'false');
    setTimeout(() => modal.querySelector('input,button')?.focus(), 50);
}

function closeModal(modal) {
    modal.classList.remove('open');
    modal.setAttribute('aria-hidden', 'true');
    lastFocus?.focus();
}

function askDeleteConfirmation(expense) {
    document.getElementById('deleteConfirmDescription').textContent =
        `Delete “${expense.description}” (${currency(expense.expenseamount)})? This cannot be undone.`;

    openModal(deleteConfirmModal);

    return new Promise(resolve => {
        const finish = confirmed => {
            deleteConfirmationResolver = null;
            document.getElementById('cancelDelete').onclick = null;
            document.getElementById('confirmDelete').onclick = null;
            closeModal(deleteConfirmModal);
            resolve(confirmed);
        };

        deleteConfirmationResolver = finish;
        document.getElementById('cancelDelete').onclick = () => finish(false);
        document.getElementById('confirmDelete').onclick = () => finish(true);
    });
}

document.getElementById('openExpense').addEventListener('click', () => openModal(expenseModal));
document.querySelectorAll('[data-close-modal]').forEach(btn => btn.addEventListener('click', () => {
    const modal = btn.closest('.modal-backdrop');
    if (modal === deleteConfirmModal && deleteConfirmationResolver) {
        deleteConfirmationResolver(false);
    } else {
        closeModal(modal);
    }
}));
document.querySelectorAll('.modal-backdrop').forEach(modal => modal.addEventListener('click', e => {
    if (e.target === modal) {
        if (modal === deleteConfirmModal && deleteConfirmationResolver) {
            deleteConfirmationResolver(false);
        } else {
            closeModal(modal);
        }
    }
}));
document.addEventListener('keydown', e => {
    if (e.key === 'Escape') {
        if (deleteConfirmationResolver) {
            deleteConfirmationResolver(false);
        } else {
            document.querySelectorAll('.modal-backdrop.open').forEach(closeModal);
        }
    }
    if (e.key === 'Tab') {
        const modal = document.querySelector('.modal-backdrop.open');
        if (modal) {
            const nodes = [...modal.querySelectorAll('button,input')].filter(n => !n
                .disabled);
            if (e.shiftKey && document.activeElement === nodes[0]) {
                e.preventDefault();
                nodes.at(-1).focus();
            } else if (!e.shiftKey && document.activeElement === nodes.at(-1)) {
                e.preventDefault();
                nodes[0].focus();
            }
        }
    }
});
document.getElementById('expenseForm').addEventListener('submit', async e => {
    e.preventDefault();
    const button = document.getElementById('expenseSubmit'),
        error = document.getElementById('expenseError'),
        amount = Number(document.getElementById('expenseamount').value),
        description = document.getElementById('description').value.trim();
    error.textContent = '';
    if (amount <= 0 || !description) {
        error.textContent = 'Enter a positive amount and description.';
        return;
    }
    button.disabled = true;
    button.innerHTML = '<span class="spinner"></span> Saving…';
    try {
        const response = await axios.post('/expense/addexpense', {
            expenseamount: String(amount),
            description
        }, authHeaders);
        newlyAddedExpenseId = response.data.expense?.id ?? null;
        e.target.reset();
        closeModal(expenseModal);
        showToast('Expense added successfully.');
        await Promise.all([getExpenses(1), refreshSummary()]);
    } catch (err) {
        error.textContent = err.response?.data?.message || err.response?.data?.error ||
            'Unable to save this expense.';
    } finally {
        button.disabled = false;
        button.textContent = 'Save expense';
    }
});
document.getElementById('buyPremiumBtn').addEventListener('click', () => openModal(premiumModal));
document.getElementById('premiumNav').addEventListener('click', () => {
    if (premium) {
        showToast('Your Premium membership is active.');
    } else {
        openModal(premiumModal);
    }
});
document.getElementById('confirmPremium').addEventListener('click', async e => {
    const button = e.currentTarget;
    button.disabled = true;
    button.innerHTML = '<span class="spinner"></span> Preparing checkout…';
    try {
        const response = await axios.post('/purchase/buy-premium', {}, authHeaders);
        const cashfree = Cashfree({
            mode: 'sandbox'
        });
        await cashfree.checkout({
            paymentSessionId: response.data.paymentSessionId,
            redirectTarget: '_modal'
        });
        await new Promise(resolve => setTimeout(resolve, 2000));
        const verify = await axios.post('/purchase/update-transaction-status', {
            orderId: response.data.orderId
        }, authHeaders);
        if (verify.data.paymentStatus === 'SUCCESSFUL') {
            localStorage.setItem('token', verify.data.token);
            premium = true;
            closeModal(premiumModal);
            document.getElementById('premiumBanner').classList.add('hidden');
            document.getElementById('userStatus').textContent = 'Premium member';
            showToast('Premium membership activated.');
        } else if (verify.data.paymentStatus === 'FAILED') {
            showToast('Payment was not completed. No membership was activated.',
                'error');
        } else {
            showToast('Payment is still pending. Check again in a moment.', 'error');
        }
    } catch (err) {
        showToast(err.response?.data?.message || 'Checkout could not be completed.',
            'error');
    } finally {
        button.disabled = false;
        button.textContent = 'Continue to secure checkout · ₹499';
    }
});
const leaderboardSection = document.getElementById('leaderboardSection');
document.getElementById('leaderboardNav').addEventListener('click', async () => {
    if (!premium) {
        openModal(premiumModal);
        return;
    }
    leaderboardSection.hidden = false;
    leaderboardSection.scrollIntoView({
        behavior: matchMedia('(prefers-reduced-motion: reduce)').matches ?
            'auto' : 'smooth',
        block: 'center'
    });
    const list = document.getElementById('leaderboardList');
    list.innerHTML = '<li>Loading leaderboard…</li>';
    try {
        const response = await axios.get('/premium/showLeaderBoard', authHeaders);
        list.replaceChildren();
        if (!response.data.length) {
            list.innerHTML = '<li>No leaderboard entries yet.</li>';
            return;
        }
        const podium = document.getElementById('leaderboardPodium');
        podium.replaceChildren();
        list.replaceChildren();
        response.data.slice(0, 3).forEach((user, i) => {
            const card = document.createElement('article');
            card.className = `podium-card podium-${i+1}`;
            card.style.setProperty('--podium-index', i);
            if (Number(user.id) === Number(claims.userId)) {
                card.classList.add('current-user');
            }
            const rank = document.createElement('span');
            rank.className = 'podium-rank';
            rank.textContent = ['1ST', '2ND', '3RD'][i];
            const name = document.createElement('strong');
            name.textContent = user.name || 'ExpenseFlow member';
            const value = document.createElement('small');
            updateElementCounter(value, user.total_cost);
            card.append(rank, name, value);
            podium.append(card);
        });
        response.data.slice(3).forEach((user, i) => {
            const li = document.createElement('li');
            if (Number(user.id) === Number(claims.userId)) {
                li.classList.add('current-user');
            }
            const rank = document.createElement('span');
            rank.className = 'leaderboard-rank';
            rank.textContent = String(i + 4).padStart(2, '0');
            const avatar = document.createElement('span');
            avatar.className = 'avatar';
            avatar.textContent = (user.name || '?').trim().split(/\s+/).map(x =>
                x[0]).slice(0, 2).join('').toUpperCase();
            const name = document.createElement('span');
            name.className = 'leaderboard-name';
            name.textContent = user.name || 'ExpenseFlow member';
            const value = document.createElement('span');
            value.className = 'leaderboard-value';
            updateElementCounter(value, user.total_cost);
            li.append(rank, avatar, name, value);
            list.append(li);
        });
        window.expenseFlowMotion?.enterRows([...list.querySelectorAll('li')]);
    } catch (err) {
        list.textContent = 'Leaderboard is unavailable right now.';
        showToast(err.response?.data?.message || 'Unable to fetch leaderboard.',
            'error');
    }
});
document.getElementById('closeLeaderboard').addEventListener('click', () => {
    leaderboardSection.hidden = true;
});
document.getElementById('logoutBtn').addEventListener('click', () => {
    localStorage.removeItem('token');
    localStorage.removeItem('isPremiumUser');
    localStorage.removeItem('name');
    window.location.href = '../Login/login.html';
});
document.getElementById('menuToggle').addEventListener('click', () => {
    document.getElementById('sidebar').classList.toggle('mobile-open');
});
document.addEventListener('click', e => {
    const sidebar = document.getElementById('sidebar');
    if (innerWidth <= 720 && sidebar.classList.contains('mobile-open') &&
        !sidebar.contains(e.target) && e.target.id !== 'menuToggle') {
        sidebar.classList.remove('mobile-open');
    }
});
getExpenses();
refreshSummary();
if (location.hash === '#leaderboard' && premium) {
    document.getElementById('leaderboardNav').click();
}
