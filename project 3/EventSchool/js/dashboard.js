/* ==========================================================
   EventSchool - Dashboard Module (dashboard.js)
   Live KPI statistics, Chart.js analytics, activity feed,
   upcoming events, recent registrations & interactive calendar
   ========================================================== */

const DashboardModule = {
  charts: {},
  calendarDate: new Date(),

  init() {
    document.getElementById('calPrevBtn')?.addEventListener('click', () => {
      this.calendarDate.setMonth(this.calendarDate.getMonth() - 1);
      this.renderCalendar();
    });
    document.getElementById('calNextBtn')?.addEventListener('click', () => {
      this.calendarDate.setMonth(this.calendarDate.getMonth() + 1);
      this.renderCalendar();
    });
  },

  render() {
    this.updateStats();
    this.renderCharts();
    this.renderUpcomingEvents();
    this.renderRecentRegistrations();
    this.renderRecentActivity();
    this.renderCalendar();
  },

  updateStats() {
    const events = DataStore.getEvents();
    const regs = DataStore.getRegistrations();
    const vols = DataStore.getVolunteers();
    const txns = DataStore.getTransactions();

    const upcoming = events.filter(isUpcomingEvent);
    const checkedIn = regs.filter(r => r.status === 'Checked In' || r.status === 'Checked Out').length;
    const completedTasks = vols.filter(v => v.taskCompleted).length;

    const totalIncome = txns.filter(t => t.type === 'Income').reduce((s, t) => s + Number(t.amount || 0), 0);
    const totalExpenses = txns.filter(t => t.type === 'Expense').reduce((s, t) => s + Number(t.amount || 0), 0);
    const balance = totalIncome - totalExpenses;
    const expPct = totalIncome > 0 ? Math.round((totalExpenses / totalIncome) * 100) : 0;

    document.getElementById('statTotalEvents').textContent = events.length;
    document.getElementById('statUpcomingEvents').textContent = upcoming.length;
    document.getElementById('statTotalRegs').textContent = regs.length;
    document.getElementById('statCheckedInSub').textContent = `${checkedIn} attended / checked in`;
    document.getElementById('statTotalVolunteers').textContent = vols.length;
    document.getElementById('statVolCompletedSub').textContent = `${completedTasks} of ${vols.length} tasks done`;
    document.getElementById('statTotalBudget').textContent = formatINR(totalIncome);

    const balEl = document.getElementById('statBalanceSub');
    balEl.textContent = `Balance: ${formatINR(balance)}`;
    balEl.className = `stat-trend ${balance >= 0 ? 'positive' : 'negative'}`;

    document.getElementById('statTotalExpenses').textContent = formatINR(totalExpenses);
    const expPctEl = document.getElementById('statExpensePctSub');
    expPctEl.textContent = `${expPct}% of total income`;
    expPctEl.className = `stat-trend ${expPct > 90 ? 'negative' : ''}`;

    // Sidebar badges
    const evBadge = document.getElementById('navEventsCount');
    const regBadge = document.getElementById('navRegsCount');
    if (evBadge) evBadge.textContent = events.length;
    if (regBadge) regBadge.textContent = regs.length;
  },

  destroyChart(name) {
    if (this.charts[name]) {
      this.charts[name].destroy();
      delete this.charts[name];
    }
  },

  renderCharts() {
    if (typeof Chart === 'undefined') return;
    const isDark = document.documentElement.getAttribute('data-theme') === 'dark';
    const textColor = isDark ? '#CBD5E1' : '#4B5563';
    const gridColor = isDark ? 'rgba(148,163,184,0.14)' : 'rgba(249,115,22,0.1)';

    const events = DataStore.getEvents();
    const txns = DataStore.getTransactions();

    // 1. Monthly Event Statistics (Bar)
    this.destroyChart('monthly');
    const monthLabels = [];
    const monthCounts = [];
    const now = new Date();
    for (let i = 0; i < 6; i++) {
      const d = new Date(now.getFullYear(), now.getMonth() + i, 1);
      const label = d.toLocaleDateString('en-IN', { month: 'short', year: '2-digit' });
      const ym = `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}`;
      monthLabels.push(label);
      monthCounts.push(events.filter(ev => (ev.date || '').startsWith(ym)).length);
    }

    const monthlyCtx = document.getElementById('monthlyEventsChart');
    if (monthlyCtx) {
      this.charts.monthly = new Chart(monthlyCtx, {
        type: 'bar',
        data: {
          labels: monthLabels,
          datasets: [{
            label: 'Scheduled Events',
            data: monthCounts,
            backgroundColor: '#F97316',
            hoverBackgroundColor: '#EA580C',
            borderRadius: 8,
            maxBarThickness: 42
          }]
        },
        options: {
          responsive: true,
          maintainAspectRatio: false,
          plugins: {
            legend: { display: false }
          },
          scales: {
            x: { ticks: { color: textColor }, grid: { display: false } },
            y: { beginAtZero: true, ticks: { stepSize: 1, color: textColor }, grid: { color: gridColor } }
          }
        }
      });
    }

    // 2. Category Distribution (Doughnut)
    this.destroyChart('category');
    const catCounts = EVENT_CATEGORIES.map(cat => events.filter(e => e.category === cat).length);
    const catCtx = document.getElementById('categoryChart');
    if (catCtx) {
      this.charts.category = new Chart(catCtx, {
        type: 'doughnut',
        data: {
          labels: EVENT_CATEGORIES,
          datasets: [{
            data: catCounts,
            backgroundColor: ['#F97316', '#7C3AED', '#16A34A', '#2563EB', '#D97706', '#DC2626'],
            borderWidth: 2,
            borderColor: isDark ? '#1E293B' : '#FFFFFF'
          }]
        },
        options: {
          responsive: true,
          maintainAspectRatio: false,
          cutout: '62%',
          plugins: {
            legend: {
              position: 'bottom',
              labels: { color: textColor, boxWidth: 12, padding: 12, font: { size: 11 } }
            }
          }
        }
      });
    }

    // 3. Budget Overview (Income vs Expenses per event)
    this.destroyChart('budget');
    const topEvents = events.slice(0, 5);
    const labels = topEvents.map(e => e.title.length > 14 ? e.title.slice(0, 14) + '…' : e.title);
    const incomes = topEvents.map(e => txns.filter(t => t.eventId === e.id && t.type === 'Income').reduce((s, t) => s + Number(t.amount), 0));
    const expenses = topEvents.map(e => txns.filter(t => t.eventId === e.id && t.type === 'Expense').reduce((s, t) => s + Number(t.amount), 0));

    const budCtx = document.getElementById('dashboardBudgetChart');
    if (budCtx) {
      this.charts.budget = new Chart(budCtx, {
        type: 'bar',
        data: {
          labels,
          datasets: [
            { label: 'Income (₹)', data: incomes, backgroundColor: '#16A34A', borderRadius: 6 },
            { label: 'Expense (₹)', data: expenses, backgroundColor: '#F97316', borderRadius: 6 }
          ]
        },
        options: {
          responsive: true,
          maintainAspectRatio: false,
          plugins: {
            legend: { position: 'top', labels: { color: textColor, boxWidth: 12 } }
          },
          scales: {
            x: { ticks: { color: textColor, font: { size: 10 } }, grid: { display: false } },
            y: { beginAtZero: true, ticks: { color: textColor }, grid: { color: gridColor } }
          }
        }
      });
    }
  },

  renderUpcomingEvents() {
    const container = document.getElementById('upcomingEventsList');
    if (!container) return;
    const upcoming = DataStore.getEvents()
      .filter(isUpcomingEvent)
      .sort((a, b) => a.date.localeCompare(b.date))
      .slice(0, 4);

    if (!upcoming.length) {
      container.innerHTML = `<div class="empty-state" style="padding:24px;"><i class="fa-regular fa-calendar-xmark"></i><p>No upcoming events scheduled.</p></div>`;
      return;
    }

    const regs = DataStore.getRegistrations();
    container.innerHTML = upcoming.map(ev => {
      const count = regs.filter(r => r.eventId === ev.id).length;
      return `
        <div class="mini-item" style="cursor:pointer;" onclick="EventsModule.showDetails('${ev.id}')">
          <div class="mini-item-icon"><i class="fa-solid fa-calendar-star"></i></div>
          <div class="mini-item-info">
            <strong>${escapeHtml(ev.title)}</strong>
            <small>${formatDate(ev.date)} • ${escapeHtml(ev.venue)}</small>
          </div>
          <span class="badge badge-orange">${count}/${ev.maxParticipants}</span>
        </div>
      `;
    }).join('');
  },

  renderRecentRegistrations() {
    const container = document.getElementById('recentRegistrationsList');
    if (!container) return;
    const regs = DataStore.getRegistrations().slice(-5).reverse();

    if (!regs.length) {
      container.innerHTML = `<div class="empty-state" style="padding:24px;"><i class="fa-regular fa-user"></i><p>No registrations yet.</p></div>`;
      return;
    }

    container.innerHTML = regs.map(r => `
      <div class="mini-item">
        <div class="mini-item-icon"><i class="fa-solid fa-user"></i></div>
        <div class="mini-item-info">
          <strong>${escapeHtml(r.name)} <small class="text-muted">(${escapeHtml(r.type)})</small></strong>
          <small>${escapeHtml(DataStore.getEventTitle(r.eventId))}</small>
        </div>
        <span class="badge ${getStatusBadgeClass(r.status)}">${escapeHtml(r.status)}</span>
      </div>
    `).join('');
  },

  renderRecentActivity() {
    const container = document.getElementById('recentActivityList');
    if (!container) return;
    const acts = DataStore.getActivities().slice(0, 5);
    if (!acts.length) {
      container.innerHTML = `<div class="empty-state" style="padding:24px;"><p>No recent activity.</p></div>`;
      return;
    }
    container.innerHTML = acts.map(a => `
      <div class="mini-item">
        <div class="mini-item-icon"><i class="fa-solid ${escapeHtml(a.icon || 'fa-bolt')}"></i></div>
        <div class="mini-item-info">
          <strong style="font-weight:500;">${escapeHtml(a.text)}</strong>
          <small>${escapeHtml(a.time)}</small>
        </div>
      </div>
    `).join('');
  },

  renderCalendar() {
    const grid = document.getElementById('calendarGrid');
    const label = document.getElementById('calMonthLabel');
    if (!grid || !label) return;

    const year = this.calendarDate.getFullYear();
    const month = this.calendarDate.getMonth();
    label.textContent = this.calendarDate.toLocaleDateString('en-IN', { month: 'long', year: 'numeric' });

    const firstDay = new Date(year, month, 1).getDay();
    const daysInMonth = new Date(year, month + 1, 0).getDate();
    const prevDays = new Date(year, month, 0).getDate();
    const todayStr = new Date().toISOString().split('T')[0];
    const events = DataStore.getEvents();

    const dayNames = ['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'];
    let html = dayNames.map(d => `<div class="cal-day-name">${d}</div>`).join('');

    for (let i = firstDay - 1; i >= 0; i--) {
      html += `<div class="cal-cell other-month"><span class="cal-date">${prevDays - i}</span></div>`;
    }

    for (let day = 1; day <= daysInMonth; day++) {
      const dateStr = `${year}-${String(month + 1).padStart(2, '0')}-${String(day).padStart(2, '0')}`;
      const dayEvents = events.filter(ev => ev.date === dateStr);
      const isToday = dateStr === todayStr ? 'today' : '';
      html += `
        <div class="cal-cell ${isToday}">
          <span class="cal-date">${day}</span>
          ${dayEvents.map(ev => `<div class="cal-event-pill" title="${escapeHtml(ev.title)}" onclick="EventsModule.showDetails('${ev.id}')">${escapeHtml(ev.title)}</div>`).join('')}
        </div>
      `;
    }

    const totalCells = firstDay + daysInMonth;
    const rem = totalCells % 7 === 0 ? 0 : 7 - (totalCells % 7);
    for (let i = 1; i <= rem; i++) {
      html += `<div class="cal-cell other-month"><span class="cal-date">${i}</span></div>`;
    }

    grid.innerHTML = html;
  }
};
