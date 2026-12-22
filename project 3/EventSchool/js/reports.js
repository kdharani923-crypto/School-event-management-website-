/* ==========================================================
   EventSchool - Reports & Analytics Module (reports.js)
   Dynamic reports, date/event filtering, CSV export, print
   ========================================================== */

const ReportsModule = {
  activeReport: 'events',

  init() {
    document.querySelectorAll('#reportTabs .tab-btn').forEach(btn => {
      btn.addEventListener('click', () => {
        document.querySelectorAll('#reportTabs .tab-btn').forEach(b => b.classList.remove('active'));
        btn.classList.add('active');
        this.activeReport = btn.dataset.report;
        this.render();
      });
    });

    document.getElementById('reportEventFilter')?.addEventListener('change', () => this.render());
    document.getElementById('reportStartDate')?.addEventListener('change', () => this.render());
    document.getElementById('reportEndDate')?.addEventListener('change', () => this.render());

    document.getElementById('clearReportFiltersBtn')?.addEventListener('click', () => {
      document.getElementById('reportEventFilter').value = 'all';
      document.getElementById('reportStartDate').value = '';
      document.getElementById('reportEndDate').value = '';
      this.render();
    });

    document.getElementById('exportRegsCsvBtn')?.addEventListener('click', () => this.exportRegistrationsCSV());
    document.getElementById('exportBudgetCsvBtn')?.addEventListener('click', () => this.exportBudgetCSV());
    document.getElementById('printReportBtn')?.addEventListener('click', () => window.print());
  },

  refreshDropdowns() {
    populateEventSelect('reportEventFilter', true, 'All Events');
  },

  inDateRange(dateStr) {
    const start = document.getElementById('reportStartDate')?.value;
    const end = document.getElementById('reportEndDate')?.value;
    if (start && dateStr < start) return false;
    if (end && dateStr > end) return false;
    return true;
  },

  render() {
    this.refreshDropdowns();
    const out = document.getElementById('reportOutput');
    if (!out) return;

    const evFilter = document.getElementById('reportEventFilter')?.value || 'all';
    const events = DataStore.getEvents().filter(e => (evFilter === 'all' || e.id === evFilter) && this.inDateRange(e.date));
    const regs = DataStore.getRegistrations().filter(r => (evFilter === 'all' || r.eventId === evFilter) && this.inDateRange(r.registeredAt));
    const vols = DataStore.getVolunteers().filter(v => evFilter === 'all' || v.eventId === evFilter);
    const txns = DataStore.getTransactions().filter(t => (evFilter === 'all' || t.eventId === evFilter) && this.inDateRange(t.date));

    if (this.activeReport === 'events') {
      const totalCap = events.reduce((s, e) => s + Number(e.maxParticipants || 0), 0);
      out.innerHTML = `
        <div class="report-summary-strip">
          <div class="report-metric"><span>Events Matched</span><strong>${events.length}</strong></div>
          <div class="report-metric"><span>Total Capacity</span><strong>${totalCap}</strong></div>
          <div class="report-metric"><span>Open for Registration</span><strong>${events.filter(e => e.status === 'Open for Registration').length}</strong></div>
          <div class="report-metric"><span>Completed</span><strong>${events.filter(e => e.status === 'Completed').length}</strong></div>
        </div>
        <div class="table-wrap">
          <table class="data-table">
            <thead><tr><th>Event Title</th><th>Category</th><th>Date</th><th>Venue</th><th>Status</th><th>Registrations</th></tr></thead>
            <tbody>
              ${events.length ? events.map(e => {
                const count = DataStore.getRegistrations().filter(r => r.eventId === e.id).length;
                return `<tr><td><strong>${escapeHtml(e.title)}</strong></td><td>${escapeHtml(e.category)}</td><td>${formatDate(e.date)}</td><td>${escapeHtml(e.venue)}</td><td><span class="badge ${getStatusBadgeClass(e.status)}">${escapeHtml(e.status)}</span></td><td>${count} / ${e.maxParticipants}</td></tr>`;
              }).join('') : `<tr><td colspan="6" class="text-muted" style="text-align:center;">No matching events.</td></tr>`}
            </tbody>
          </table>
        </div>`;
    } else if (this.activeReport === 'registrations') {
      out.innerHTML = `
        <div class="report-summary-strip">
          <div class="report-metric"><span>Total Participants</span><strong>${regs.length}</strong></div>
          <div class="report-metric"><span>Students</span><strong>${regs.filter(r => r.type === 'Student').length}</strong></div>
          <div class="report-metric"><span>Parents</span><strong>${regs.filter(r => r.type === 'Parent').length}</strong></div>
          <div class="report-metric"><span>Teachers &amp; Guests</span><strong>${regs.filter(r => r.type === 'Teacher' || r.type === 'Guest Speaker').length}</strong></div>
        </div>
        <div class="table-wrap">
          <table class="data-table">
            <thead><tr><th>Name</th><th>Type</th><th>Email</th><th>Phone</th><th>Event</th><th>Status</th></tr></thead>
            <tbody>
              ${regs.length ? regs.map(r => `<tr><td><strong>${escapeHtml(r.name)}</strong></td><td>${escapeHtml(r.type)}</td><td>${escapeHtml(r.email)}</td><td>${escapeHtml(r.phone)}</td><td>${escapeHtml(DataStore.getEventTitle(r.eventId))}</td><td><span class="badge ${getStatusBadgeClass(r.status)}">${escapeHtml(r.status)}</span></td></tr>`).join('') : `<tr><td colspan="6" class="text-muted" style="text-align:center;">No matching registrations.</td></tr>`}
            </tbody>
          </table>
        </div>`;
    } else if (this.activeReport === 'attendance') {
      const checkedIn = regs.filter(r => r.status === 'Checked In' || r.status === 'Checked Out').length;
      const pct = regs.length > 0 ? Math.round((checkedIn / regs.length) * 100) : 0;
      const targetEvents = DataStore.getEvents().filter(e => evFilter === 'all' || e.id === evFilter);
      out.innerHTML = `
        <div class="report-summary-strip">
          <div class="report-metric"><span>Total Registered</span><strong>${regs.length}</strong></div>
          <div class="report-metric"><span>Attended / Checked In</span><strong>${checkedIn}</strong></div>
          <div class="report-metric"><span>Attendance Rate</span><strong>${pct}%</strong></div>
          <div class="report-metric"><span>Pending Arrival</span><strong>${regs.length - checkedIn}</strong></div>
        </div>
        <div class="table-wrap">
          <table class="data-table">
            <thead><tr><th>Event</th><th>Registered</th><th>Checked In/Out</th><th>Attendance %</th></tr></thead>
            <tbody>
              ${targetEvents.map(e => {
                const er = regs.filter(r => r.eventId === e.id);
                const att = er.filter(r => r.status === 'Checked In' || r.status === 'Checked Out').length;
                const p = er.length > 0 ? Math.round((att / er.length) * 100) : 0;
                return `<tr><td><strong>${escapeHtml(e.title)}</strong></td><td>${er.length}</td><td>${att}</td><td><div style="display:flex;align-items:center;gap:10px;"><div class="progress-bar" style="width:110px;"><div class="progress-fill success" style="width:${p}%"></div></div><strong>${p}%</strong></div></td></tr>`;
              }).join('')}
            </tbody>
          </table>
        </div>`;
    } else if (this.activeReport === 'volunteers') {
      const done = vols.filter(v => v.taskCompleted).length;
      out.innerHTML = `
        <div class="report-summary-strip">
          <div class="report-metric"><span>Total Volunteers</span><strong>${vols.length}</strong></div>
          <div class="report-metric"><span>Available</span><strong>${vols.filter(v => v.availability === 'Available').length}</strong></div>
          <div class="report-metric"><span>Tasks Completed</span><strong>${done}</strong></div>
          <div class="report-metric"><span>Completion Rate</span><strong>${vols.length ? Math.round((done / vols.length) * 100) : 0}%</strong></div>
        </div>
        <div class="table-wrap">
          <table class="data-table">
            <thead><tr><th>Name</th><th>Role</th><th>Assigned Event</th><th>Task</th><th>Status</th></tr></thead>
            <tbody>
              ${vols.length ? vols.map(v => `<tr><td><strong>${escapeHtml(v.name)}</strong></td><td>${escapeHtml(v.role)}</td><td>${escapeHtml(DataStore.getEventTitle(v.eventId))}</td><td>${escapeHtml(v.task)}</td><td><span class="badge ${v.taskCompleted ? 'badge-green' : 'badge-amber'}">${v.taskCompleted ? 'Completed' : 'Pending'}</span></td></tr>`).join('') : `<tr><td colspan="5" class="text-muted" style="text-align:center;">No matching volunteers.</td></tr>`}
            </tbody>
          </table>
        </div>`;
    } else if (this.activeReport === 'budget') {
      const inc = txns.filter(t => t.type === 'Income').reduce((s, t) => s + Number(t.amount), 0);
      const exp = txns.filter(t => t.type === 'Expense').reduce((s, t) => s + Number(t.amount), 0);
      out.innerHTML = `
        <div class="report-summary-strip">
          <div class="report-metric"><span>Total Income</span><strong class="text-success">${formatINR(inc)}</strong></div>
          <div class="report-metric"><span>Total Expenses</span><strong class="text-danger">${formatINR(exp)}</strong></div>
          <div class="report-metric"><span>Net Balance</span><strong>${formatINR(inc - exp)}</strong></div>
          <div class="report-metric"><span>Transactions</span><strong>${txns.length}</strong></div>
        </div>
        <div class="table-wrap">
          <table class="data-table">
            <thead><tr><th>Date</th><th>Event</th><th>Category</th><th>Description</th><th>Type</th><th>Amount (₹)</th></tr></thead>
            <tbody>
              ${txns.length ? txns.map(t => `<tr><td>${formatDate(t.date)}</td><td>${escapeHtml(DataStore.getEventTitle(t.eventId))}</td><td>${escapeHtml(t.category)}</td><td>${escapeHtml(t.description)}</td><td><span class="badge ${t.type === 'Income' ? 'badge-green' : 'badge-red'}">${escapeHtml(t.type)}</span></td><td class="fw-bold">${formatINR(t.amount)}</td></tr>`).join('') : `<tr><td colspan="6" class="text-muted" style="text-align:center;">No matching transactions.</td></tr>`}
            </tbody>
          </table>
        </div>`;
    }
  },

  downloadCSV(filename, headers, rows) {
    const csvCell = (val) => `"${String(val ?? '').replace(/"/g, '""')}"`;
    const csv = [headers.map(csvCell).join(','), ...rows.map(r => r.map(csvCell).join(','))].join('\n');
    const blob = new Blob([csv], { type: 'text/csv;charset=utf-8;' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = filename;
    document.body.appendChild(a);
    a.click();
    a.remove();
    URL.revokeObjectURL(url);
    App.toast(`Exported ${filename}`, 'success');
  },

  exportRegistrationsCSV() {
    const rows = DataStore.getRegistrations().map(r => [
      r.name, r.type, r.email, r.phone, DataStore.getEventTitle(r.eventId), r.status, r.registeredAt
    ]);
    this.downloadCSV('eventschool_registrations.csv', ['Name', 'Type', 'Email', 'Phone', 'Event', 'Status', 'Registered Date'], rows);
  },

  exportBudgetCSV() {
    const rows = DataStore.getTransactions().map(t => [
      t.date, DataStore.getEventTitle(t.eventId), t.type, t.category, t.description, t.amount
    ]);
    this.downloadCSV('eventschool_budget.csv', ['Date', 'Event', 'Type', 'Category', 'Description', 'Amount (INR)'], rows);
  }
};
