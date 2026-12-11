(function() {
    const saved = localStorage.getItem('theme');
    document.documentElement.dataset.theme = saved === 'light' ? 'light' : 'dark';
    window.toggleTheme = function() {
        const next = document.documentElement.dataset.theme === 'dark' ? 'light' : 'dark';
        document.documentElement.classList.add('theme-transitioning');
        document.documentElement.dataset.theme = next;
        localStorage.setItem('theme', next);
        document.querySelectorAll('[data-theme-toggle]').forEach(el => el.textContent =
            next === 'dark' ? '☼' : '◐');
        document.dispatchEvent(new CustomEvent('themechange', {
            detail: {
                theme: next
            }
        }));
        window.setTimeout(() => {
            document.documentElement.classList.remove('theme-transitioning');
        }, 260);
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
        toast.setAttribute('role', type === 'error' ? 'alert' : 'status');

        if (type === 'success') {
            const check = document.createElement('span');
            check.className = 'toast-check';
            check.setAttribute('aria-hidden', 'true');
            check.textContent = '✓';
            toast.append(check);
        }

        const toastMessage = document.createElement('span');
        toastMessage.className = 'toast-message';
        toastMessage.textContent = message;
        toast.append(toastMessage);
        region.appendChild(toast);
        setTimeout(() => {
            if (!toast.isConnected) {
                return;
            }

            if (!window.matchMedia('(prefers-reduced-motion: reduce)').matches &&
                typeof toast.animate === 'function') {
                const exit = toast.animate([
                    { opacity: 1, transform: 'translateY(0)' },
                    { opacity: 0, transform: 'translateY(-5px)' }
                ], {
                    duration: 180,
                    easing: 'ease-in',
                    fill: 'forwards'
                });
                exit.onfinish = () => toast.remove();
            } else {
                toast.remove();
            }
        }, 3400);
    };
    document.addEventListener('DOMContentLoaded', () => {
        document.querySelectorAll('[data-theme-toggle]').forEach(el => {
            el.textContent = document.documentElement.dataset.theme === 'dark' ? '☼' : '◐';
        });
    });
})();
