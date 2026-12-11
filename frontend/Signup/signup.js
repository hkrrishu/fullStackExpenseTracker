const signupForm = document.getElementById('signupForm');
signupForm.addEventListener('submit', async e => {
    e.preventDefault();
    const button = document.getElementById('signupSubmit'),
        error = document.getElementById('signupError');
    error.textContent = '';
    button.disabled = true;
    button.innerHTML = '<span class="spinner"></span> Creating account…';
    try {
        const response = await axios.post('/user/signup', {
            name: e.target.name.value,
            email: e.target.email.value,
            password: e.target.password.value
        });
        if (response.status === 201) {
            localStorage.setItem('name', e.target.name.value);
            window.location.href = '../Login/login.html';
        }
    } catch (err) {
        error.textContent = err.response?.data?.message ||
            'Unable to create account. Please try again.';
        window.expenseFlowMotion?.shake(signupForm);
    } finally {
        button.disabled = false;
        button.textContent = 'Create account →';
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
