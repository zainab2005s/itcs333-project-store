'use strict';

function setMessage(elId, text, isError) {

    const el = document.getElementById(elId);

    if (!el) return;

    el.textContent = text;

    el.className = 'msg ' + (isError ? 'err' : 'ok');

}

function formatValidationErrors(fields) {

    if (!fields || typeof fields !== 'object') return 'Validation error';

    return Object.entries(fields)

        .map(([k, v]) => `${k}: ${v}`)

        .join(', ');

}

async function refreshSession() {

    hideBanner();

    const textEl = document.getElementById('session-text');

    const logoutBtn = document.getElementById('logout-btn');

    const res = await apiFetch('/api/auth/me', {

        credentials: 'same-origin'

    });

    // apiFetch returns null on 503 or network failure (and already shows banner)

    if (!res) {

        if (textEl) textEl.textContent = 'Auth service unavailable';

        if (logoutBtn) logoutBtn.style.display = 'none';

        return;

    }

    if (res.status === 401) {

        if (textEl) textEl.textContent = 'Not logged in';

        if (logoutBtn) logoutBtn.style.display = 'none';

        return;

    }

    if (res.ok) {

        const me = await res.json();

        const roleLabel = Number(me.is_admin) === 1 ? ' (admin)' : '';

        if (textEl) textEl.textContent = `Logged in as ${me.username}${roleLabel}`;

        if (logoutBtn) logoutBtn.style.display = 'inline-block';

    }

}

async function handleLogin(e) {

    e.preventDefault();

    hideBanner();

    setMessage('login-msg', '', false);

    const username = document.getElementById('login-username')?.value.trim() || '';

    const password = document.getElementById('login-password')?.value || '';

    const res = await apiFetch('/api/auth/login', {

        method: 'POST',

        headers: { 'Content-Type': 'application/json' },

        credentials: 'same-origin',

        body: JSON.stringify({ username, password })

    });

    if (!res) {

        setMessage('login-msg', 'Login service unavailable.', true);

        return;

    }

    const data = await res.json();

    if (res.status === 200) {

        setMessage('login-msg', `Welcome back, ${data.username}!`, false);

        const pwInput = document.getElementById('login-password');

        if (pwInput) pwInput.value = '';

        await refreshSession();

        return;

    }

    if (res.status === 401) {

        setMessage('login-msg', 'Invalid username or password.', true);

        return;

    }

    setMessage('login-msg', data.error || 'Login failed.', true);

}

async function handleRegister(e) {

    e.preventDefault();

    hideBanner();

    setMessage('register-msg', '', false);

    const username = document.getElementById('reg-username')?.value.trim() || '';

    const password = document.getElementById('reg-password')?.value || '';

    const res = await apiFetch('/api/auth/register', {

        method: 'POST',

        headers: { 'Content-Type': 'application/json' },

        credentials: 'same-origin',

        body: JSON.stringify({ username, password, is_admin: 0 })

    });

    if (!res) {

        setMessage('register-msg', 'Registration service unavailable.', true);

        return;

    }

    const data = await res.json();

    if (res.status === 201) {

        setMessage('register-msg', `Account created for ${data.username}. You can log in now.`, false);

        const regForm = document.getElementById('register-form');

        if (regForm) regForm.reset();

        return;

    }

    if (res.status === 409) {

        setMessage('register-msg', 'Username is already taken.', true);

        return;

    }

    if (res.status === 422) {

        setMessage('register-msg', formatValidationErrors(data.fields), true);

        return;

    }

    setMessage('register-msg', data.error || 'Registration failed.', true);

}

async function handleLogout() {

    hideBanner();

    const res = await apiFetch('/api/auth/logout', {

        method: 'POST',

        credentials: 'same-origin'

    });

    if (!res) return;

    if (res.ok) {

        setMessage('login-msg', 'Logged out successfully.', false);

        await refreshSession();

    }

}

document.addEventListener('DOMContentLoaded', () => {

    // app.js also listens for DOMContentLoaded to call loadProducts() on index.html;

    // on login.html #product-list doesn't exist so loadProducts() safely exits early.

    refreshSession();

    const loginForm = document.getElementById('login-form');

    if (loginForm) loginForm.addEventListener('submit', handleLogin);

    const registerForm = document.getElementById('register-form');

    if (registerForm) registerForm.addEventListener('submit', handleRegister);

    const logoutBtn = document.getElementById('logout-btn');

    if (logoutBtn) logoutBtn.addEventListener('click', handleLogout);

});
 