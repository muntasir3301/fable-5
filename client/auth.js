const API_BASE = 'http://localhost:5000/api';
const USER_KEY = 'fable5_user';
const TOKEN_KEY = 'fable5_token';

function getSavedUser() {
  try {
    const raw = localStorage.getItem(USER_KEY);
    return raw ? JSON.parse(raw) : null;
  } catch {
    return null;
  }
}

function saveSession(user, accessToken) {
  try {
    localStorage.setItem(USER_KEY, JSON.stringify(user));
    if (accessToken) {
      localStorage.setItem(TOKEN_KEY, accessToken);
    } else {
      localStorage.removeItem(TOKEN_KEY);
    }
  } catch {
    // Ignore storage quota or private mode errors
  }
}

function clearUser() {
  try {
    localStorage.removeItem(USER_KEY);
    localStorage.removeItem(TOKEN_KEY);
  } catch {
    // Ignore storage errors
  }
}

function showMessage(el, text, type) {
  if (!el) return;
  el.textContent = text;
  el.classList.remove('is-hidden', 'is-success', 'is-error');
  el.classList.add(type === 'success' ? 'is-success' : 'is-error');
}

async function postJson(path, body) {
  const res = await fetch(API_BASE + path, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(body),
  });

  const data = await res.json().catch(() => ({}));
  if (!res.ok) {
    throw new Error(data.error || data.message || 'Request failed');
  }
  return data;
}

function updateAuthNav() {
  const user = getSavedUser();
  if (!user || (!user.email && !user.name)) return;

  const nav = document.querySelector('header nav');
  if (!nav) return;

  const loginLink = nav.querySelector('a[href="login.html"]');
  const registerLink = nav.querySelector('a[href="register.html"]');
  if (loginLink) loginLink.classList.add('is-hidden');
  if (registerLink) registerLink.classList.add('is-hidden');

  if (!nav.querySelector('.nav-user')) {
    const badge = document.createElement('span');
    badge.className = 'nav-user';
    badge.textContent = user.name || user.email;
    nav.appendChild(badge);
  }

  if (!nav.querySelector('.nav-logout-btn')) {
    const logoutBtn = document.createElement('button');
    logoutBtn.type = 'button';
    logoutBtn.className = 'nav-logout-btn';
    logoutBtn.textContent = 'Logout';
    logoutBtn.addEventListener('click', () => {
      clearUser();
      window.location.reload();
    });
    nav.appendChild(logoutBtn);
  }
}

function initLoginForm() {
  const form = document.getElementById('loginForm');
  if (!form) return;

  const messageEl = document.getElementById('authMessage');
  const submitBtn = form.querySelector('button[type="submit"]');
  const defaultBtnText = submitBtn ? submitBtn.textContent : 'Sign In';

  form.addEventListener('submit', async (e) => {
    e.preventDefault();

    const email = document.getElementById('login-email').value.trim();
    const password = document.getElementById('login-password').value;

    if (!email || !password) {
      showMessage(messageEl, 'Please enter both your email and password.', 'error');
      return;
    }

    if (submitBtn) {
      submitBtn.disabled = true;
      submitBtn.textContent = 'Signing in...';
    }

    try {
      const data = await postJson('/auth/login', { email, password });
      saveSession(data.user || { email }, data.accessToken || null);
      showMessage(messageEl, `${data.message || 'Login successful!'} Redirecting...`, 'success');
      updateAuthNav();

      setTimeout(() => {
        window.location.href = 'index.html';
      }, 700);
    } catch (err) {
      const msg =
        err instanceof TypeError
          ? 'Cannot reach the server. Please make sure the backend is running on http://localhost:5000.'
          : err.message;
      showMessage(messageEl, msg, 'error');
      if (submitBtn) {
        submitBtn.disabled = false;
        submitBtn.textContent = defaultBtnText;
      }
    }
  });
}

function initRegisterForm() {
  const form = document.getElementById('registerForm');
  if (!form) return;

  const messageEl = document.getElementById('authMessage');
  const submitBtn = form.querySelector('button[type="submit"]');
  const defaultBtnText = submitBtn ? submitBtn.textContent : 'Create Account';

  form.addEventListener('submit', async (e) => {
    e.preventDefault();

    const name = document.getElementById('register-name').value.trim();
    const email = document.getElementById('register-email').value.trim();
    const password = document.getElementById('register-password').value;

    if (!name || !email || password.length < 6) {
      showMessage(
        messageEl,
        'Please enter your name, a valid email, and a password of at least 6 characters.',
        'error'
      );
      return;
    }

    if (submitBtn) {
      submitBtn.disabled = true;
      submitBtn.textContent = 'Creating account...';
    }

    try {
      const data = await postJson('/auth/register', { name, email, password });

      if (data.needsEmailConfirmation) {
        showMessage(
          messageEl,
          data.message || 'Account created! Please check your email to confirm your account.',
          'success'
        );
        form.reset();
        if (submitBtn) {
          submitBtn.disabled = false;
          submitBtn.textContent = defaultBtnText;
        }
        return;
      }

      saveSession(data.user || { name, email }, data.accessToken || null);
      showMessage(messageEl, `${data.message || 'Account created!'} Redirecting...`, 'success');
      updateAuthNav();

      setTimeout(() => {
        window.location.href = 'index.html';
      }, 700);
    } catch (err) {
      const msg =
        err instanceof TypeError
          ? 'Cannot reach the server. Please make sure the backend is running on http://localhost:5000.'
          : err.message;
      showMessage(messageEl, msg, 'error');
      if (submitBtn) {
        submitBtn.disabled = false;
        submitBtn.textContent = defaultBtnText;
      }
    }
  });
}

document.addEventListener('DOMContentLoaded', () => {
  updateAuthNav();
  initLoginForm();
  initRegisterForm();
});
