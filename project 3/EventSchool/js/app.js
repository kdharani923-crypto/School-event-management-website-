/* ==========================================================
   EventSchool - Main Application Controller (app.js)
   SPA navigation, auth guard, role-based menu, theme toggle,
   global search, notifications, modals, confirm dialog & toasts
   ========================================================== */

const App = {
  currentUser: null,
  confirmCallback: null,

  init() {
    // 1. Protect dashboard from unauthenticated users
    this.currentUser = Auth.requireAuth();
    if (!this.currentUser) return;

    // 2. Apply saved theme
    this.initTheme();

    // 3. Render user profile & role-based navigation
    this.applyUserUI();

    // 4. Bind navigation & shell events
    this.bindNavigation();
    this.bindDropdowns();
    this.bindModals();
    this.bindSettings();
    this.renderNotifications();

    // 5. Initialize all feature modules
    DashboardModule.init();
    EventsModule.init();
    RegistrationsModule.init();
    ScheduleModule.init();
    ResourcesModule.init();
    VolunteersModule.init();
    BudgetModule.init();
    GalleryModule.init();
    ReportsModule.init();

    // 6. Populate dropdowns & render initial dashboard
    this.refreshAllDropdowns();
    DashboardModule.render();
  },

  applyUserUI() {
    const u = this.currentUser;
    const initials = u.name.split(' ').map(p => p[0]).join('').slice(0, 2).toUpperCase();

    document.getElementById('sidebarAvatar').textContent = initials;
    document.getElementById('topbarAvatar').textContent = initials;
    document.getElementById('sidebarUserName').textContent = u.name;
    document.getElementById('sidebarUserRole').textContent = u.role;
    document.getElementById('topbarUserName').textContent = u.name.split(' ')[0];
    document.getElementById('profileMenuName').textContent = u.name;
    document.getElementById('profileMenuEmail').textContent = u.email;

    // Show/hide nav items based on role
    document.querySelectorAll('#sidebarNav .nav-item').forEach(btn => {
      const section = btn.dataset.section;
      const allowed = Auth.canAccessSection(u.role, section);
      btn.style.display = allowed ? 'flex' : 'none';
    });

    if (!Auth.canAccessSection(u.role, 'create-event')) {
      const dashBtn = document.getElementById('dashCreateEventBtn');
      if (dashBtn) dashBtn.style.display = 'none';
    }
  },

  bindNavigation() {
    const sidebar = document.getElementById('sidebar');
    const overlay = document.getElementById('sidebarOverlay');

    const closeMobile = () => {
      sidebar?.classList.remove('open');
      overlay?.classList.remove('open');
    };

    document.getElementById('mobileMenuBtn')?.addEventListener('click', () => {
      sidebar?.classList.toggle('open');
      overlay?.classList.toggle('open');
    });
    overlay?.addEventListener('click', closeMobile);

    document.querySelectorAll('#sidebarNav .nav-item').forEach(btn => {
      btn.addEventListener('click', () => {
        this.navigate(btn.dataset.section);
        closeMobile();
      });
    });

    // Delegate [data-nav] shortcut buttons
    document.querySelectorAll('[data-nav]').forEach(el => {
      el.addEventListener('click', () => {
        this.navigate(el.dataset.nav);
        this.closeAllDropdowns();
      });
    });

    // Global search redirects to Events section and filters
    const globalSearch = document.getElementById('globalSearchInput');
    globalSearch?.addEventListener('input', (e) => {
      const val = e.target.value;
      const evSearch = document.getElementById('eventSearchInput');
      if (evSearch) evSearch.value = val;
      if (val.trim().length > 0 && !document.getElementById('section-events').classList.contains('active')) {
        this.navigate('events');
      } else {
        EventsModule.render();
      }
    });

    // Logout buttons
    ['sidebarLogoutBtn', 'topbarLogoutBtn', 'settingsLogoutBtn'].forEach(id => {
      document.getElementById(id)?.addEventListener('click', () => {
        this.confirm('Sign Out', 'Are you sure you want to log out of EventSchool?', () => Auth.logout(), 'Logout');
      });
    });
  },

  navigate(section) {
    if (!Auth.canAccessSection(this.currentUser.role, section)) {
      this.toast(`Your role (${this.currentUser.role}) does not have access to "${section}".`, 'warning');
      return;
    }

    document.querySelectorAll('.page-section').forEach(sec => sec.classList.remove('active'));
    const target = document.getElementById(`section-${section}`);
    if (target) target.classList.add('active');

    document.querySelectorAll('#sidebarNav .nav-item').forEach(btn => {
      btn.classList.toggle('active', btn.dataset.section === section);
    });

    // Render corresponding module data fresh
    switch (section) {
      case 'dashboard': DashboardModule.render(); break;
      case 'events': EventsModule.render(); break;
      case 'registrations': RegistrationsModule.render(); break;
      case 'schedule': ScheduleModule.render(); break;
      case 'resources': ResourcesModule.render(); break;
      case 'volunteers': VolunteersModule.render(); break;
      case 'budget': BudgetModule.render(); break;
      case 'gallery': GalleryModule.render(); break;
      case 'reports': ReportsModule.render(); break;
    }

    window.scrollTo({ top: 0, behavior: 'smooth' });
  },

  refreshAllDropdowns() {
    RegistrationsModule.refreshDropdowns();
    ScheduleModule.refreshDropdowns();
    ResourcesModule.refreshDropdowns();
    VolunteersModule.refreshDropdowns();
    BudgetModule.refreshDropdowns();
    GalleryModule.refreshDropdowns();
    ReportsModule.refreshDropdowns();
  },

  initTheme() {
    const saved = localStorage.getItem(STORAGE_KEYS.THEME) || 'light';
    this.setTheme(saved);

    document.getElementById('themeToggleBtn')?.addEventListener('click', () => {
      const next = document.documentElement.getAttribute('data-theme') === 'dark' ? 'light' : 'dark';
      this.setTheme(next);
    });
    document.getElementById('settingsDarkModeToggle')?.addEventListener('change', (e) => {
      this.setTheme(e.target.checked ? 'dark' : 'light');
    });
  },

  setTheme(theme) {
    document.documentElement.setAttribute('data-theme', theme);
    localStorage.setItem(STORAGE_KEYS.THEME, theme);

    const icon = document.querySelector('#themeToggleBtn i');
    if (icon) icon.className = theme === 'dark' ? 'fa-solid fa-sun' : 'fa-solid fa-moon';
    const toggle = document.getElementById('settingsDarkModeToggle');
    if (toggle) toggle.checked = theme === 'dark';

    // Re-render charts so grid/axis colors match theme
    if (document.getElementById('section-dashboard')?.classList.contains('active')) {
      DashboardModule.renderCharts();
    }
    if (document.getElementById('section-budget')?.classList.contains('active')) {
      BudgetModule.render();
    }
  },

  bindDropdowns() {
    const notifBtn = document.getElementById('notifBtn');
    const notifMenu = document.getElementById('notifDropdown');
    const profileBtn = document.getElementById('profileBtn');
    const profileMenu = document.getElementById('profileDropdown');

    notifBtn?.addEventListener('click', (e) => {
      e.stopPropagation();
      profileMenu?.classList.remove('open');
      notifMenu?.classList.toggle('open');
    });

    profileBtn?.addEventListener('click', (e) => {
      e.stopPropagation();
      notifMenu?.classList.remove('open');
      profileMenu?.classList.toggle('open');
    });

    document.getElementById('clearNotifBtn')?.addEventListener('click', () => {
      document.getElementById('notifDot').style.display = 'none';
      this.toast('All notifications marked as read.', 'info');
    });

    document.addEventListener('click', () => this.closeAllDropdowns());
  },

  closeAllDropdowns() {
    document.querySelectorAll('.dropdown-menu').forEach(m => m.classList.remove('open'));
  },

  renderNotifications() {
    const list = document.getElementById('notifList');
    if (!list) return;
    const notes = DataStore.getNotifications();
    list.innerHTML = notes.map(n => `
      <div class="notif-item">
        <div class="notif-icon"><i class="fa-solid ${escapeHtml(n.icon)}"></i></div>
        <div class="notif-body">
          <p>${escapeHtml(n.text)}</p>
          <small>${escapeHtml(n.time)}</small>
        </div>
      </div>
    `).join('');
  },

  bindModals() {
    document.querySelectorAll('[data-close-modal]').forEach(btn => {
      btn.addEventListener('click', () => this.closeModal(btn.dataset.closeModal));
    });
    document.querySelectorAll('.modal-backdrop').forEach(backdrop => {
      backdrop.addEventListener('click', (e) => {
        if (e.target === backdrop) backdrop.classList.remove('open');
      });
    });
    document.getElementById('confirmModalOkBtn')?.addEventListener('click', () => {
      const cb = this.confirmCallback;
      this.confirmCallback = null;
      this.closeModal('confirmModal');
      if (typeof cb === 'function') cb();
    });
  },

  openModal(id) {
    document.getElementById(id)?.classList.add('open');
  },

  closeModal(id) {
    document.getElementById(id)?.classList.remove('open');
  },

  confirm(title, message, onConfirm, okLabel = 'Confirm') {
    document.getElementById('confirmModalTitle').textContent = title;
    document.getElementById('confirmModalMessage').textContent = message;
    document.getElementById('confirmModalOkBtn').textContent = okLabel;
    this.confirmCallback = onConfirm;
    this.openModal('confirmModal');
  },

  bindSettings() {
    document.getElementById('resetDemoDataBtn')?.addEventListener('click', () => {
      this.confirm(
        'Reset Sample Data',
        'Restore all default events, registrations, schedules, resources, volunteers, budget transactions, and gallery photos?',
        () => {
          DataStore.resetAllData();
          this.refreshAllDropdowns();
          DashboardModule.render();
          this.toast('Default demonstration data restored!', 'success');
        },
        'Reset Data'
      );
    });
  },

  toast(message, type = 'info') {
    const container = document.getElementById('toastContainer');
    if (!container) return;
    const icons = {
      success: 'fa-circle-check',
      error: 'fa-circle-exclamation',
      warning: 'fa-triangle-exclamation',
      info: 'fa-circle-info'
    };
    const toast = document.createElement('div');
    toast.className = `toast ${type}`;
    toast.innerHTML = `<i class="fa-solid ${icons[type] || icons.info}"></i><span>${escapeHtml(message)}</span>`;
    container.appendChild(toast);
    setTimeout(() => {
      toast.style.opacity = '0';
      toast.style.transform = 'translateX(20px)';
      toast.style.transition = 'all 0.2s ease';
      setTimeout(() => toast.remove(), 220);
    }, 3400);
  }
};

document.addEventListener('DOMContentLoaded', () => App.init());
