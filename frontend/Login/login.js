const loginForm = document.getElementById('loginForm');
loginForm.addEventListener('submit', async e => {
    e.preventDefault();
    const button = document.getElementById('loginSubmit'),
        error = document.getElementById('loginError');
    error.textContent = '';
    button.disabled = true;
    button.innerHTML = '<span class="spinner"></span> Signing in…';
    try {
        const response = await axios.post('/user/login', {
            email: e.target.email.value,
            password: e.target.password.value
        });
        localStorage.setItem('token', response.data.token);
        localStorage.setItem('name', e.target.email.value.split('@')[0]);
        window.location.href = '../Expense/expense.html';
    } catch (err) {
        error.textContent = err.response?.data?.message ||
            'Unable to sign in. Check your connection and try again.';
        window.expenseFlowMotion?.shake(loginForm);
    } finally {
        button.disabled = false;
        button.textContent = 'Log in →';
    }
});
document.getElementById('forgotToggle').addEventListener('click', () => {
    const form = document.getElementById('forgotPasswordForm');
    form.hidden = !form.hidden;
    if (!form.hidden) {
        document.getElementById('forgotEmail').focus();
    }
});
document.getElementById('forgotPasswordForm').addEventListener('submit', async e => {
    e.preventDefault();
    const button = e.submitter,
        message = document.getElementById('forgotMessage');
    message.textContent = '';
    button.disabled = true;
    button.textContent = 'Sending…';
    try {
        const response = await axios.post('/user/password/forgotpassword', {
            email: document.getElementById('forgotEmail').value
        });
        message.className = 'auth-success';
        message.textContent = response.data.message;
    } catch (err) {
        message.className = 'auth-error';
        message.textContent = err.response?.data?.message ||
            'Unable to send reset link.';
        window.expenseFlowMotion?.shake(document.getElementById('forgotPasswordForm'));
    } finally {
        button.disabled = false;
        button.textContent = 'Send reset link';
    }
});
document.querySelectorAll('[data-toggle-password]').forEach(btn => {
    btn.addEventListener('click', () => {
        const input = document.getElementById(btn.dataset.togglePassword);
        const show = input.type === 'password';
        input.type = show ? 'text' : 'password';
        btn.textContent = show ? 'Hide' : 'Show';
    });
});
