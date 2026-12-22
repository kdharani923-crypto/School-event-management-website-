/* ==========================================================
   EventSchool - School Event Management System (WD-SCH-005)
   Data Layer & LocalStorage Persistence (data.js)
   All application data is managed via JavaScript arrays/objects
   and persisted in browser LocalStorage (no backend/database).
   ========================================================== */

const STORAGE_KEYS = {
  EVENTS: 'eventschool_events',
  REGISTRATIONS: 'eventschool_registrations',
  SESSIONS: 'eventschool_sessions',
  RESOURCES: 'eventschool_resources',
  VOLUNTEERS: 'eventschool_volunteers',
  TRANSACTIONS: 'eventschool_transactions',
  GALLERY: 'eventschool_gallery',
  ACTIVITIES: 'eventschool_activities',
  USERS: 'eventschool_users',
  CURRENT_USER: 'eventschool_current_user',
  THEME: 'eventschool_theme',
  NOTIFICATIONS: 'eventschool_notifications',
  INITIALIZED: 'eventschool_initialized_v1'
};

const EVENT_CATEGORIES = [
  'Academic',
  'Cultural',
  'Sports',
  'Workshop',
  'Parent-Teacher Meeting',
  'Celebration'
];

const EVENT_STATUSES = [
  'Planning',
  'Open for Registration',
  'In Progress',
  'Completed',
  'Cancelled'
];

const PARTICIPANT_TYPES = [
  'Student',
  'Teacher',
  'Parent',
  'Guest Speaker',
  'Volunteer'
];

const RESOURCE_TYPES = [
  'Venue',
  'Audio Equipment',
  'Projector',
  'Chairs',
  'Tables',
  'Sports Equipment',
  'Decorations',
  'Other'
];

const EXPENSE_CATEGORIES = [
  'Sponsorship & Grants',
  'Registration Fees',
  'School Allocation',
  'Stage & Decorations',
  'Audio & Lighting',
  'Catering & Refreshments',
  'Prizes & Trophies',
  'Printing & Stationery',
  'Equipment Rental',
  'Other'
];

// Helper to get relative future date string YYYY-MM-DD from today
function getFutureDate(daysFromToday) {
  const d = new Date();
  d.setDate(d.getDate() + daysFromToday);
  return d.toISOString().split('T')[0];
}

// Default Demo Users (Frontend simulation only - NOT production security)
const DEFAULT_USERS = [
  {
    id: 'usr-1',
    name: 'Dr. Priya Sharma',
    email: 'admin@eventschool.edu',
    password: 'password123',
    role: 'Admin'
  },
  {
    id: 'usr-2',
    name: 'Rohan Kulkarni',
    email: 'coordinator@eventschool.edu',
    password: 'password123',
    role: 'Coordinator'
  },
  {
    id: 'usr-3',
    name: 'Ananya Nair',
    email: 'volunteer@eventschool.edu',
    password: 'password123',
    role: 'Volunteer'
  }
];

