/* ==========================================================
   EventSchool - Event Management Module (events.js)
   Full CRUD, Card/Table view, Search, Filter, Sort, Details
   ========================================================== */

const EventsModule = {
  viewMode: 'cards',

  getDefaultCover(category) {
    const map = {
      'Academic': 'assets/images/science-exhibition.svg',
      'Sports': 'assets/images/sports-day.svg',
      'Cultural': 'assets/images/cultural-fest.svg',
      'Workshop': 'assets/images/robotics-workshop.svg',
      'Celebration': 'assets/images/annual-day.svg',
      'Parent-Teacher Meeting': 'assets/images/ptm.svg'
    };
    return map[category] || 'assets/images/science-exhibition.svg';
  },

  init() {
    document.getElementById('eventSearchInput')?.addEventListener('input', () => this.render());
    document.getElementById('eventCategoryFilter')?.addEventListener('change', () => this.render());
    document.getElementById('eventStatusFilter')?.addEventListener('change', () => this.render());
    document.getElementById('eventSortSelect')?.addEventListener('change', () => this.render());

    document.getElementById('eventsCardViewBtn')?.addEventListener('click', () => {
      this.viewMode = 'cards';
      document.getElementById('eventsCardViewBtn').classList.add('active');
      document.getElementById('eventsTableViewBtn').classList.remove('active');
      this.render();
    });

    document.getElementById('eventsTableViewBtn')?.addEventListener('click', () => {
      this.viewMode = 'table';
      document.getElementById('eventsTableViewBtn').classList.add('active');
      document.getElementById('eventsCardViewBtn').classList.remove('active');
      this.render();
    });

    document.getElementById('eventForm')?.addEventListener('submit', (e) => {
      e.preventDefault();
      this.handleSave();
    });

    document.getElementById('resetEventFormBtn')?.addEventListener('click', () => {
      this.resetForm();
    });
  },

  getFilteredEvents() {
    const query = (document.getElementById('eventSearchInput')?.value || '').trim().toLowerCase();
    const cat = document.getElementById('eventCategoryFilter')?.value || 'all';
    const status = document.getElementById('eventStatusFilter')?.value || 'all';
    const sort = document.getElementById('eventSortSelect')?.value || 'date-asc';

    let list = DataStore.getEvents().filter(ev => {
      const matchQuery = !query ||
        ev.title.toLowerCase().includes(query) ||
        ev.venue.toLowerCase().includes(query) ||
        ev.category.toLowerCase().includes(query);
      const matchCat = cat === 'all' || ev.category === cat;
      const matchStatus = status === 'all' || ev.status === status;
      return matchQuery && matchCat && matchStatus;
    });

    if (sort === 'date-asc') list.sort((a, b) => a.date.localeCompare(b.date));
    else if (sort === 'date-desc') list.sort((a, b) => b.date.localeCompare(a.date));
    else if (sort === 'title-asc') list.sort((a, b) => a.title.localeCompare(b.title));

    return list;
  },

  render() {
    const container = document.getElementById('eventsContainer');
    if (!container) return;

    const events = this.getFilteredEvents();
    const regs = DataStore.getRegistrations();

    if (!events.length) {
      container.innerHTML = `
        <div class="card empty-state">
          <i class="fa-regular fa-calendar-xmark"></i>
          <h3>No events found</h3>
          <p>Try adjusting your search or filters, or create a new school event.</p>
          <button class="btn btn-primary" onclick="App.navigate('create-event')"><i class="fa-solid fa-plus"></i> Create Event</button>
        </div>`;
      return;
    }

    if (this.viewMode === 'table') {
      container.innerHTML = `
        <div class="card">
          <div class="table-wrap">
            <table class="data-table">
              <thead>
                <tr>
                  <th>Event</th>
                  <th>Category</th>
                  <th>Date &amp; Time</th>
                  <th>Venue</th>
                  <th>Registrations</th>
                  <th>Status</th>
                  <th>Actions</th>
                </tr>
              </thead>
              <tbody>
                ${events.map(ev => {
                  const count = regs.filter(r => r.eventId === ev.id).length;
                  return `
                    <tr>
                      <td><strong>${escapeHtml(ev.title)}</strong></td>
                      <td><span class="badge ${getCategoryBadgeClass(ev.category)}">${escapeHtml(ev.category)}</span></td>
                      <td>${formatDate(ev.date)}<br><small class="text-muted">${formatTime12(ev.startTime)} – ${formatTime12(ev.endTime)}</small></td>
                      <td>${escapeHtml(ev.venue)}</td>
                      <td><strong>${count}</strong> / ${ev.maxParticipants}</td>
                      <td><span class="badge ${getStatusBadgeClass(ev.status)}">${escapeHtml(ev.status)}</span></td>
                      <td>
                        <div class="action-group">
                          <button class="btn-icon" title="View Details" onclick="EventsModule.showDetails('${ev.id}')"><i class="fa-solid fa-eye"></i></button>
                          <button class="btn-icon" title="Edit" onclick="EventsModule.editEvent('${ev.id}')"><i class="fa-solid fa-pen"></i></button>
                          <button class="btn-icon delete" title="Delete" onclick="EventsModule.confirmDelete('${ev.id}')"><i class="fa-solid fa-trash"></i></button>
                        </div>
                      </td>
                    </tr>`;
                }).join('')}
              </tbody>
            </table>
          </div>
        </div>`;
      return;
    }

    container.innerHTML = `
      <div class="events-grid">
        ${events.map(ev => {
          const count = regs.filter(r => r.eventId === ev.id).length;
          const pct = Math.min(100, Math.round((count / Math.max(1, ev.maxParticipants)) * 100));
          const imgSrc = ev.imageUrl || this.getDefaultCover(ev.category);
          return `
            <article class="event-card">
              <div class="event-card-media">
                <img src="${escapeHtml(imgSrc)}" alt="${escapeHtml(ev.title)}" onerror="this.src='${this.getDefaultCover(ev.category)}'">
                <div class="event-card-badges">
                  <span class="badge badge-solid">${escapeHtml(ev.category)}</span>
                  <span class="badge ${getStatusBadgeClass(ev.status)}">${escapeHtml(ev.status)}</span>
                </div>
              </div>
              <div class="event-card-body">
                <h3 class="event-card-title">${escapeHtml(ev.title)}</h3>
                <p class="event-card-desc">${escapeHtml(ev.description)}</p>
                <div class="event-meta">
                  <span><i class="fa-regular fa-calendar"></i> ${formatDate(ev.date)}</span>
                  <span><i class="fa-regular fa-clock"></i> ${formatTime12(ev.startTime)} – ${formatTime12(ev.endTime)}</span>
                  <span><i class="fa-solid fa-location-dot"></i> ${escapeHtml(ev.venue)}</span>
                </div>
                <div class="progress-bar-wrap">
                  <div class="progress-label">
                    <span>Registrations</span>
                    <span>${count} / ${ev.maxParticipants} (${pct}%)</span>
                  </div>
                  <div class="progress-bar">
                    <div class="progress-fill ${pct >= 100 ? 'full' : ''}" style="width:${pct}%"></div>
                  </div>
                </div>
                <div class="event-card-footer">
                  <button class="btn btn-soft btn-sm" onclick="EventsModule.showDetails('${ev.id}')">
                    <i class="fa-solid fa-eye"></i> Details
                  </button>
                  <div class="action-group">
                    <button class="btn-icon" title="Edit Event" onclick="EventsModule.editEvent('${ev.id}')"><i class="fa-solid fa-pen"></i></button>
                    <button class="btn-icon delete" title="Delete Event" onclick="EventsModule.confirmDelete('${ev.id}')"><i class="fa-solid fa-trash"></i></button>
                  </div>
                </div>
              </div>
            </article>`;
        }).join('')}
      </div>`;
  },

  handleSave() {
    const id = document.getElementById('editEventId').value;
    const title = document.getElementById('evTitle').value.trim();
    const category = document.getElementById('evCategory').value;
    const description = document.getElementById('evDescription').value.trim();
    const date = document.getElementById('evDate').value;
    const venue = document.getElementById('evVenue').value.trim();
    const startTime = document.getElementById('evStartTime').value;
    const endTime = document.getElementById('evEndTime').value;
    const maxParticipants = parseInt(document.getElementById('evMaxParticipants').value, 10);
    const status = document.getElementById('evStatus').value;
    const budgetLimit = parseFloat(document.getElementById('evBudgetLimit').value) || 0;
    const imageUrl = document.getElementById('evImageUrl').value.trim() || this.getDefaultCover(category);

    if (!title || !category || !description || !date || !venue || !startTime || !endTime) {
      App.toast('Please fill in all required event fields.', 'error');
      return;
    }

    const todayStr = new Date().toISOString().split('T')[0];
    if (!id && date < todayStr) {
      App.toast('Event date cannot be in the past for a new event.', 'error');
      return;
    }

    if (endTime <= startTime) {
      App.toast('End time must be later than start time.', 'error');
      return;
    }

    if (isNaN(maxParticipants) || maxParticipants < 1) {
      App.toast('Maximum participants must be at least 1.', 'error');
      return;
    }

    const events = DataStore.getEvents();
    if (id) {
      const idx = events.findIndex(e => e.id === id);
      if (idx !== -1) {
        events[idx] = { ...events[idx], title, category, description, date, venue, startTime, endTime, maxParticipants, status, budgetLimit, imageUrl };
        DataStore.saveEvents(events);
        DataStore.logActivity('fa-pen', `Updated event: ${title}`);
        App.toast('Event updated successfully!', 'success');
      }
    } else {
      events.push({
        id: generateId('evt'),
        title, category, description, date, venue, startTime, endTime, maxParticipants, status, budgetLimit, imageUrl
      });
      DataStore.saveEvents(events);
      DataStore.logActivity('fa-calendar-plus', `Created new event: ${title}`);
      App.toast('Event created successfully!', 'success');
    }

    this.resetForm();
    App.refreshAllDropdowns();
    App.navigate('events');
  },

  editEvent(id) {
    const ev = DataStore.getEvents().find(e => e.id === id);
    if (!ev) return;

    document.getElementById('editEventId').value = ev.id;
    document.getElementById('evTitle').value = ev.title;
    document.getElementById('evCategory').value = ev.category;
    document.getElementById('evDescription').value = ev.description;
    document.getElementById('evDate').value = ev.date;
    document.getElementById('evVenue').value = ev.venue;
    document.getElementById('evStartTime').value = ev.startTime;
    document.getElementById('evEndTime').value = ev.endTime;
    document.getElementById('evMaxParticipants').value = ev.maxParticipants;
    document.getElementById('evStatus').value = ev.status;
    document.getElementById('evBudgetLimit').value = ev.budgetLimit || '';
    document.getElementById('evImageUrl').value = ev.imageUrl || '';

    document.getElementById('eventFormHeading').textContent = 'Edit Event';
    document.getElementById('eventFormSubheading').textContent = `Updating "${ev.title}"`;
    document.getElementById('saveEventBtn').innerHTML = '<i class="fa-solid fa-floppy-disk"></i> Update Event';
    App.navigate('create-event');
  },

  resetForm() {
    document.getElementById('eventForm')?.reset();
    document.getElementById('editEventId').value = '';
    document.getElementById('eventFormHeading').textContent = 'Create New Event';
    document.getElementById('eventFormSubheading').textContent = 'Fill out the event details below to add it to EventSchool.';
    document.getElementById('saveEventBtn').innerHTML = '<i class="fa-solid fa-floppy-disk"></i> Save Event';
  },

  confirmDelete(id) {
    const ev = DataStore.getEvents().find(e => e.id === id);
    if (!ev) return;
    App.confirm(
      'Delete Event',
      `Are you sure you want to delete "${ev.title}"? This action cannot be undone.`,
      () => {
        const next = DataStore.getEvents().filter(e => e.id !== id);
        DataStore.saveEvents(next);
        DataStore.logActivity('fa-trash', `Deleted event: ${ev.title}`);
        App.refreshAllDropdowns();
        this.render();
        DashboardModule.render();
        App.toast(`Deleted "${ev.title}".`, 'info');
      }
    );
  },

  showDetails(id) {
    const ev = DataStore.getEvents().find(e => e.id === id);
    if (!ev) return;

    const regs = DataStore.getRegistrations().filter(r => r.eventId === id);
    const sessions = DataStore.getSessions().filter(s => s.eventId === id);
    const vols = DataStore.getVolunteers().filter(v => v.eventId === id);
    const txns = DataStore.getTransactions().filter(t => t.eventId === id);
    const income = txns.filter(t => t.type === 'Income').reduce((s, t) => s + Number(t.amount), 0);
    const expense = txns.filter(t => t.type === 'Expense').reduce((s, t) => s + Number(t.amount), 0);
    const pct = Math.min(100, Math.round((regs.length / Math.max(1, ev.maxParticipants)) * 100));

    document.getElementById('detailModalTitle').textContent = ev.title;
    document.getElementById('detailModalBody').innerHTML = `
      <div style="border-radius:12px;overflow:hidden;margin-bottom:16px;height:210px;background:var(--primary-soft);">
        <img src="${escapeHtml(ev.imageUrl || this.getDefaultCover(ev.category))}" alt="${escapeHtml(ev.title)}" style="width:100%;height:100%;object-fit:cover;">
      </div>
      <div style="display:flex;gap:8px;flex-wrap:wrap;margin-bottom:12px;">
        <span class="badge ${getCategoryBadgeClass(ev.category)}">${escapeHtml(ev.category)}</span>
        <span class="badge ${getStatusBadgeClass(ev.status)}">${escapeHtml(ev.status)}</span>
      </div>
      <p style="color:var(--text-secondary);font-size:0.94rem;line-height:1.6;">${escapeHtml(ev.description)}</p>
      <div class="detail-grid">
        <div class="detail-box"><span>Date</span><strong>${formatDate(ev.date)}</strong></div>
        <div class="detail-box"><span>Time</span><strong>${formatTime12(ev.startTime)} – ${formatTime12(ev.endTime)}</strong></div>
        <div class="detail-box"><span>Venue</span><strong>${escapeHtml(ev.venue)}</strong></div>
        <div class="detail-box"><span>Registrations</span><strong>${regs.length} / ${ev.maxParticipants} (${pct}%)</strong></div>
        <div class="detail-box"><span>Sessions Planned</span><strong>${sessions.length}</strong></div>
        <div class="detail-box"><span>Volunteers Assigned</span><strong>${vols.length}</strong></div>
        <div class="detail-box"><span>Budget Income</span><strong class="text-success">${formatINR(income)}</strong></div>
        <div class="detail-box"><span>Expenses Recorded</span><strong class="text-danger">${formatINR(expense)}</strong></div>
      </div>
    `;
    App.openModal('eventDetailModal');
  }
};
