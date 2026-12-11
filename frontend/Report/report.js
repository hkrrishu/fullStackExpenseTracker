const token = localStorage.getItem('token');
if (!token) {
    window.location.href = '../Login/login.html';
}
const headers = {
    headers: {
        Authorization: token
    }
};
const cash = v => new Intl.NumberFormat('en-IN', {
    style: 'currency',
    currency: 'INR',
    maximumFractionDigits: 0
}).format(Number(v) || 0);
let allExpenses = [],
    currentPeriod = 'daily',
    currentPage = 1;
const limit = 10,
    table = document.getElementById('reportTable');

function premiumClaim() {
    try {
        return JSON.parse(atob(token.split('.')[1])).ispremiumuser === true;
    } catch {
        return false;
    }
}
const isPremium = premiumClaim();
const name = localStorage.getItem('name') || 'ExpenseFlow user',
    initials = name.split(/[\s.@_-]+/).filter(Boolean).slice(0, 2).map(x => x[0].toUpperCase())
    .join('') || 'E';
document.getElementById('userName').textContent = name;
document.getElementById('userStatus').textContent = isPremium ? 'Premium member' :
    'Personal account';
document.querySelectorAll('#userAvatar,#topAvatar').forEach(el => el.textContent = initials);
document.getElementById('todayDate').textContent = new Date().toLocaleDateString('en-IN', {
    weekday: 'long',
    day: 'numeric',
    month: 'long',
    year: 'numeric'
});
if (isPremium) {
    document.getElementById('premiumNotice').hidden = true;
} else {
    document.getElementById('downloadBtn').textContent = '🔒 Premium members';
}

function filtered() {
    const today = new Date();
    return allExpenses.filter(e => {
        const d = new Date(e.createdAt);
        if (currentPeriod === 'daily') {
            return d.toDateString() === today.toDateString();
        }
        if (currentPeriod === 'weekly') {
            const start = new Date(today);
            start.setDate(today.getDate() - 6);
            start.setHours(0, 0, 0, 0);
            return d >= start && d <= today;
        }
        return d.getMonth() === today.getMonth() && d.getFullYear() === today.getFullYear();
    });
}

function showReport(updateSummary = true) {
    const rows = filtered().sort((a, b) => new Date(b.createdAt) - new Date(a.createdAt));
    if (updateSummary) {
        const total = rows.reduce((sum, e) => sum + Number(e.expenseamount || 0), 0);
        updateReportCounter('totalIncome', 0);
        updateReportCounter('totalExpense', total);
        updateReportCounter('savings', -total);
    }
    const captions = {
        daily: 'Today',
        weekly: 'Last 7 days',
        monthly: new Date().toLocaleDateString('en-IN', {
            month: 'long',
            year: 'numeric'
        })
    };
    document.getElementById('periodCaption').textContent = captions[currentPeriod];
    document.getElementById('chartPeriod').textContent = currentPeriod.toUpperCase();
    const pages = Math.max(1, Math.ceil(rows.length / limit));
    if (currentPage > pages) {
        currentPage = pages;
    }
    const start = (currentPage - 1) * limit;
    table.replaceChildren();
    const slice = rows.slice(start, start + limit);
    if (!slice.length) {
        const tr = document.createElement('tr'),
            td = document.createElement('td');
        td.colSpan = 5;
        td.className = 'table-empty';
        td.textContent = 'No expenses in this period yet.';
        tr.append(td);
        table.append(tr);
    }
    slice.forEach((e, index) => {
        const tr = document.createElement('tr');
        tr.style.setProperty('--row-index', index);
        [new Date(e.createdAt).toLocaleDateString('en-IN'), e.description, e.category ||
            'Uncategorized', '—', cash(e.expenseamount)
        ].forEach((value, index) => {
            const td = document.createElement('td');
            td.textContent = value;
            if (index === 4) {
                td.className = 'amount expense-amount';
            }
            tr.append(td);
        });
        table.append(tr);
    });
    document.getElementById('reportCount').textContent =
        `${rows.length} ${rows.length===1?'expense':'expenses'} · ${captions[currentPeriod]}`;
    const pagination = document.getElementById('reportPagination');
    pagination.replaceChildren();
    const prev = document.createElement('button');
    prev.className = 'btn';
    prev.textContent = '←';
    prev.setAttribute('aria-label', 'Previous page');
    prev.disabled = currentPage <= 1;
    prev.onclick = () => {
        currentPage--;
        showReport(false);
    };
    const label = document.createElement('span');
    label.textContent = `${currentPage} / ${pages}`;
    const next = document.createElement('button');
    next.className = 'btn';
    next.textContent = '→';
    next.setAttribute('aria-label', 'Next page');
    next.disabled = currentPage >= pages;
    next.onclick = () => {
        currentPage++;
        showReport(false);
    };
    pagination.append(prev, label, next);
    if (updateSummary) {
        renderChart(rows);
    }
}

