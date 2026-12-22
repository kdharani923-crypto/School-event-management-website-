/* ==========================================================
   EventSchool - Resource Management Module (resources.js)
   CRUD, availability tracking, search & filter
   ========================================================== */

const ResourcesModule = {
  init() {
    document.getElementById('resourceForm')?.addEventListener('submit', (e) => {
      e.preventDefault();
      this.handleSave();
    });
    document.getElementById('cancelEditResBtn')?.addEventListener('click', () => this.resetForm());
    document.getElementById('resSearchInput')?.addEventListener('input', () => this.render());
    document.getElementById('resTypeFilter')?.addEventListener('change', () => this.render());
    document.getElementById('resStatusFilter')?.addEventListener('change', () => this.render());
  },

  refreshDropdowns() {
    populateEventSelect('resEventSelect', false);
  },

  render() {
    this.refreshDropdowns();
    const all = DataStore.getResources();
    document.getElementById('resStatTotal').textContent = all.length;
    document.getElementById('resStatAvailable').textContent = all.filter(r => r.status === 'Available').length;
    document.getElementById('resStatAllocated').textContent = all.filter(r => r.status === 'Allocated').length;

    const container = document.getElementById('resourcesTableContainer');
    if (!container) return;

    const q = (document.getElementById('resSearchInput')?.value || '').trim().toLowerCase();
    const typeFilter = document.getElementById('resTypeFilter')?.value || 'all';
    const stFilter = document.getElementById('resStatusFilter')?.value || 'all';

    const list = all.filter(r => {
      const mQ = !q || r.name.toLowerCase().includes(q) || (r.description || '').toLowerCase().includes(q);
      const mT = typeFilter === 'all' || r.type === typeFilter;
      const mS = stFilter === 'all' || r.status === stFilter;
      return mQ && mT && mS;
    });

    if (!list.length) {
      container.innerHTML = `<div class="empty-state"><i class="fa-solid fa-box-open"></i><h3>No resources found</h3><p>Add equipment or adjust your filters.</p></div>`;
      return;
    }

    container.innerHTML = `
      <table class="data-table">
        <thead>
          <tr>
            <th>Resource</th>
            <th>Type</th>
            <th>Qty</th>
            <th>Associated Event</th>
            <th>Status</th>
            <th>Actions</th>
          </tr>
        </thead>
        <tbody>
          ${list.map(r => `
            <tr>
              <td><strong>${escapeHtml(r.name)}</strong><br><small class="text-muted">${escapeHtml(r.description || '—')}</small></td>
              <td><span class="badge badge-gray">${escapeHtml(r.type)}</span></td>
              <td><strong>${r.quantity}</strong></td>
              <td>${r.eventId ? escapeHtml(DataStore.getEventTitle(r.eventId)) : '<span class="text-muted">Unassigned</span>'}</td>
              <td><span class="badge ${getStatusBadgeClass(r.status)}">${escapeHtml(r.status)}</span></td>
              <td>
                <div class="action-group">
                  <button class="btn-icon" title="Edit" onclick="ResourcesModule.edit('${r.id}')"><i class="fa-solid fa-pen"></i></button>
                  <button class="btn-icon delete" title="Delete" onclick="ResourcesModule.confirmDelete('${r.id}')"><i class="fa-solid fa-trash"></i></button>
                </div>
              </td>
            </tr>
          `).join('')}
        </tbody>
      </table>`;
  },

  handleSave() {
    const id = document.getElementById('editResourceId').value;
    const name = document.getElementById('resName').value.trim();
    const type = document.getElementById('resType').value;
    const quantity = parseInt(document.getElementById('resQuantity').value, 10);
    const eventId = document.getElementById('resEventSelect').value;
    const status = document.getElementById('resStatus').value;
    const description = document.getElementById('resDescription').value.trim();

    if (!name || isNaN(quantity) || quantity < 1) {
      App.toast('Please provide a valid resource name and quantity.', 'error');
      return;
    }

    const resources = DataStore.getResources();
    if (id) {
      const idx = resources.findIndex(r => r.id === id);
      if (idx !== -1) {
        resources[idx] = { ...resources[idx], name, type, quantity, eventId, status, description };
        DataStore.saveResources(resources);
        DataStore.logActivity('fa-boxes-stacked', `Updated resource: ${name}`);
        App.toast('Resource updated!', 'success');
      }
    } else {
      resources.push({ id: generateId('res'), name, type, quantity, eventId, status, description });
      DataStore.saveResources(resources);
      DataStore.logActivity('fa-boxes-stacked', `Added resource: ${name} (Qty: ${quantity})`);
      App.toast('Resource added!', 'success');
    }

    this.resetForm();
    this.render();
  },

  edit(id) {
    const r = DataStore.getResources().find(x => x.id === id);
    if (!r) return;
    document.getElementById('editResourceId').value = r.id;
    document.getElementById('resName').value = r.name;
    document.getElementById('resType').value = r.type;
    document.getElementById('resQuantity').value = r.quantity;
    document.getElementById('resEventSelect').value = r.eventId || '';
    document.getElementById('resStatus').value = r.status;
    document.getElementById('resDescription').value = r.description || '';
    document.getElementById('resFormTitle').textContent = 'Edit Resource';
    document.getElementById('saveResBtn').innerHTML = '<i class="fa-solid fa-floppy-disk"></i> Update Resource';
    document.getElementById('cancelEditResBtn').classList.remove('hidden');
  },

  resetForm() {
    document.getElementById('resourceForm')?.reset();
    document.getElementById('editResourceId').value = '';
    document.getElementById('resFormTitle').textContent = 'Add Resource';
    document.getElementById('saveResBtn').innerHTML = '<i class="fa-solid fa-floppy-disk"></i> Save Resource';
    document.getElementById('cancelEditResBtn').classList.add('hidden');
  },

  confirmDelete(id) {
    const r = DataStore.getResources().find(x => x.id === id);
    if (!r) return;
    App.confirm('Delete Resource', `Remove "${r.name}" from resources?`, () => {
      DataStore.saveResources(DataStore.getResources().filter(x => x.id !== id));
      DataStore.logActivity('fa-trash', `Deleted resource: ${r.name}`);
      App.toast('Resource deleted.', 'info');
      this.render();
    });
  }
};
