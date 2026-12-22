/* ==========================================================
   EventSchool - Photo Gallery Module (gallery.js)
   Add by URL, filter by event, lightbox preview, delete
   ========================================================== */

const GalleryModule = {
  init() {
    document.getElementById('galleryForm')?.addEventListener('submit', (e) => {
      e.preventDefault();
      this.handleAdd();
    });
    document.getElementById('galleryEventFilter')?.addEventListener('change', () => this.render());
  },

  refreshDropdowns() {
    populateEventSelect('galEventSelect', false);
    populateEventSelect('galleryEventFilter', true, 'All Events');
  },

  render() {
    this.refreshDropdowns();
    const grid = document.getElementById('galleryGrid');
    if (!grid) return;

    const evFilter = document.getElementById('galleryEventFilter')?.value || 'all';
    const items = DataStore.getGallery().filter(g => evFilter === 'all' || g.eventId === evFilter);

    if (!items.length) {
      grid.innerHTML = `<div class="card empty-state" style="grid-column:1/-1;"><i class="fa-regular fa-images"></i><h3>No photos yet</h3><p>Add an event photo using an image URL above.</p></div>`;
      return;
    }

    grid.innerHTML = items.map(g => `
      <div class="gallery-card">
        <div class="gallery-img-wrap" onclick="GalleryModule.openLightbox('${g.id}')">
          <img src="${escapeHtml(g.imageUrl)}" alt="${escapeHtml(g.caption)}" onerror="this.src='assets/images/science-exhibition.svg'">
        </div>
        <div class="gallery-caption">
          <div>
            <strong>${escapeHtml(g.caption)}</strong>
            <span>${escapeHtml(DataStore.getEventTitle(g.eventId))}</span>
          </div>
          <button class="btn-icon delete" title="Delete Photo" onclick="GalleryModule.confirmDelete('${g.id}')">
            <i class="fa-solid fa-trash"></i>
          </button>
        </div>
      </div>
    `).join('');
  },

  handleAdd() {
    const imageUrl = document.getElementById('galImageUrl').value.trim();
    const caption = document.getElementById('galCaption').value.trim();
    const eventId = document.getElementById('galEventSelect').value;

    if (!imageUrl || !caption || !eventId) {
      App.toast('Please fill in image URL, caption, and associated event.', 'error');
      return;
    }

    const items = DataStore.getGallery();
    items.unshift({
      id: generateId('gal'),
      eventId,
      caption,
      imageUrl,
      addedAt: new Date().toISOString().split('T')[0]
    });
    DataStore.saveGallery(items);
    DataStore.logActivity('fa-image', `Added photo "${caption}" to gallery`);
    document.getElementById('galleryForm')?.reset();
    App.toast('Photo added to gallery!', 'success');
    this.render();
  },

  openLightbox(id) {
    const g = DataStore.getGallery().find(x => x.id === id);
    if (!g) return;
    document.getElementById('lightboxImg').src = g.imageUrl;
    document.getElementById('lightboxCaption').textContent = g.caption;
    document.getElementById('lightboxEvent').textContent = DataStore.getEventTitle(g.eventId);
    App.openModal('lightboxModal');
  },

  confirmDelete(id) {
    const g = DataStore.getGallery().find(x => x.id === id);
    if (!g) return;
    App.confirm('Delete Photo', `Remove "${g.caption}" from the gallery?`, () => {
      DataStore.saveGallery(DataStore.getGallery().filter(x => x.id !== id));
      DataStore.logActivity('fa-trash', `Deleted gallery photo: ${g.caption}`);
      App.toast('Photo deleted.', 'info');
      this.render();
    });
  }
};
