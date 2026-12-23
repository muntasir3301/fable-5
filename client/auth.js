const USER_KEY = 'fable5_user';
const TOKEN_KEY = 'fable5_token';
const ACCOUNTS_KEY = 'fable5_accounts';
const DEFAULT_ACCOUNT = {
  name: 'Fable-5 User',
  email: 'fable5@gmail.com',
  password: 'password123',
};
const PROTECTED_PAGES = new Set([
  'simulator.html',
  'protocol.html',
  'courses.html',
  'course.html',
  'quiz.html',
  'quiz-play.html',
  'reference.html',
]);

function getCurrentPage() {
  return (window.location.pathname || '').split('/').pop().toLowerCase();
}

function isLoggedIn() {
  const user = getSavedUser();
  return Boolean(user && typeof user.email === 'string' && user.email.trim());
}

function getSafeNextParam() {
  const params = new URLSearchParams(window.location.search || '');
  const next = (params.get('next') || '').trim();
  if (!/^[a-z0-9-]+\.html(\?[^#]*)?$/i.test(next)) return '';
  const base = next.split('?')[0].toLowerCase();
  if (base === 'login.html' || base === 'register.html') return '';
  return next;
}

function getSafeNextUrl() {
  return getSafeNextParam() || 'index.html';
}

function buildLoginUrl(target) {
  return 'login.html?next=' + encodeURIComponent(target);
}

function enforcePageGuard() {
  const page = getCurrentPage();
  if (PROTECTED_PAGES.has(page) && !isLoggedIn()) {
    const target = page + (window.location.search || '');
    window.location.replace(buildLoginUrl(target));
    return true;
  }
  return false;
}

function initProtectedLinkGuard() {
  document.addEventListener('click', (e) => {
    if (isLoggedIn()) return;
    const link = e.target && e.target.closest ? e.target.closest('a[href]') : null;
    if (!link) return;

    const href = (link.getAttribute('href') || '').trim();
    if (!href || /^(https?:|mailto:|#)/i.test(href)) return;

    const target = href.split('#')[0];
    const file = target.split('?')[0].split('/').pop().toLowerCase();
    if (!PROTECTED_PAGES.has(file)) return;

    e.preventDefault();
    window.location.href = buildLoginUrl(target);
  });
}

function syncAuthSwitchLink() {
  const next = getSafeNextParam();
  if (!next) return;
  const switchLink = document.querySelector('.auth-switch a[href]');
  if (!switchLink) return;
  const base = switchLink.getAttribute('href').split('?')[0];
  switchLink.setAttribute('href', `${base}?next=${encodeURIComponent(next)}`);
}

function saveAccounts(accounts) {
  try {
    localStorage.setItem(ACCOUNTS_KEY, JSON.stringify(accounts));
  } catch {
    // Ignore storage quota or private mode errors
  }
}

function getAccounts() {
  let accounts = [];
  try {
    const raw = localStorage.getItem(ACCOUNTS_KEY);
    const parsed = raw ? JSON.parse(raw) : [];
    if (Array.isArray(parsed)) {
      accounts = parsed;
    }
  } catch {
    accounts = [];
  }

  const hasDefault = accounts.some(
    (a) => a && typeof a.email === 'string' && a.email.toLowerCase() === DEFAULT_ACCOUNT.email
  );
  if (!hasDefault) {
    accounts.unshift({ ...DEFAULT_ACCOUNT });
    saveAccounts(accounts);
  }
  return accounts;
}

function getSavedUser() {
  try {
    const raw = localStorage.getItem(USER_KEY);
    return raw ? JSON.parse(raw) : null;
  } catch {
    return null;
  }
}

function saveSession(user) {
  try {
    localStorage.setItem(USER_KEY, JSON.stringify(user));
    localStorage.removeItem(TOKEN_KEY);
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
  if (getSafeNextParam()) {
    showMessage(messageEl, 'Please sign in to access this page.', 'error');
  }
  syncAuthSwitchLink();

  form.addEventListener('submit', (e) => {
    e.preventDefault();

    const email = document.getElementById('login-email').value.trim().toLowerCase();
    const password = document.getElementById('login-password').value;

    if (!email || !password) {
      showMessage(messageEl, 'Please enter both your email and password.', 'error');
      return;
    }

    const match = getAccounts().find(
      (a) => a && typeof a.email === 'string' && a.email.toLowerCase() === email && a.password === password
    );

    if (!match) {
      showMessage(messageEl, 'Invalid email or password.', 'error');
      return;
    }

    saveSession({ name: match.name, email: match.email });
    showMessage(messageEl, 'Login successful! Redirecting...', 'success');
    updateAuthNav();

    const nextUrl = getSafeNextUrl();
    setTimeout(() => {
      window.location.href = nextUrl;
    }, 500);
  });
}

function initRegisterForm() {
  const form = document.getElementById('registerForm');
  if (!form) return;

  const messageEl = document.getElementById('authMessage');
  syncAuthSwitchLink();

  form.addEventListener('submit', (e) => {
    e.preventDefault();

    const name = document.getElementById('register-name').value.trim();
    const email = document.getElementById('register-email').value.trim().toLowerCase();
    const password = document.getElementById('register-password').value;

    if (!name || !email || password.length < 6) {
      showMessage(
        messageEl,
        'Please enter your name, a valid email, and a password of at least 6 characters.',
        'error'
      );
      return;
    }

    const accounts = getAccounts();
    const exists = accounts.some(
      (a) => a && typeof a.email === 'string' && a.email.toLowerCase() === email
    );

    if (exists) {
      showMessage(messageEl, 'An account with this email already exists.', 'error');
      return;
    }

    accounts.push({ name, email, password });
    saveAccounts(accounts);
    saveSession({ name, email });
    showMessage(messageEl, 'Account created successfully! Redirecting...', 'success');
    updateAuthNav();

    const nextUrl = getSafeNextUrl();
    setTimeout(() => {
      window.location.href = nextUrl;
    }, 500);
  });
}

function initPasswordToggles() {
  document.querySelectorAll('.password-toggle[data-target]').forEach((btn) => {
    const input = document.getElementById(btn.dataset.target);
    if (!input) return;

    btn.addEventListener('click', () => {
      const showing = input.type === 'text';
      input.type = showing ? 'password' : 'text';
      btn.textContent = showing ? 'Show' : 'Hide';
      btn.setAttribute('aria-label', showing ? 'Show password' : 'Hide password');
      btn.setAttribute('aria-pressed', String(!showing));
    });
  });
}

const isRedirectingToLogin = enforcePageGuard();

if (!isRedirectingToLogin) {
  document.addEventListener('DOMContentLoaded', () => {
    getAccounts();
    updateAuthNav();
    initProtectedLinkGuard();
    initPasswordToggles();
    initLoginForm();
    initRegisterForm();
  });
}