// Default Seed Data
function getSeedData() {
  const events = [
    {
      id: 'evt-1',
      title: 'Annual Science Exhibition',
      description: 'Inter-class showcase of innovative working models in physics, renewable energy, biology, and environmental sustainability.',
      category: 'Academic',
      date: getFutureDate(8),
      startTime: '09:00',
      endTime: '15:30',
      venue: 'Main Auditorium & Science Block',
      maxParticipants: 180,
      status: 'Open for Registration',
      imageUrl: 'assets/images/science-exhibition.svg',
      budgetLimit: 45000
    },
    {
      id: 'evt-2',
      title: 'School Sports Day',
      description: 'Annual inter-house athletics championship featuring track races, relay events, long jump, tug-of-war, and march past.',
      category: 'Sports',
      date: getFutureDate(22),
      startTime: '07:30',
      endTime: '16:00',
      venue: 'Central Sports Ground',
      maxParticipants: 300,
      status: 'Open for Registration',
      imageUrl: 'assets/images/sports-day.svg',
      budgetLimit: 60000
    },
    {
      id: 'evt-3',
      title: 'Cultural Fest',
      description: 'A vibrant celebration of classical and contemporary music, folk dance, theatre skits, and live art competitions.',
      category: 'Cultural',
      date: getFutureDate(38),
      startTime: '10:00',
      endTime: '18:00',
      venue: 'Open Air Amphitheatre',
      maxParticipants: 250,
      status: 'Planning',
      imageUrl: 'assets/images/cultural-fest.svg',
      budgetLimit: 75000
    },
    {
      id: 'evt-4',
      title: 'Robotics Workshop',
      description: 'Hands-on STEM bootcamp introducing students to Arduino microcontrollers, ultrasonic sensors, and autonomous bot design.',
      category: 'Workshop',
      date: getFutureDate(14),
      startTime: '10:00',
      endTime: '14:00',
      venue: 'Innovation & Computer Lab 2',
      maxParticipants: 60,
      status: 'Open for Registration',
      imageUrl: 'assets/images/robotics-workshop.svg',
      budgetLimit: 25000
    },
    {
      id: 'evt-5',
      title: 'Annual Day Celebration',
      description: 'Grand culmination of the academic year featuring prize distribution, chief guest keynote, and student performances.',
      category: 'Celebration',
      date: getFutureDate(62),
      startTime: '16:00',
      endTime: '20:30',
      venue: 'Grand School Auditorium',
      maxParticipants: 400,
      status: 'Planning',
      imageUrl: 'assets/images/annual-day.svg',
      budgetLimit: 90000
    },
    {
      id: 'evt-6',
      title: 'Parent-Teacher Meeting',
      description: 'Scheduled academic review meeting for parents and teachers to discuss term performance, feedback, and study plans.',
      category: 'Parent-Teacher Meeting',
      date: getFutureDate(4),
      startTime: '09:30',
      endTime: '13:30',
      venue: 'Respective Classrooms (Blocks A & B)',
      maxParticipants: 200,
      status: 'In Progress',
      imageUrl: 'assets/images/ptm.svg',
      budgetLimit: 15000
    }
  ];

  const registrations = [
    { id: 'reg-1', name: 'Aarav Mehta', type: 'Student', email: 'aarav.mehta@student.edu', phone: '9876501001', eventId: 'evt-1', status: 'Checked In', registeredAt: getFutureDate(-6) },
    { id: 'reg-2', name: 'Diya Patel', type: 'Student', email: 'diya.patel@student.edu', phone: '9876501002', eventId: 'evt-1', status: 'Checked In', registeredAt: getFutureDate(-5) },
    { id: 'reg-3', name: 'Kabir Verma', type: 'Student', email: 'kabir.verma@student.edu', phone: '9876501003', eventId: 'evt-1', status: 'Registered', registeredAt: getFutureDate(-4) },
    { id: 'reg-4', name: 'Dr. Arvind Rao', type: 'Guest Speaker', email: 'arvind.rao@iisc.demo', phone: '9876501004', eventId: 'evt-1', status: 'Registered', registeredAt: getFutureDate(-3) },
    { id: 'reg-5', name: 'Saanvi Deshmukh', type: 'Student', email: 'saanvi.d@student.edu', phone: '9876501005', eventId: 'evt-2', status: 'Registered', registeredAt: getFutureDate(-3) },
    { id: 'reg-6', name: 'Vivaan Reddy', type: 'Student', email: 'vivaan.r@student.edu', phone: '9876501006', eventId: 'evt-2', status: 'Checked In', registeredAt: getFutureDate(-2) },
    { id: 'reg-7', name: 'Meera Iyer', type: 'Teacher', email: 'meera.iyer@school.edu', phone: '9876501007', eventId: 'evt-3', status: 'Registered', registeredAt: getFutureDate(-2) },
    { id: 'reg-8', name: 'Ishaan Gupta', type: 'Student', email: 'ishaan.g@student.edu', phone: '9876501008', eventId: 'evt-4', status: 'Checked In', registeredAt: getFutureDate(-1) },
    { id: 'reg-9', name: 'Riya Joshi', type: 'Student', email: 'riya.joshi@student.edu', phone: '9876501009', eventId: 'evt-4', status: 'Registered', registeredAt: getFutureDate(-1) },
    { id: 'reg-10', name: 'Suresh Menon', type: 'Parent', email: 'suresh.menon@parent.demo', phone: '9876501010', eventId: 'evt-6', status: 'Checked In', registeredAt: getFutureDate(-4) },
    { id: 'reg-11', name: 'Kavita Singh', type: 'Parent', email: 'kavita.singh@parent.demo', phone: '9876501011', eventId: 'evt-6', status: 'Checked Out', registeredAt: getFutureDate(-4) },
    { id: 'reg-12', name: 'Neha Bansal', type: 'Volunteer', email: 'neha.b@student.edu', phone: '9876501012', eventId: 'evt-5', status: 'Registered', registeredAt: getFutureDate(0) }
  ];

  const sessions = [
    { id: 'ses-1', eventId: 'evt-1', title: 'Inauguration & Welcome Address', speaker: 'Dr. Priya Sharma', startTime: '09:00', endTime: '09:45', location: 'Main Auditorium Stage', description: 'Opening ceremony, lamp lighting, and keynote overview.' },
    { id: 'ses-2', eventId: 'evt-1', title: 'Renewable Energy Working Models', speaker: 'Grade 9 & 10 Finalists', startTime: '10:00', endTime: '12:30', location: 'Science Block Hall A', description: 'Interactive judging round for solar and wind prototypes.' },
    { id: 'ses-3', eventId: 'evt-1', title: 'Keynote: Future of Green Tech', speaker: 'Dr. Arvind Rao', startTime: '13:30', endTime: '14:30', location: 'Main Auditorium', description: 'Guest lecture on sustainable science careers.' },
    { id: 'ses-4', eventId: 'evt-2', title: 'March Past & Torch Lighting', speaker: 'Sports Captain Team', startTime: '07:45', endTime: '08:30', location: 'Central Track Field', description: 'House parade and ceremonial oath taking.' },
    { id: 'ses-5', eventId: 'evt-2', title: '100m & 4x100m Relay Finals', speaker: 'Coach Vikram Rana', startTime: '10:00', endTime: '12:00', location: 'Track Lanes 1–8', description: 'Finals across Junior and Senior divisions.' },
    { id: 'ses-6', eventId: 'evt-4', title: 'Arduino & Sensor Fundamentals', speaker: 'Prof. Siddharth Jain', startTime: '10:00', endTime: '11:45', location: 'Computer Lab 2', description: 'Hands-on circuit wiring and ultrasonic distance demo.' },
    { id: 'ses-7', eventId: 'evt-6', title: 'Grade 6–10 Academic Review', speaker: 'Class Teachers Panel', startTime: '09:30', endTime: '13:30', location: 'Blocks A & B', description: 'Individual parent consultations with subject teachers.' }
  ];

  const resources = [
    { id: 'res-1', name: 'Main Auditorium Hall', type: 'Venue', quantity: 1, eventId: 'evt-1', status: 'Allocated', description: 'Air-conditioned hall with 450 seating capacity.' },
    { id: 'res-2', name: 'Wireless PA Sound System', type: 'Audio Equipment', quantity: 4, eventId: 'evt-3', status: 'Allocated', description: 'Includes dual speakers, mixer console, and 6 wireless mics.' },
    { id: 'res-3', name: '4K Laser Projector', type: 'Projector', quantity: 3, eventId: 'evt-1', status: 'Allocated', description: 'High-brightness projectors for stage presentations.' },
    { id: 'res-4', name: 'Folding Banquet Chairs', type: 'Chairs', quantity: 250, eventId: 'evt-5', status: 'Available', description: 'Stackable cushioned chairs stored in Warehouse B.' },
    { id: 'res-5', name: 'Exhibition Display Tables', type: 'Tables', quantity: 45, eventId: 'evt-1', status: 'Allocated', description: '6ft rectangular tables with cloth covers.' },
    { id: 'res-6', name: 'Track Starting Blocks & Hurdles', type: 'Sports Equipment', quantity: 16, eventId: 'evt-2', status: 'Allocated', description: 'Regulation aluminum hurdles and starting kits.' },
    { id: 'res-7', name: 'Stage Backdrop & Floral Drapes', type: 'Decorations', quantity: 6, eventId: 'evt-3', status: 'Available', description: 'Reusable orange and gold festive backdrop sets.' },
    { id: 'res-8', name: 'Arduino Starter Kits', type: 'Other', quantity: 30, eventId: 'evt-4', status: 'Allocated', description: 'Complete boards, breadboards, jumpers, and sensors.' },
    { id: 'res-9', name: 'Portable First Aid Stations', type: 'Other', quantity: 4, eventId: 'evt-2', status: 'Available', description: 'Emergency medical supplies for outdoor events.' }
  ];

  const volunteers = [
    { id: 'vol-1', name: 'Ananya Nair', email: 'ananya.nair@student.edu', phone: '9822011001', eventId: 'evt-1', role: 'Registration Desk Lead', availability: 'Available', task: 'Coordinate participant badge check-in', taskCompleted: true },
    { id: 'vol-2', name: 'Siddharth Rao', email: 'siddharth.rao@student.edu', phone: '9822011002', eventId: 'evt-1', role: 'Stage Coordinator', availability: 'Busy', task: 'Assist guest speaker mic & slides setup', taskCompleted: false },
    { id: 'vol-3', name: 'Priyanka Das', email: 'priyanka.das@student.edu', phone: '9822011003', eventId: 'evt-2', role: 'Track Marshal', availability: 'Available', task: 'Manage relay baton handoff zones', taskCompleted: false },
    { id: 'vol-4', name: 'Arjun Malhotra', email: 'arjun.m@student.edu', phone: '9822011004', eventId: 'evt-3', role: 'Backstage Manager', availability: 'Available', task: 'Organize cultural performance lineup sheet', taskCompleted: true },
    { id: 'vol-5', name: 'Tanvi Kulkarni', email: 'tanvi.k@student.edu', phone: '9822011005', eventId: 'evt-4', role: 'Lab Mentor', availability: 'Available', task: 'Distribute and check Arduino kits', taskCompleted: false },
    { id: 'vol-6', name: 'Dev Sharma', email: 'dev.sharma@student.edu', phone: '9822011006', eventId: 'evt-6', role: 'Hospitality Guide', availability: 'Busy', task: 'Direct parents to classroom blocks', taskCompleted: true }
  ];

  const transactions = [
    { id: 'txn-1', eventId: 'evt-1', category: 'School Allocation', description: 'Annual science fair base budget grant', amount: 35000, type: 'Income', date: getFutureDate(-12) },
    { id: 'txn-2', eventId: 'evt-1', category: 'Sponsorship & Grants', description: 'Local STEM Foundation sponsorship', amount: 20000, type: 'Income', date: getFutureDate(-9) },
    { id: 'txn-3', eventId: 'evt-1', category: 'Stage & Decorations', description: 'Exhibition banners and booth signage', amount: 12500, type: 'Expense', date: getFutureDate(-5) },
    { id: 'txn-4', eventId: 'evt-1', category: 'Prizes & Trophies', description: 'Medals, shields, and merit certificates', amount: 9800, type: 'Expense', date: getFutureDate(-3) },
    { id: 'txn-5', eventId: 'evt-2', category: 'School Allocation', description: 'Sports department annual allocation', amount: 55000, type: 'Income', date: getFutureDate(-10) },
    { id: 'txn-6', eventId: 'evt-2', category: 'Equipment Rental', description: 'PA sound & tent canopy rental', amount: 18500, type: 'Expense', date: getFutureDate(-4) },
    { id: 'txn-7', eventId: 'evt-2', category: 'Catering & Refreshments', description: 'Energy drinks and snacks for athletes', amount: 14200, type: 'Expense', date: getFutureDate(-2) },
    { id: 'txn-8', eventId: 'evt-3', category: 'Sponsorship & Grants', description: 'Alumni association cultural fund', amount: 45000, type: 'Income', date: getFutureDate(-8) },
    { id: 'txn-9', eventId: 'evt-3', category: 'Audio & Lighting', description: 'Advance booking for stage lighting rig', amount: 28000, type: 'Expense', date: getFutureDate(-1) },
    { id: 'txn-10', eventId: 'evt-4', category: 'Registration Fees', description: 'Workshop kit fee from participants', amount: 24000, type: 'Income', date: getFutureDate(-6) },
    { id: 'txn-11', eventId: 'evt-4', category: 'Equipment Rental', description: 'Sensors, wires, and robotics components', amount: 27500, type: 'Expense', date: getFutureDate(-2) },
    { id: 'txn-12', eventId: 'evt-6', category: 'Printing & Stationery', description: 'Progress report folders and feedback forms', amount: 4200, type: 'Expense', date: getFutureDate(-1) }
  ];

  const gallery = [
    { id: 'gal-1', eventId: 'evt-1', caption: 'Solar Energy & Physics Showcase Setup', imageUrl: 'assets/images/science-exhibition.svg', addedAt: getFutureDate(-5) },
    { id: 'gal-2', eventId: 'evt-2', caption: 'Championship Trophy & Track Preview', imageUrl: 'assets/images/sports-day.svg', addedAt: getFutureDate(-4) },
    { id: 'gal-3', eventId: 'evt-3', caption: 'Stage Lighting & Music Fest Poster', imageUrl: 'assets/images/cultural-fest.svg', addedAt: getFutureDate(-3) },
    { id: 'gal-4', eventId: 'evt-4', caption: 'Arduino Robotics Lab Preparation', imageUrl: 'assets/images/robotics-workshop.svg', addedAt: getFutureDate(-2) },
    { id: 'gal-5', eventId: 'evt-5', caption: 'Annual Day Grand Stage Theme', imageUrl: 'assets/images/annual-day.svg', addedAt: getFutureDate(-1) },
    { id: 'gal-6', eventId: 'evt-6', caption: 'Parent-Teacher Collaboration Session', imageUrl: 'assets/images/ptm.svg', addedAt: getFutureDate(0) }
  ];

  const activities = [
    { id: 'act-1', icon: 'fa-calendar-plus', text: 'Annual Science Exhibition opened for registration', time: '2 hours ago' },
    { id: 'act-2', icon: 'fa-user-check', text: 'Aarav Mehta & Diya Patel checked in', time: '4 hours ago' },
    { id: 'act-3', icon: 'fa-indian-rupee-sign', text: 'Recorded ₹27,500 expense for Robotics Workshop kits', time: 'Yesterday' },
    { id: 'act-4', icon: 'fa-hands-helping', text: 'Ananya Nair completed registration desk setup', time: 'Yesterday' },
    { id: 'act-5', icon: 'fa-boxes-stacked', text: 'Allocated 45 Display Tables to Science Exhibition', time: '2 days ago' }
  ];

  const notifications = [
    { id: 'n-1', icon: 'fa-triangle-exclamation', text: 'Robotics Workshop budget overspent by ₹2,500', time: 'Just now' },
    { id: 'n-2', icon: 'fa-calendar-day', text: 'Parent-Teacher Meeting starts in 4 days', time: '1 hour ago' },
    { id: 'n-3', icon: 'fa-user-plus', text: '12 total participant registrations recorded', time: '3 hours ago' }
  ];

  return { events, registrations, sessions, resources, volunteers, transactions, gallery, activities, notifications };
}

