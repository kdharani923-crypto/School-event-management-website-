/* ==========================================================
   EventSchool - Budget Tracking Module (budget.js)
   Income & expense CRUD in Indian Rupees (₹), charts, overspend alerts
   ========================================================== */

const BudgetModule = {
  charts: {},

  init() {
    const catSelect = document.getElementById('txnCategory');
    if (catSelect) {
      catSelect.innerHTML = EXPENSE_CATEGORIES.map(c => `<option value="${escapeHtml(c)}">${escapeHtml(c)}</option>`).join('');
    }
    const dateEl = document.getElementById('txnDate');
    if (dateEl) dateEl.value = new Date().toISOString().split('T')[0];

    document.getElementById('budgetForm')?.addEventListener('submit', (e) => {
      e.preventDefault();
      this.handleSave();
    });
    document.getElementById('cancelEditTxnBtn')?.addEventListener('click', () => this.resetForm());
    document.getElementById('txnEventFilter')?.addEventListener('change', () => this.renderTransactions());
    document.getElementById('txnTypeFilter')?.addEventListener('change', () => this.renderTransactions());
  },

  refreshDropdowns() {
    populateEventSelect('txnEventSelect', false);
    populateEventSelect('txnEventFilter', true, 'All Events');
  },

  render() {
    this.refreshDropdowns();
    const txns = DataStore.getTransactions();
    const events = DataStore.getEvents();

    const income = txns.filter(t => t.type === 'Income').reduce((s, t) => s + Number(t.amount || 0), 0);
    const expense = txns.filter(t => t.type === 'Expense').reduce((s, t) => s + Number(t.amount || 0), 0);
    const balance = income - expense;

    document.getElementById('budTotalIncome').textContent = formatINR(income);
    document.getElementById('budTotalExpenses').textContent = formatINR(expense);
    const balEl = document.getElementById('budBalance');
    balEl.textContent = formatINR(balance);
    balEl.className = `stat-value ${balance < 0 ? 'text-danger' : 'text-success'}`;

    // Overspending Alerts
    const overspentEvents = events.filter(ev => {
      const evInc = txns.filter(t => t.eventId === ev.id && t.type === 'Income').reduce((s, t) => s + Number(t.amount), 0);
      const evExp = txns.filter(t => t.eventId === ev.id && t.type === 'Expense').reduce((s, t) => s + Number(t.amount), 0);
      const limit = Number(ev.budgetLimit || 0) || evInc;
      return limit > 0 && evExp > limit;
    });

    const alertBox = document.getElementById('overspendAlertContainer');
    if (alertBox) {
      alertBox.innerHTML = overspentEvents.map(ev => {
        const evExp = txns.filter(t => t.eventId === ev.id && t.type === 'Expense').reduce((s, t) => s + Number(t.amount), 0);
        const evInc = txns.filter(t => t.eventId === ev.id && t.type === 'Income').reduce((s, t) => s + Number(t.amount), 0);
        const limit = Number(ev.budgetLimit || 0) || evInc;
        return `
          <div class="alert-banner danger">
            <i class="fa-solid fa-triangle-exclamation"></i>
            <span><strong>Overspending Alert:</strong> "${escapeHtml(ev.title)}" has expenses of <strong>${formatINR(evExp)}</strong> exceeding its budget limit of <strong>${formatINR(limit)}</strong> by <strong>${formatINR(evExp - limit)}</strong>.</span>
          </div>`;
      }).join('');
    }

    this.renderEventSummary(events, txns);
    this.renderTransactions();
    this.renderCharts(events, txns);
  },

  renderEventSummary(events, txns) {
    const container = document.getElementById('eventBudgetSummaryContainer');
    if (!container) return;

    container.innerHTML = `
      <table class="data-table">
        <thead>
          <tr>
            <th>Event</th>
            <th>Budget Limit</th>
            <th>Income</th>
            <th>Expenses</th>
            <th>Remaining</th>
            <th>Status</th>
          </tr>
        </thead>
        <tbody>
          ${events.map(ev => {
            const inc = txns.filter(t => t.eventId === ev.id && t.type === 'Income').reduce((s, t) => s + Number(t.amount), 0);
            const exp = txns.filter(t => t.eventId === ev.id && t.type === 'Expense').reduce((s, t) => s + Number(t.amount), 0);
            const limit = Number(ev.budgetLimit || 0) || inc;
            const rem = inc - exp;
            const isOver = limit > 0 && exp > limit;
            return `
              <tr>
                <td><strong>${escapeHtml(ev.title)}</strong></td>
                <td>${limit > 0 ? formatINR(limit) : '—'}</td>
                <td class="text-success fw-bold">${formatINR(inc)}</td>
                <td class="text-danger fw-bold">${formatINR(exp)}</td>
                <td class="${rem < 0 ? 'text-danger' : ''} fw-bold">${formatINR(rem)}</td>
                <td><span class="badge ${isOver ? 'badge-red' : 'badge-green'}">${isOver ? 'Overspent' : 'On Track'}</span></td>
              </tr>`;
          }).join('')}
        </tbody>
      </table>`;
  },

  renderTransactions() {
    const container = document.getElementById('transactionsTableContainer');
    if (!container) return;
    const evFilter = document.getElementById('txnEventFilter')?.value || 'all';
    const typeFilter = document.getElementById('txnTypeFilter')?.value || 'all';

    const list = DataStore.getTransactions()
      .filter(t => (evFilter === 'all' || t.eventId === evFilter) && (typeFilter === 'all' || t.type === typeFilter))
      .sort((a, b) => b.date.localeCompare(a.date));

    if (!list.length) {
      container.innerHTML = `<div class="empty-state"><i class="fa-solid fa-receipt"></i><h3>No transactions recorded</h3><p>Add income or expense entries above.</p></div>`;
      return;
    }

    container.innerHTML = `
      <table class="data-table">
        <thead>
          <tr>
            <th>Date</th>
            <th>Event</th>
            <th>Category</th>
            <th>Description</th>
            <th>Type</th>
            <th>Amount</th>
            <th>Actions</th>
          </tr>
        </thead>
        <tbody>
          ${list.map(t => `
            <tr>
              <td>${formatDate(t.date)}</td>
              <td>${escapeHtml(DataStore.getEventTitle(t.eventId))}</td>
              <td>${escapeHtml(t.category)}</td>
              <td>${escapeHtml(t.description)}</td>
              <td><span class="badge ${t.type === 'Income' ? 'badge-green' : 'badge-red'}">${escapeHtml(t.type)}</span></td>
              <td class="fw-bold ${t.type === 'Income' ? 'text-success' : 'text-danger'}">${t.type === 'Income' ? '+' : '-'}${formatINR(t.amount)}</td>
              <td>
                <div class="action-group">
                  <button class="btn-icon" title="Edit" onclick="BudgetModule.edit('${t.id}')"><i class="fa-solid fa-pen"></i></button>
                  <button class="btn-icon delete" title="Delete" onclick="BudgetModule.confirmDelete('${t.id}')"><i class="fa-solid fa-trash"></i></button>
                </div>
              </td>
            </tr>
          `).join('')}
        </tbody>
      </table>`;
  },

  renderCharts(events, txns) {
    if (typeof Chart === 'undefined') return;
    const isDark = document.documentElement.getAttribute('data-theme') === 'dark';
    const textColor = isDark ? '#CBD5E1' : '#4B5563';
    const gridColor = isDark ? 'rgba(148,163,184,0.14)' : 'rgba(249,115,22,0.1)';

    // Expense Category Breakdown
    if (this.charts.cat) this.charts.cat.destroy();
    const expMap = {};
    txns.filter(t => t.type === 'Expense').forEach(t => {
      expMap[t.category] = (expMap[t.category] || 0) + Number(t.amount);
    });
    const catCtx = document.getElementById('budgetCategoryChart');
    if (catCtx) {
      this.charts.cat = new Chart(catCtx, {
        type: 'doughnut',
        data: {
          labels: Object.keys(expMap).length ? Object.keys(expMap) : ['No Expenses'],
          datasets: [{
            data: Object.keys(expMap).length ? Object.values(expMap) : [1],
            backgroundColor: ['#F97316', '#DC2626', '#D97706', '#2563EB', '#7C3AED', '#16A34A', '#0D9488'],
            borderWidth: 2,
            borderColor: isDark ? '#1E293B' : '#FFFFFF'
          }]
        },
        options: {
          responsive: true,
          maintainAspectRatio: false,
          cutout: '60%',
          plugins: {
            legend: { position: 'bottom', labels: { color: textColor, boxWidth: 12, font: { size: 11 } } }
          }
        }
      });
    }

    // Event-wise Budget vs Expense
    if (this.charts.ev) this.charts.ev.destroy();
    const evCtx = document.getElementById('budgetEventChart');
    if (evCtx) {
      this.charts.ev = new Chart(evCtx, {
        type: 'bar',
        data: {
          labels: events.map(e => e.title.length > 13 ? e.title.slice(0, 13) + '…' : e.title),
          datasets: [
            { label: 'Budget Limit (₹)', data: events.map(e => Number(e.budgetLimit || 0)), backgroundColor: '#FED7AA', borderRadius: 6 },
            { label: 'Expenses (₹)', data: events.map(e => txns.filter(t => t.eventId === e.id && t.type === 'Expense').reduce((s, t) => s + Number(t.amount), 0)), backgroundColor: '#F97316', borderRadius: 6 }
          ]
        },
        options: {
          responsive: true,
          maintainAspectRatio: false,
          plugins: { legend: { position: 'top', labels: { color: textColor, boxWidth: 12 } } },
          scales: {
            x: { ticks: { color: textColor, font: { size: 10 } }, grid: { display: false } },
            y: { beginAtZero: true, ticks: { color: textColor }, grid: { color: gridColor } }
          }
        }
      });
    }
  },

  handleSave() {
    const id = document.getElementById('editTxnId').value;
    const eventId = document.getElementById('txnEventSelect').value;
    const type = document.getElementById('txnType').value;
    const category = document.getElementById('txnCategory').value;
    const amount = parseFloat(document.getElementById('txnAmount').value);
    const date = document.getElementById('txnDate').value;
    const description = document.getElementById('txnDescription').value.trim();

    if (!eventId || !category || isNaN(amount) || amount <= 0 || !date || !description) {
      App.toast('Please enter valid transaction details and amount > 0.', 'error');
      return;
    }

    const txns = DataStore.getTransactions();
    if (id) {
      const idx = txns.findIndex(t => t.id === id);
      if (idx !== -1) {
        txns[idx] = { ...txns[idx], eventId, type, category, amount, date, description };
        DataStore.saveTransactions(txns);
        DataStore.logActivity('fa-indian-rupee-sign', `Updated ${type.toLowerCase()} of ${formatINR(amount)}`);
        App.toast('Transaction updated!', 'success');
      }
    } else {
      txns.push({ id: generateId('txn'), eventId, type, category, amount, date, description });
      DataStore.saveTransactions(txns);
      DataStore.logActivity('fa-indian-rupee-sign', `Recorded ${type.toLowerCase()} of ${formatINR(amount)} (${DataStore.getEventTitle(eventId)})`);
      App.toast(`${type} recorded successfully!`, 'success');
    }

    this.resetForm();
    this.render();
    DashboardModule.updateStats();
  },

  edit(id) {
    const t = DataStore.getTransactions().find(x => x.id === id);
    if (!t) return;
    document.getElementById('editTxnId').value = t.id;
    document.getElementById('txnEventSelect').value = t.eventId;
    document.getElementById('txnType').value = t.type;
    document.getElementById('txnCategory').value = t.category;
    document.getElementById('txnAmount').value = t.amount;
    document.getElementById('txnDate').value = t.date;
    document.getElementById('txnDescription').value = t.description;
    document.getElementById('txnFormTitle').textContent = 'Edit Transaction';
    document.getElementById('saveTxnBtn').innerHTML = '<i class="fa-solid fa-floppy-disk"></i> Update Transaction';
    document.getElementById('cancelEditTxnBtn').classList.remove('hidden');
  },

  resetForm() {
    document.getElementById('budgetForm')?.reset();
    document.getElementById('editTxnId').value = '';
    const dateEl = document.getElementById('txnDate');
    if (dateEl) dateEl.value = new Date().toISOString().split('T')[0];
    document.getElementById('txnFormTitle').textContent = 'Add Transaction';
    document.getElementById('saveTxnBtn').innerHTML = '<i class="fa-solid fa-floppy-disk"></i> Save Transaction';
    document.getElementById('cancelEditTxnBtn').classList.add('hidden');
  },

  confirmDelete(id) {
    const t = DataStore.getTransactions().find(x => x.id === id);
    if (!t) return;
    App.confirm('Delete Transaction', `Delete ${t.type} of ${formatINR(t.amount)} ("${t.description}")?`, () => {
      DataStore.saveTransactions(DataStore.getTransactions().filter(x => x.id !== id));
      DataStore.logActivity('fa-trash', `Deleted transaction: ${formatINR(t.amount)}`);
      App.toast('Transaction deleted.', 'info');
      this.render();
      DashboardModule.updateStats();
    });
  }
};