function updateReportCounter(id, value) {
    const element = document.getElementById(id);
    if (window.expenseFlowMotion) {
        window.expenseFlowMotion.animateCounter(element, value, cash, 750);
    } else {
        element.textContent = cash(value);
    }
}

function renderChart(rows) {
    const box = document.getElementById('reportChart');
    const today = new Date(),
        n = currentPeriod === 'daily' ? 24 : currentPeriod === 'weekly' ? 7 : new Date(today
            .getFullYear(), today.getMonth() + 1, 0).getDate();
    const buckets = Array(n).fill(0);
    rows.forEach(e => {
        const d = new Date(e.createdAt);
        const index = currentPeriod === 'daily' ? d.getHours() - 0 : currentPeriod ===
            'weekly' ? Math.floor((new Date(today.getFullYear(), today.getMonth(), today
                    .getDate()) - new Date(d.getFullYear(), d.getMonth(), d.getDate())) /
                86400000) : d.getDate() - 1;
        if (index >= 0 && index < n) {
            buckets[index] += Number(e.expenseamount) || 0;
        }
    });
    if (!rows.length) {
        box.innerHTML = '<div class="chart-empty">No expense activity in this period.</div>';
        return;
    }
    const w = 720,
        h = 205,
        l = 32,
        r = 10,
        t = 14,
        b = 31,
        max = Math.max(...buckets, 1),
        step = (w - l - r) / (n - 1),
        pts = buckets.map((v, i) => ({
            x: l + i * step,
            y: t + (h - t - b) * (1 - v / max)
        })),
        path = pts.map((point, index) =>
            `${index ? 'L' : 'M'}${point.x},${point.y}`
        ).join(' '),
        area = `${path} L${pts.at(-1).x},${h - b} L${pts[0].x},${h - b} Z`;
    const indexes = currentPeriod === 'daily' ? [0, 6, 12, 18, 23] : currentPeriod === 'weekly' ? [
        0, 1, 2, 3, 4, 5, 6
    ] : [0, Math.floor(n / 4), Math.floor(n / 2), Math.floor(n * .75), n - 1];
    const gridLines = [0, 1, 2].map(index => {
        const y = t + index * (h - t - b) / 2;
        return `<line class="chart-grid" x1="${l}" y1="${y}" x2="${w - r}" y2="${y}"/>`;
    }).join('');
    const xAxisLabels = indexes.map(index => {
        let label;

        if (currentPeriod === 'daily') {
            label = `${String(index).padStart(2, '0')}:00`;
        } else if (currentPeriod === 'weekly') {
            label = new Date(Date.now() - index * 86400000).toLocaleDateString('en-IN', {
                weekday: 'short'
            });
        } else {
            label = String(index + 1);
        }

        return `
            <text class="chart-label" x="${pts[index].x}" y="${h - 7}" text-anchor="middle">
                ${label}
            </text>
        `;
    }).join('');
    const chartPoints = pts.filter((_, index) => buckets[index] > 0).map(point => `
        <circle class="chart-point" cx="${point.x}" cy="${point.y}" r="3">
            <title>${cash(buckets[pts.indexOf(point)])}</title>
        </circle>
    `).join('');

    box.innerHTML = `
        <svg
            class="chart-svg"
            viewBox="0 0 ${w} ${h}"
            role="img"
            aria-label="Expense activity for ${currentPeriod} period"
        >
            ${gridLines}
            <path class="chart-area" d="${area}" />
            <path class="chart-line" d="${path}" />
            ${xAxisLabels}
            ${chartPoints}
        </svg>
    `;
}
async function loadExpenses() {
    table.innerHTML = '<tr><td colspan="5" class="table-empty">Loading expenses…</td></tr>';
    try {
        const first = await axios.get('/expense/getexpenses?page=1&limit=100', headers);
        allExpenses = first.data.expenses.slice();

        // Fetch every page because period summaries must include the full history.
        for (let p = 2; p <= first.data.totalPages; p++) {
            const next = await axios.get(`/expense/getexpenses?page=${p}&limit=100`, headers);
            allExpenses = allExpenses.concat(next.data.expenses);
        }
        showReport();
    } catch (err) {
        table.innerHTML =
            '<tr><td colspan="5" class="table-empty">Unable to load expense report.</td></tr>';
        showToast(err.response?.data?.message || 'Unable to fetch expenses.', 'error');
    }
}
document.querySelectorAll('.filter-btn').forEach(btn => btn.addEventListener('click', () => {
    currentPeriod = btn.dataset.period;
    currentPage = 1;
    document.querySelectorAll('.filter-btn').forEach(b => b.classList.toggle('active',
        b === btn));
    showReport();
}));
const downloadBtn = document.getElementById('downloadBtn');
let reportGenerationInProgress = false;

