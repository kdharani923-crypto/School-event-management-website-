/* ==========================================================
   EventSchool - Volunteer Coordination Module (volunteers.js)
   CRUD, event assignment, role & task completion tracking
   ========================================================== */

const VolunteersModule = {
  init() {
    document.getElementById('volunteerForm')?.addEventListener('submit', (e) => {
      e.preventDefault();
      this.handleSave();
    });
    document.getElementById('cancelEditVolBtn')?.addEventListener('click', () => this.resetForm());
    document.getElementById('volSearchInput')?.addEventListener('input', () => this.render());
    document.getElementById('volEventFilter')?.addEventListener('change', () => this.render());
    document.getElementById('volAvailFilter')?.addEventListener('change', () => this.render());
  },

  refreshDropdowns() {
    populateEventSelect('volEventSelect', false);
    populateEventSelect('volEventFilter', true, 'All Events');
  },

  render() {
    this.refreshDropdowns();
    const container = document.getElementById('volunteersTableContainer');
    if (!container) return;

    const q = (document.getElementById('volSearchInput')?.value || '').trim().toLowerCase();
    const evFilter = document.getElementById('volEventFilter')?.value || 'all';
    const avFilter = document.getElementById('volAvailFilter')?.value || 'all';

    const list = DataStore.getVolunteers().filter(v => {
      const mQ = !q || v.name.toLowerCase().includes(q) || v.role.toLowerCase().includes(q) || v.task.toLowerCase().includes(q);
      const mE = evFilter === 'all' || v.eventId === evFilter;
      const mA = avFilter === 'all' || v.availability === avFilter;
      return mQ && mE && mA;
    });

    if (!list.length) {
      container.innerHTML = `<div class="empty-state"><i class="fa-solid fa-hands-helping"></i><h3>No volunteers found</h3><p>Add volunteers above or adjust your filters.</p></div>`;
      return;
    }

    container.innerHTML = `
      <table class="data-table">
        <thead>
          <tr>
            <th>Volunteer</th>
            <th>Role &amp; Event</th>
            <th>Availability</th>
            <th>Assigned Task</th>
            <th>Task Status</th>
            <th>Actions</th>
          </tr>
        </thead>
        <tbody>
          ${list.map(v => `
            <tr>
              <td><strong>${escapeHtml(v.name)}</strong><br><small class="text-muted">${escapeHtml(v.email)} • ${escapeHtml(v.phone)}</small></td>
              <td><strong>${escapeHtml(v.role)}</strong><br><small class="text-primary">${escapeHtml(DataStore.getEventTitle(v.eventId))}</small></td>
              <td><span class="badge ${getStatusBadgeClass(v.availability)}">${escapeHtml(v.availability)}</span></td>
              <td style="${v.taskCompleted ? 'text-decoration:line-through;opacity:0.7;' : ''}">${escapeHtml(v.task)}</td>
              <td>
                <button class="btn btn-sm ${v.taskCompleted ? 'btn-success' : 'btn-secondary'}" onclick="VolunteersModule.toggleTask('${v.id}')">
                  <i class="fa-solid ${v.taskCompleted ? 'fa-check-double' : 'fa-circle'}"></i> ${v.taskCompleted ? 'Done' : 'Mark Done'}
                </button>
              </td>
              <td>
                <div class="action-group">
                  <button class="btn-icon" title="Edit" onclick="VolunteersModule.edit('${v.id}')"><i class="fa-solid fa-pen"></i></button>
                  <button class="btn-icon delete" title="Delete" onclick="VolunteersModule.confirmDelete('${v.id}')"><i class="fa-solid fa-trash"></i></button>
                </div>
              </td>
            </tr>
          `).join('')}
        </tbody>
      </table>`;
  },

  handleSave() {
    const id = document.getElementById('editVolunteerId').value;
    const name = document.getElementById('volName').value.trim();
    const email = document.getElementById('volEmail').value.trim();
    const phone = document.getElementById('volPhone').value.trim();
    const eventId = document.getElementById('volEventSelect').value;
    const role = document.getElementById('volRole').value.trim();
    const availability = document.getElementById('volAvailability').value;
    const task = document.getElementById('volTask').value.trim();

    if (!name || !email || !phone || !eventId || !role || !task) {
      App.toast('Please fill in all required volunteer fields.', 'error');
      return;
    }

    const vols = DataStore.getVolunteers();
    if (id) {
      const idx = vols.findIndex(v => v.id === id);
      if (idx !== -1) {
        vols[idx] = { ...vols[idx], name, email, phone, eventId, role, availability, task };
        DataStore.saveVolunteers(vols);
        DataStore.logActivity('fa-hands-helping', `Updated volunteer: ${name}`);
        App.toast('Volunteer updated!', 'success');
      }
    } else {
      vols.push({ id: generateId('vol'), name, email, phone, eventId, role, availability, task, taskCompleted: false });
      DataStore.saveVolunteers(vols);
      DataStore.logActivity('fa-hands-helping', `Assigned volunteer ${name} to ${DataStore.getEventTitle(eventId)}`);
      App.toast('Volunteer added!', 'success');
    }

    this.resetForm();
    this.render();
    DashboardModule.updateStats();
  },

  toggleTask(id) {
    const vols = DataStore.getVolunteers();
    const v = vols.find(x => x.id === id);
    if (!v) return;
    v.taskCompleted = !v.taskCompleted;
    DataStore.saveVolunteers(vols);
    DataStore.logActivity('fa-check-double', `${v.name} marked task as ${v.taskCompleted ? 'completed' : 'pending'}`);
    App.toast(`Task marked as ${v.taskCompleted ? 'completed' : 'pending'}.`, 'success');
    this.render();
    DashboardModule.updateStats();
  },

  edit(id) {
    const v = DataStore.getVolunteers().find(x => x.id === id);
    if (!v) return;
    document.getElementById('editVolunteerId').value = v.id;
    document.getElementById('volName').value = v.name;
    document.getElementById('volEmail').value = v.email;
    document.getElementById('volPhone').value = v.phone;
    document.getElementById('volEventSelect').value = v.eventId;
    document.getElementById('volRole').value = v.role;
    document.getElementById('volAvailability').value = v.availability;
    document.getElementById('volTask').value = v.task;
    document.getElementById('volFormTitle').textContent = 'Edit Volunteer';
    document.getElementById('saveVolBtn').innerHTML = '<i class="fa-solid fa-floppy-disk"></i> Update Volunteer';
    document.getElementById('cancelEditVolBtn').classList.remove('hidden');
  },

  resetForm() {
    document.getElementById('volunteerForm')?.reset();
    document.getElementById('editVolunteerId').value = '';
    document.getElementById('volFormTitle').textContent = 'Add Volunteer';
    document.getElementById('saveVolBtn').innerHTML = '<i class="fa-solid fa-floppy-disk"></i> Save Volunteer';
    document.getElementById('cancelEditVolBtn').classList.add('hidden');
  },

  confirmDelete(id) {
    const v = DataStore.getVolunteers().find(x => x.id === id);
    if (!v) return;
    App.confirm('Delete Volunteer', `Remove volunteer "${v.name}"?`, () => {
      DataStore.saveVolunteers(DataStore.getVolunteers().filter(x => x.id !== id));
      DataStore.logActivity('fa-trash', `Removed volunteer: ${v.name}`);
      App.toast('Volunteer removed.', 'info');
      this.render();
      DashboardModule.updateStats();
    });
  }
};
