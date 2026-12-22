/* ==========================================================
   EventSchool - School Event Management System (WD-SCH-005)
   Simulated Frontend Authentication (auth.js)
   NOTE: Demonstration authentication using LocalStorage only.
   Not intended for production security.
   ========================================================== */

const Auth = {
  getUsers() {
    try {
      return JSON.parse(localStorage.getItem(STORAGE_KEYS.USERS)) || [];
    } catch {
      return [];
    }
  },

  saveUsers(users) {
    localStorage.setItem(STORAGE_KEYS.USERS, JSON.stringify(users));
  },

  getCurrentUser() {
    try {
      const fromLocal = localStorage.getItem(STORAGE_KEYS.CURRENT_USER);
      if (fromLocal) return JSON.parse(fromLocal);
      const fromSession = sessionStorage.getItem(STORAGE_KEYS.CURRENT_USER);
      if (fromSession) return JSON.parse(fromSession);
      return null;
    } catch {
      return null;
    }
  },

  setCurrentUser(user, remember = true) {
    const safeUser = {
      id: user.id,
      name: user.name,
      email: user.email,
      role: user.role
    };
    if (remember) {
      localStorage.setItem(STORAGE_KEYS.CURRENT_USER, JSON.stringify(safeUser));
      sessionStorage.removeItem(STORAGE_KEYS.CURRENT_USER);
    } else {
      sessionStorage.setItem(STORAGE_KEYS.CURRENT_USER, JSON.stringify(safeUser));
      localStorage.removeItem(STORAGE_KEYS.CURRENT_USER);
    }
  },

  logout() {
    localStorage.removeItem(STORAGE_KEYS.CURRENT_USER);
    sessionStorage.removeItem(STORAGE_KEYS.CURRENT_USER);
    window.location.href = 'login.html';
  },

  login(email, password, remember = true) {
    const users = this.getUsers();
    const matched = users.find(
      u => u.email.toLowerCase() === email.trim().toLowerCase() && u.password === password
    );
    if (!matched) {
      return { ok: false, message: 'Invalid email or password. Try a demo account below.' };
    }
    this.setCurrentUser(matched, remember);
    return { ok: true, user: matched };
  },

  register({ name, email, password, role }) {
    const users = this.getUsers();
    const exists = users.some(u => u.email.toLowerCase() === email.trim().toLowerCase());
    if (exists) {
      return { ok: false, message: 'An account with this email already exists.' };
    }
    const newUser = {
      id: generateId('usr'),
      name: name.trim(),
      email: email.trim().toLowerCase(),
      password,
      role: role || 'Coordinator'
    };
    users.push(newUser);
    this.saveUsers(users);
    this.setCurrentUser(newUser, true);
    return { ok: true, user: newUser };
  },

  requireAuth() {
    const user = this.getCurrentUser();
    if (!user) {
      window.location.href = 'login.html';
      return null;
    }
    return user;
  },

  // Define visible navigation sections per role
  canAccessSection(role, section) {
    if (role === 'Admin') return true;
    if (role === 'Coordinator') {
      return section !== 'settings';
    }
    // Volunteer role
    return ['dashboard', 'events', 'registrations', 'schedule', 'volunteers', 'gallery'].includes(section);
  }
};

// Theme toggle helper available on login/register pages too
function initAuthTheme() {
  const saved = localStorage.getItem(STORAGE_KEYS.THEME) || 'light';
  document.documentElement.setAttribute('data-theme', saved);
  const btn = document.getElementById('authThemeBtn');
  if (btn) {
    const icon = btn.querySelector('i');
    if (icon) icon.className = saved === 'dark' ? 'fa-solid fa-sun' : 'fa-solid fa-moon';
    btn.addEventListener('click', () => {
      const next = document.documentElement.getAttribute('data-theme') === 'dark' ? 'light' : 'dark';
      document.documentElement.setAttribute('data-theme', next);
      localStorage.setItem(STORAGE_KEYS.THEME, next);
      if (icon) icon.className = next === 'dark' ? 'fa-solid fa-sun' : 'fa-solid fa-moon';
    });
  }
}

function showAuthToast(message, type = 'error') {
  let container = document.getElementById('toastContainer');
  if (!container) {
    container = document.createElement('div');
    container.id = 'toastContainer';
    container.className = 'toast-container';
    document.body.appendChild(container);
  }
  const icons = {
    success: 'fa-circle-check',
    error: 'fa-circle-exclamation',
    info: 'fa-circle-info'
  };
  const toast = document.createElement('div');
  toast.className = `toast ${type}`;
  toast.innerHTML = `<i class="fa-solid ${icons[type] || icons.info}"></i><span>${escapeHtml(message)}</span>`;
  container.appendChild(toast);
  setTimeout(() => toast.remove(), 3500);
}

// Auto-wire Login and Register forms when on those pages
document.addEventListener('DOMContentLoaded', () => {
  initAuthTheme();

  // Password visibility toggles
  document.querySelectorAll('.toggle-pw').forEach(btn => {
    btn.addEventListener('click', () => {
      const target = document.getElementById(btn.dataset.target);
      if (!target) return;
      const isPw = target.type === 'password';
      target.type = isPw ? 'text' : 'password';
      btn.innerHTML = isPw ? '<i class="fa-regular fa-eye-slash"></i>' : '<i class="fa-regular fa-eye"></i>';
    });
  });

  // Login Form
  const loginForm = document.getElementById('loginForm');
  if (loginForm) {
    // Quick demo buttons
    document.querySelectorAll('.demo-btn').forEach(btn => {
      btn.addEventListener('click', () => {
        document.getElementById('loginEmail').value = btn.dataset.email;
        document.getElementById('loginPassword').value = 'password123';
      });
    });

    loginForm.addEventListener('submit', (e) => {
      e.preventDefault();
      const email = document.getElementById('loginEmail').value;
      const password = document.getElementById('loginPassword').value;
      const remember = document.getElementById('rememberMe').checked;

      if (!email.trim() || !password) {
        showAuthToast('Please enter both email and password.', 'error');
        return;
      }

      const res = Auth.login(email, password, remember);
      if (!res.ok) {
        showAuthToast(res.message, 'error');
        return;
      }
      showAuthToast(`Welcome back, ${res.user.name}!`, 'success');
      setTimeout(() => { window.location.href = 'index.html'; }, 550);
    });
  }

  // Register Form
  const registerForm = document.getElementById('registerForm');
  if (registerForm) {
    registerForm.addEventListener('submit', (e) => {
      e.preventDefault();
      const name = document.getElementById('regName').value;
      const email = document.getElementById('regEmail').value;
      const password = document.getElementById('regPassword').value;
      const confirm = document.getElementById('regConfirmPassword').value;
      const role = document.getElementById('regRole').value;

      if (name.trim().length < 2) {
        showAuthToast('Please enter your full name.', 'error');
        return;
      }
      if (!email.includes('@')) {
        showAuthToast('Please enter a valid email address.', 'error');
        return;
      }
      if (password.length < 6) {
        showAuthToast('Password must be at least 6 characters.', 'error');
        return;
      }
      if (password !== confirm) {
        showAuthToast('Passwords do not match.', 'error');
        return;
      }

      const res = Auth.register({ name, email, password, role });
      if (!res.ok) {
        showAuthToast(res.message, 'error');
        return;
      }
      showAuthToast('Account created! Redirecting to dashboard...', 'success');
      setTimeout(() => { window.location.href = 'index.html'; }, 650);
    });
  }
});