// LocalStorage Helpers
const DataStore = {
  init() {
    if (!localStorage.getItem(STORAGE_KEYS.USERS)) {
      localStorage.setItem(STORAGE_KEYS.USERS, JSON.stringify(DEFAULT_USERS));
    }
    if (!localStorage.getItem(STORAGE_KEYS.INITIALIZED)) {
      const seed = getSeedData();
      localStorage.setItem(STORAGE_KEYS.EVENTS, JSON.stringify(seed.events));
      localStorage.setItem(STORAGE_KEYS.REGISTRATIONS, JSON.stringify(seed.registrations));
      localStorage.setItem(STORAGE_KEYS.SESSIONS, JSON.stringify(seed.sessions));
      localStorage.setItem(STORAGE_KEYS.RESOURCES, JSON.stringify(seed.resources));
      localStorage.setItem(STORAGE_KEYS.VOLUNTEERS, JSON.stringify(seed.volunteers));
      localStorage.setItem(STORAGE_KEYS.TRANSACTIONS, JSON.stringify(seed.transactions));
      localStorage.setItem(STORAGE_KEYS.GALLERY, JSON.stringify(seed.gallery));
      localStorage.setItem(STORAGE_KEYS.ACTIVITIES, JSON.stringify(seed.activities));
      localStorage.setItem(STORAGE_KEYS.NOTIFICATIONS, JSON.stringify(seed.notifications));
      localStorage.setItem(STORAGE_KEYS.INITIALIZED, 'true');
    }
  },

  get(key) {
    try {
      const raw = localStorage.getItem(key);
      return raw ? JSON.parse(raw) : [];
    } catch {
      return [];
    }
  },

  set(key, value) {
    localStorage.setItem(key, JSON.stringify(value));
  },

  getEvents() { return this.get(STORAGE_KEYS.EVENTS); },
  saveEvents(data) { this.set(STORAGE_KEYS.EVENTS, data); },

  getRegistrations() { return this.get(STORAGE_KEYS.REGISTRATIONS); },
  saveRegistrations(data) { this.set(STORAGE_KEYS.REGISTRATIONS, data); },

  getSessions() { return this.get(STORAGE_KEYS.SESSIONS); },
  saveSessions(data) { this.set(STORAGE_KEYS.SESSIONS, data); },

  getResources() { return this.get(STORAGE_KEYS.RESOURCES); },
  saveResources(data) { this.set(STORAGE_KEYS.RESOURCES, data); },

  getVolunteers() { return this.get(STORAGE_KEYS.VOLUNTEERS); },
  saveVolunteers(data) { this.set(STORAGE_KEYS.VOLUNTEERS, data); },

  getTransactions() { return this.get(STORAGE_KEYS.TRANSACTIONS); },
  saveTransactions(data) { this.set(STORAGE_KEYS.TRANSACTIONS, data); },

  getGallery() { return this.get(STORAGE_KEYS.GALLERY); },
  saveGallery(data) { this.set(STORAGE_KEYS.GALLERY, data); },

  getActivities() { return this.get(STORAGE_KEYS.ACTIVITIES); },
  logActivity(icon, text) {
    const acts = this.getActivities();
    acts.unshift({
      id: 'act-' + Date.now(),
      icon,
      text,
      time: new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })
    });
    this.set(STORAGE_KEYS.ACTIVITIES, acts.slice(0, 15));
  },

  getNotifications() { return this.get(STORAGE_KEYS.NOTIFICATIONS); },

  getEventTitle(eventId) {
    const ev = this.getEvents().find(e => e.id === eventId);
    return ev ? ev.title : 'Unknown Event';
  },

  resetAllData() {
    localStorage.removeItem(STORAGE_KEYS.INITIALIZED);
    this.init();
  }
};

