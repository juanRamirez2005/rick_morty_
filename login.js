const API_BASE = 'api';

const els = {
    tabLogin: document.getElementById('tabLogin'),
    tabRegister: document.getElementById('tabRegister'),
    loginForm: document.getElementById('loginForm'),
    registerForm: document.getElementById('registerForm'),
    loginError: document.getElementById('loginError'),
    registerError: document.getElementById('registerError'),
};

function switchTab(target) {
    const isLogin = target === 'login';
    els.tabLogin.classList.toggle('active', isLogin);
    els.tabRegister.classList.toggle('active', !isLogin);
    els.loginForm.classList.toggle('active', isLogin);
    els.registerForm.classList.toggle('active', !isLogin);
    els.loginError.textContent = '';
    els.registerError.textContent = '';
}

els.tabLogin.addEventListener('click', () => switchTab('login'));
els.tabRegister.addEventListener('click', () => switchTab('register'));

async function callApi(endpoint, body) {
    const res = await fetch(`${API_BASE}/${endpoint}`, {
        method: 'POST',
        credentials: 'include',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(body),
    });
    let data;
    try { data = await res.json(); } catch { data = {}; }
    if (!res.ok || !data.ok) {
        throw new Error(data.error || `Error HTTP ${res.status}`);
    }
    return data;
}

async function checkSession() {
    try {
        const res = await fetch(`${API_BASE}/me.php`, { credentials: 'include' });
        const data = await res.json();
        if (data.ok) {
            window.location.href = 'index.html';
        }
    } catch { /* sin backend o sin sesión, mostrar formulario normal */ }
}

els.loginForm.addEventListener('submit', async (e) => {
    e.preventDefault();
    els.loginError.textContent = '';
    const username = document.getElementById('loginUsername').value.trim();
    const password = document.getElementById('loginPassword').value;
    const submitBtn = els.loginForm.querySelector('.auth-submit');

    submitBtn.disabled = true;
    submitBtn.textContent = 'Entrando...';

    try {
        await callApi('login.php', { username, password });
        window.location.href = 'index.html';
    } catch (err) {
        els.loginError.textContent = err.message;
        submitBtn.disabled = false;
        submitBtn.textContent = 'Entrar';
    }
});

els.registerForm.addEventListener('submit', async (e) => {
    e.preventDefault();
    els.registerError.textContent = '';
    const username = document.getElementById('regUsername').value.trim();
    const password = document.getElementById('regPassword').value;
    const password2 = document.getElementById('regPassword2').value;
    const submitBtn = els.registerForm.querySelector('.auth-submit');

    if (password !== password2) {
        els.registerError.textContent = 'Las contraseñas no coinciden';
        return;
    }

    submitBtn.disabled = true;
    submitBtn.textContent = 'Creando...';

    try {
        await callApi('register.php', { username, password });
        window.location.href = 'index.html';
    } catch (err) {
        els.registerError.textContent = err.message;
        submitBtn.disabled = false;
        submitBtn.textContent = 'Crear cuenta';
    }
});

checkSession();
