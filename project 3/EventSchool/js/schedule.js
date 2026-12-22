/* ==========================================================
   EventSchool - Schedule Planning Module (schedule.js)
   Sessions CRUD, speaker details, time validation, timelines
   ========================================================== */

const ScheduleModule = {
  init() {
    document.getElementById('scheduleForm')?.addEventListener('submit', (e) => {
      e.preventDefault();
      this.handleSave();
    });
    document.getElementById('cancelEditSesBtn')?.addEventListener('click', () => this.resetForm());
    document.getElementById('scheduleEventFilter')?.addEventListener('change', () => this.render());
  },

  refreshDropdowns() {
    populateEventSelect('sesEventSelect', false);
    populateEventSelect('scheduleEventFilter', true, 'All Events');
  },

  render() {
    this.refreshDropdowns();
    const container = document.getElementById('scheduleTimelineContainer');
    if (!container) return;

    const evFilter = document.getElementById('scheduleEventFilter')?.value || 'all';
    const sessions = DataStore.getSessions().filter(s => evFilter === 'all' || s.eventId === evFilter);

    if (!sessions.length) {
      container.innerHTML = `<div class="card empty-state"><i class="fa-regular fa-clock"></i><h3>No sessions scheduled</h3><p>Add a session above to build your event timeline.</p></div>`;
      return;
    }

    // Group sessions by event
    const grouped = {};
    sessions.forEach(s => {
      if (!grouped[s.eventId]) grouped[s.eventId] = [];
      grouped[s.eventId].push(s);
    });

    container.innerHTML = Object.keys(grouped).map(eventId => {
      const ev = DataStore.getEvents().find(e => e.id === eventId);
      const list = grouped[eventId].sort((a, b) => a.startTime.localeCompare(b.startTime));
      return `
        <div class="card mb-3">
          <div class="card-header">
            <div>
              <h3 class="card-title"><i class="fa-solid fa-calendar-day"></i> ${escapeHtml(ev ? ev.title : 'Event')}</h3>
              <span class="card-subtitle">${ev ? `${formatDate(ev.date)} • ${escapeHtml(ev.venue)}` : ''}</span>
            </div>
            <span class="badge badge-orange">${list.length} Session${list.length > 1 ? 's' : ''}</span>
          </div>
          <div class="timeline">
            ${list.map(s => `
              <div class="timeline-item">
                <div class="timeline-header">
                  <div>
                    <span class="timeline-time"><i class="fa-regular fa-clock"></i> ${formatTime12(s.startTime)} – ${formatTime12(s.endTime)}</span>
                    <h4 style="font-size:1rem;margin-top:4px;">${escapeHtml(s.title)}</h4>
                  </div>
                  <div class="action-group">
                    <button class="btn-icon" title="Edit" onclick="ScheduleModule.edit('${s.id}')"><i class="fa-solid fa-pen"></i></button>
                    <button class="btn-icon delete" title="Delete" onclick="ScheduleModule.confirmDelete('${s.id}')"><i class="fa-solid fa-trash"></i></button>
                  </div>
                </div>
                <div style="display:flex;gap:16px;flex-wrap:wrap;font-size:0.84rem;color:var(--text-secondary);margin-top:8px;">
                  <span><i class="fa-solid fa-microphone text-primary"></i> ${escapeHtml(s.speaker)}</span>
                  <span><i class="fa-solid fa-location-dot text-primary"></i> ${escapeHtml(s.location)}</span>
                </div>
                ${s.description ? `<p style="font-size:0.86rem;color:var(--text-secondary);margin-top:8px;">${escapeHtml(s.description)}</p>` : ''}
              </div>
            `).join('')}
          </div>
        </div>
      `;
    }).join('');
  },

  handleSave() {
    const id = document.getElementById('editSessionId').value;
    const eventId = document.getElementById('sesEventSelect').value;
    const title = document.getElementById('sesTitle').value.trim();
    const speaker = document.getElementById('sesSpeaker').value.trim();
    const startTime = document.getElementById('sesStartTime').value;
    const endTime = document.getElementById('sesEndTime').value;
    const location = document.getElementById('sesLocation').value.trim();
    const description = document.getElementById('sesDescription').value.trim();

    if (!eventId || !title || !speaker || !startTime || !endTime || !location) {
      App.toast('Please fill in all required session fields.', 'error');
      return;
    }
    if (endTime <= startTime) {
      App.toast('Session end time must be later than start time.', 'error');
      return;
    }

    const sessions = DataStore.getSessions();
    if (id) {
      const idx = sessions.findIndex(s => s.id === id);
      if (idx !== -1) {
        sessions[idx] = { ...sessions[idx], eventId, title, speaker, startTime, endTime, location, description };
        DataStore.saveSessions(sessions);
        DataStore.logActivity('fa-clock', `Updated session: ${title}`);
        App.toast('Session updated!', 'success');
      }
    } else {
      sessions.push({ id: generateId('ses'), eventId, title, speaker, startTime, endTime, location, description });
      DataStore.saveSessions(sessions);
      DataStore.logActivity('fa-calendar-plus', `Added session: ${title}`);
      App.toast('Session added to schedule!', 'success');
    }

    this.resetForm();
    this.render();
  },

  edit(id) {
    const s = DataStore.getSessions().find(x => x.id === id);
    if (!s) return;
    document.getElementById('editSessionId').value = s.id;
    document.getElementById('sesEventSelect').value = s.eventId;
    document.getElementById('sesTitle').value = s.title;
    document.getElementById('sesSpeaker').value = s.speaker;
    document.getElementById('sesStartTime').value = s.startTime;
    document.getElementById('sesEndTime').value = s.endTime;
    document.getElementById('sesLocation').value = s.location;
    document.getElementById('sesDescription').value = s.description || '';
    document.getElementById('sesFormTitle').textContent = 'Edit Session';
    document.getElementById('saveSesBtn').innerHTML = '<i class="fa-solid fa-floppy-disk"></i> Update Session';
    document.getElementById('cancelEditSesBtn').classList.remove('hidden');
  },

  resetForm() {
    document.getElementById('scheduleForm')?.reset();
    document.getElementById('editSessionId').value = '';
    document.getElementById('sesFormTitle').textContent = 'Add Session';
    document.getElementById('saveSesBtn').innerHTML = '<i class="fa-solid fa-plus"></i> Save Session';
    document.getElementById('cancelEditSesBtn').classList.add('hidden');
  },

  confirmDelete(id) {
    const s = DataStore.getSessions().find(x => x.id === id);
    if (!s) return;
    App.confirm('Delete Session', `Delete session "${s.title}" from the schedule?`, () => {
      DataStore.saveSessions(DataStore.getSessions().filter(x => x.id !== id));
      DataStore.logActivity('fa-trash', `Deleted session: ${s.title}`);
      App.toast('Session deleted.', 'info');
      this.render();
    });
  }
};