// Shared Formatters & Utility Helpers
function generateId(prefix = 'id') {
  return `${prefix}-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`;
}

function formatINR(amount) {
  const num = Number(amount) || 0;
  return '₹' + num.toLocaleString('en-IN', { maximumFractionDigits: 0 });
}

function formatDate(dateStr) {
  if (!dateStr) return '—';
  const d = new Date(dateStr + 'T00:00:00');
  if (isNaN(d)) return dateStr;
  return d.toLocaleDateString('en-IN', { day: '2-digit', month: 'short', year: 'numeric' });
}

function formatTime12(timeStr) {
  if (!timeStr) return '—';
  const [h, m] = timeStr.split(':').map(Number);
  if (isNaN(h)) return timeStr;
  const suffix = h >= 12 ? 'PM' : 'AM';
  const h12 = h % 12 || 12;
  return `${h12}:${String(m || 0).padStart(2, '0')} ${suffix}`;
}

function escapeHtml(str) {
  return String(str ?? '')
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&#039;');
}

function getStatusBadgeClass(status) {
  switch (status) {
    case 'Open for Registration':
    case 'Completed':
    case 'Checked In':
    case 'Available':
      return 'badge-green';
    case 'In Progress':
    case 'Allocated':
      return 'badge-blue';
    case 'Planning':
    case 'Registered':
    case 'Busy':
      return 'badge-amber';
    case 'Cancelled':
    case 'Maintenance':
    case 'Unavailable':
      return 'badge-red';
    case 'Checked Out':
      return 'badge-purple';
    default:
      return 'badge-gray';
  }
}

function getCategoryBadgeClass(category) {
  switch (category) {
    case 'Academic': return 'badge-blue';
    case 'Cultural': return 'badge-purple';
    case 'Sports': return 'badge-green';
    case 'Workshop': return 'badge-orange';
    case 'Parent-Teacher Meeting': return 'badge-amber';
    case 'Celebration': return 'badge-red';
    default: return 'badge-gray';
  }
}

function isUpcomingEvent(event) {
  if (event.status === 'Cancelled' || event.status === 'Completed') return false;
  const today = new Date().toISOString().split('T')[0];
  return event.date >= today;
}

function populateEventSelect(selectId, includeAll = false, allLabel = 'All Events') {
  const el = document.getElementById(selectId);
  if (!el) return;
  const current = el.value;
  const events = DataStore.getEvents();
  el.innerHTML = includeAll
    ? `<option value="all">${allLabel}</option>`
    : `<option value="">-- Select Event --</option>`;
  events.forEach(ev => {
    const opt = document.createElement('option');
    opt.value = ev.id;
    opt.textContent = ev.title;
    el.appendChild(opt);
  });
  if (current && Array.from(el.options).some(o => o.value === current)) {
    el.value = current;
  }
}

// Initialize data immediately
DataStore.init();