downloadBtn.addEventListener('click', async () => {
    if (!isPremium || reportGenerationInProgress) {
        if (!isPremium) {
            showToast('Report downloads are available with Premium.', 'error');
        }
        return;
    }

    reportGenerationInProgress = true;
    downloadBtn.disabled = true;
    downloadBtn.innerHTML = '<span class="spinner" aria-hidden="true"></span> Generating report…';

    try {
        const response = await axios.get('/expense/download-report', headers);
        const downloadLink = document.createElement('a');
        downloadLink.href = response.data.fileUrl;
        downloadLink.download = 'expense-report.csv';
        downloadLink.target = '_blank';
        downloadLink.rel = 'noopener noreferrer';
        downloadLink.setAttribute('aria-hidden', 'true');
        downloadLink.style.position = 'fixed';
        downloadLink.style.left = '-10000px';
        document.body.append(downloadLink);
        downloadLink.click();
        downloadLink.remove();

        showToast('Report download started.');
    } catch (err) {
        showToast(err.response?.data?.message || 'Unable to generate report.', 'error');
    } finally {
        reportGenerationInProgress = false;
        downloadBtn.disabled = !isPremium;
        downloadBtn.textContent = isPremium ? 'Download CSV report' :
            '🔒 Premium members';
    }
});

async function loadHistory() {
    const box = document.getElementById('reportHistory');
    const count = document.getElementById('reportHistoryCount');
    if (!isPremium) {
        count.textContent = '(0)';
        box.textContent = 'Report download history is available to Premium members.';
        return;
    }
    try {
        const response = await axios.get('/expense/report-history', headers);
        box.replaceChildren();
        const reports = response.data.reports || [];
        count.textContent = `(${reports.length})`;

        if (!reports.length) {
            box.textContent = 'No previous reports found.';
            return;
        }

        reports.forEach(report => {
            const row = document.createElement('div');
            row.className = 'history-row';
            row.style.setProperty('--row-index', box.children.length);
            const detail = document.createElement('div');
            const file = document.createElement('strong');
            const button = document.createElement('button');
            const generatedAt = new Date(report.createdAt);

            file.textContent = `Expense Report — ${generatedAt.toLocaleString('en-IN', {
                day: '2-digit',
                month: 'short',
                year: 'numeric',
                hour: 'numeric',
                minute: '2-digit',
                hour12: true
            })}`;
            detail.append(file);

            button.className = 'btn';
            button.textContent = 'Download';
            button.addEventListener('click', async () => {
                button.disabled = true;
                try {
                    const result = await axios.get(
                        `/expense/report-download/${report.id}`, headers
                    );
                    window.open(result.data.fileUrl, '_blank', 'noopener');
                } catch (err) {
                    showToast(err.response?.data?.message ||
                        'Unable to download this report.', 'error');
                } finally {
                    button.disabled = false;
                }
            });
            row.append(detail, button);
            box.append(row);
        });
    } catch (err) {
        count.textContent = '(0)';
        box.textContent = err.response?.data?.message || 'Unable to load report history.';
    }
}

const historyToggle = document.getElementById('historyToggle');
const historyPanel = document.getElementById('reportHistoryPanel');
const historyCollapse = document.getElementById('historyCollapse');

historyToggle.addEventListener('click', () => {
    const isExpanded = historyToggle.getAttribute('aria-expanded') === 'true';
    const expanded = !isExpanded;

    historyToggle.setAttribute('aria-expanded', String(expanded));
    historyCollapse.setAttribute('aria-hidden', String(!expanded));
    historyCollapse.inert = !expanded;
    historyPanel.classList.toggle('expanded', expanded);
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
    const side = document.getElementById('sidebar');
    if (innerWidth <= 720 && side.classList.contains('mobile-open') &&
        !side.contains(e.target) && e.target.id !== 'menuToggle') {
        side.classList.remove('mobile-open');
    }
});
document.getElementById('leaderboardNav').addEventListener('click', () => {
    window.location.href = '../Expense/expense.html#leaderboard';
});
loadExpenses();
loadHistory();
