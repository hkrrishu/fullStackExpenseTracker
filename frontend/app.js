(function() {
    const saved = localStorage.getItem('theme');
    document.documentElement.dataset.theme = saved === 'light' ? 'light' : 'dark';
    window.toggleTheme = function() {
        const next = document.documentElement.dataset.theme === 'dark' ? 'light' : 'dark';
        document.documentElement.dataset.theme = next;
        localStorage.setItem('theme', next);
        document.querySelectorAll('[data-theme-toggle]').forEach(el => el.textContent =
            next === 'dark' ? '☼' : '◐');
        document.dispatchEvent(new CustomEvent('themechange', {
            detail: {
                theme: next
            }
        }));
    };
    window.showToast = function(message, type = 'success') {
        let region = document.querySelector('.toast-region');
        if (!region) {
            region = document.createElement('div');
            region.className = 'toast-region';
            region.setAttribute('aria-live', 'polite');
            region.setAttribute('aria-atomic', 'false');
            document.body.appendChild(region);
        }
        const toast = document.createElement('div');
        toast.className = 'toast' + (type === 'error' ? ' error' : '');
        toast.textContent = message;
        region.appendChild(toast);
        setTimeout(() => {
            toast.style.opacity = '0';
            toast.style.transform = 'translateY(-5px)';
            setTimeout(() => toast.remove(), 220);
        }, 3400);
    };
    document.addEventListener('DOMContentLoaded', () => {
        document.querySelectorAll('[data-theme-toggle]').forEach(el => {
            el.textContent = document.documentElement.dataset.theme === 'dark' ? '☼' : '◐';
        });
    });
})();
