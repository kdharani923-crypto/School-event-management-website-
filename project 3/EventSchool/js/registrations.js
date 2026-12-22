/* ==========================================================
   EventSchool - Registration Management Module (registrations.js)
   Register, edit, delete, duplicate prevention, check-in/out
   ========================================================== */

const RegistrationsModule = {
  init() {
    document.getElementById('registrationForm')?.addEventListener('submit', (e) => {
      e.preventDefault();
      this.handleSave();
    });
    document.getElementById('cancelEditRegBtn')?.addEventListener('click', () => this.resetForm());
    document.getElementById('regSearchInput')?.addEventListener('input', () => this.render());
    document.getElementById('regEventFilter')?.addEventListener('change', () => this.render());
    document.getElementById('regStatusFilter')?.addEventListener('change', () => this.render());
  },

  refreshDropdowns() {
    populateEventSelect('regEventSelect', false);
    populateEventSelect('regEventFilter', true, 'All Events');
  },

  render() {
    this.refreshDropdowns();
    const container = document.getElementById('registrationsTableContainer');
    if (!container) return;

    const allRegs = DataStore.getRegistrations();
    const badge = document.getElementById('regTotalBadge');
    if (badge) badge.textContent = `${allRegs.length} Registered`;

    const query = (document.getElementById('regSearchInput')?.value || '').trim().toLowerCase();
    const evFilter = document.getElementById('regEventFilter')?.value || 'all';
    const stFilter = document.getElementById('regStatusFilter')?.value || 'all';

    const list = allRegs.filter(r => {
      const mQ = !query || r.name.toLowerCase().includes(query) || r.email.toLowerCase().includes(query) || r.phone.includes(query);
      const mE = evFilter === 'all' || r.eventId === evFilter;
      const mS = stFilter === 'all' || r.status === stFilter;
      return mQ && mE && mS;
    });

    if (!list.length) {
      container.innerHTML = `<div class="empty-state"><i class="fa-solid fa-user-slash"></i><h3>No participants found</h3><p>Register a participant above or clear your filters.</p></div>`;
      return;
    }

    container.innerHTML = `
      <table class="data-table">
        <thead>
          <tr>
            <th>Participant</th>
            <th>Type</th>
            <th>Contact</th>
            <th>Event</th>
            <th>Status</th>
            <th>Attendance &amp; Actions</th>
          </tr>
        </thead>
        <tbody>
          ${list.map(r => `
            <tr>
              <td><strong>${escapeHtml(r.name)}</strong><br><small class="text-muted">${formatDate(r.registeredAt)}</small></td>
              <td><span class="badge badge-gray">${escapeHtml(r.type)}</span></td>
              <td>${escapeHtml(r.email)}<br><small class="text-muted">${escapeHtml(r.phone)}</small></td>
              <td>${escapeHtml(DataStore.getEventTitle(r.eventId))}</td>
              <td><span class="badge ${getStatusBadgeClass(r.status)}">${escapeHtml(r.status)}</span></td>
              <td>
                <div class="action-group">
                  ${r.status !== 'Checked In' ? `
                    <button class="btn-icon success" title="Check In" onclick="RegistrationsModule.setStatus('${r.id}', 'Checked In')"><i class="fa-solid fa-right-to-bracket"></i></button>
                  ` : `
                    <button class="btn-icon" title="Check Out" onclick="RegistrationsModule.setStatus('${r.id}', 'Checked Out')"><i class="fa-solid fa-right-from-bracket"></i></button>
                  `}
                  <button class="btn-icon" title="Edit" onclick="RegistrationsModule.edit('${r.id}')"><i class="fa-solid fa-pen"></i></button>
                  <button class="btn-icon delete" title="Remove" onclick="RegistrationsModule.confirmDelete('${r.id}')"><i class="fa-solid fa-trash"></i></button>
                </div>
              </td>
            </tr>
          `).join('')}
        </tbody>
      </table>`;
  },

  handleSave() {
    const id = document.getElementById('editRegId').value;
    const name = document.getElementById('regPartName').value.trim();
    const type = document.getElementById('regPartType').value;
    const eventId = document.getElementById('regEventSelect').value;
    const email = document.getElementById('regPartEmail').value.trim().toLowerCase();
    const phone = document.getElementById('regPartPhone').value.trim();

    if (!name || !eventId || !email || !phone) {
      App.toast('Please complete all registration fields.', 'error');
      return;
    }
    if (!email.includes('@')) {
      App.toast('Please enter a valid email address.', 'error');
      return;
    }

    const regs = DataStore.getRegistrations();
    // Prevent duplicate registration (same email for the same event)
    const duplicate = regs.some(r => r.id !== id && r.eventId === eventId && r.email.toLowerCase() === email);
    if (duplicate) {
      App.toast('Duplicate prevented: This email is already registered for the selected event.', 'warning');
      return;
    }

    const ev = DataStore.getEvents().find(e => e.id === eventId);
    const currentCount = regs.filter(r => r.eventId === eventId && r.id !== id).length;
    if (ev && !id && currentCount >= ev.maxParticipants) {
      App.toast('This event has reached maximum participant capacity.', 'error');
      return;
    }

    if (id) {
      const idx = regs.findIndex(r => r.id === id);
      if (idx !== -1) {
        regs[idx] = { ...regs[idx], name, type, eventId, email, phone };
        DataStore.saveRegistrations(regs);
        DataStore.logActivity('fa-user-pen', `Updated registration for ${name}`);
        App.toast('Registration updated.', 'success');
      }
    } else {
      regs.push({
        id: generateId('reg'),
        name, type, eventId, email, phone,
        status: 'Registered',
        registeredAt: new Date().toISOString().split('T')[0]
      });
      DataStore.saveRegistrations(regs);
      DataStore.logActivity('fa-user-plus', `${name} registered for ${DataStore.getEventTitle(eventId)}`);
      App.toast(`${name} registered successfully!`, 'success');
    }

    this.resetForm();
    this.render();
    DashboardModule.updateStats();
  },

  setStatus(id, status) {
    const regs = DataStore.getRegistrations();
    const target = regs.find(r => r.id === id);
    if (!target) return;
    target.status = status;
    DataStore.saveRegistrations(regs);
    DataStore.logActivity('fa-user-check', `${target.name} marked as ${status}`);
    App.toast(`${target.name} is now ${status}.`, 'success');
    this.render();
    DashboardModule.updateStats();
  },

  edit(id) {
    const r = DataStore.getRegistrations().find(x => x.id === id);
    if (!r) return;
    document.getElementById('editRegId').value = r.id;
    document.getElementById('regPartName').value = r.name;
    document.getElementById('regPartType').value = r.type;
    document.getElementById('regEventSelect').value = r.eventId;
    document.getElementById('regPartEmail').value = r.email;
    document.getElementById('regPartPhone').value = r.phone;
    document.getElementById('regFormTitle').textContent = 'Edit Registration';
    document.getElementById('saveRegBtn').innerHTML = '<i class="fa-solid fa-floppy-disk"></i> Update';
    document.getElementById('cancelEditRegBtn').classList.remove('hidden');
  },

  resetForm() {
    document.getElementById('registrationForm')?.reset();
    document.getElementById('editRegId').value = '';
    document.getElementById('regFormTitle').textContent = 'Register Participant';
    document.getElementById('saveRegBtn').innerHTML = '<i class="fa-solid fa-check"></i> Register';
    document.getElementById('cancelEditRegBtn').classList.add('hidden');
  },

  confirmDelete(id) {
    const r = DataStore.getRegistrations().find(x => x.id === id);
    if (!r) return;
    App.confirm('Remove Registration', `Remove "${r.name}" from ${DataStore.getEventTitle(r.eventId)}?`, () => {
      DataStore.saveRegistrations(DataStore.getRegistrations().filter(x => x.id !== id));
      DataStore.logActivity('fa-user-minus', `Removed registration: ${r.name}`);
      App.toast('Registration removed.', 'info');
      this.render();
      DashboardModule.updateStats();
    });
  }
};
