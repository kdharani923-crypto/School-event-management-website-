# EventSchool — School Event Management System

- **Task ID:** WD-SCH-005
- **Student Code:** DAS-SCH-005
- **Domain:** School Event Management
- **Company:** Data Alcott Systems
- **Project Type:** Frontend Web Application (HTML5, CSS3, Vanilla JavaScript)

## Features Implemented

1. **Simulated Authentication (`login.html`, `register.html`)**
   - Login, registration, Remember Me, password visibility toggle, and logout.
   - Role-based navigation (`Admin`, `Coordinator`, `Volunteer`).
   - Protected dashboard redirect for unauthenticated users.
   - *Note:* Frontend-only demonstration auth using `localStorage` — **not** production security.

2. **Dashboard Overview (`dashboard.js`)**
   - 6 live KPI stat cards (Total Events, Upcoming Events, Total Registrations, Total Volunteers, Total Budget Income, Total Expenses).
   - Chart.js analytics: Monthly Event Statistics, Event Category Distribution, Budget Overview (Income vs Expenses in ₹).
   - Upcoming Events, Recent Registrations, Recent Activity feed, Quick Action buttons, and Interactive Event Calendar.

3. **Event Management (`events.js`)**
   - Full CRUD (Create, Read, Update, Delete with confirmation dialog).
   - Card View and Table View toggle.
   - Search by title/venue, filter by category & status, sort by date/title.
   - Event Details modal showing registration capacity, sessions, volunteers, and budget summary.
   - Prevents past dates for new events and invalid start/end times.

4. **Registration Management (`registrations.js`)**
   - Register, edit, remove participants across 5 types (Student, Teacher, Parent, Guest Speaker, Volunteer).
   - Duplicate registration prevention (same email + same event).
   - Capacity enforcement and Check-In / Check-Out attendance status updates.

5. **Schedule Planning (`schedule.js`)**
   - Add, edit, delete sessions grouped by event with visual daily timelines.
   - Validates start and end time ranges.

6. **Resource Management (`resources.js`)**
   - Track venues, audio equipment, projectors, chairs, tables, sports gear, and decorations.
   - Live Available/Allocated counts, search, type filter, and status filter.

7. **Volunteer Coordination (`volunteers.js`)**
   - Assign volunteers to events with roles, availability, and tasks.
   - Toggle task completion status live.

8. **Budget Tracking in ₹ (`budget.js`)**
   - Income & expense transactions with full CRUD.
   - Automatic total income, expenses, remaining balance, event-wise summary, Chart.js breakdowns, and overspending alerts.

9. **Photo Gallery (`gallery.js`)**
   - Add photos via image URL, filter by event, full-screen lightbox preview, and delete.

10. **Reports & Analytics (`reports.js`)**
    - 5 dynamic report tabs: Event Summary, Participant Registrations, Attendance, Volunteers, Budget.
    - Filter by event and date range, export Registrations & Budget to CSV, and browser print support.

11. **Bonus UX Features (`app.js`)**
    - Light & Dark Mode toggle (persisted in `localStorage`).
    - Responsive desktop, tablet, and mobile layouts with hamburger drawer menu.
    - Global search, notifications dropdown, confirmation modals, toast alerts, and Settings data reset.

## Demo Login Credentials

> All demo accounts use password: `password123`

| Role | Email | Password |
| :--- | :--- | :--- |
| Admin | `admin@eventschool.edu` | `password123` |
| Coordinator | `coordinator@eventschool.edu` | `password123` |
| Volunteer | `volunteer@eventschool.edu` | `password123` |

## How to Run in VS Code

1. Open the `EventSchool` folder in **VS Code**.
2. Install the **Live Server** extension (by Ritwick Dey) if not already installed.
3. Right-click `login.html` (or `index.html`) and select **Open with Live Server**.
4. Log in with any demo account above or register a new simulated account.

## Folder Structure

```text
EventSchool/
├── index.html          # Main SPA dashboard shell (11 navigable sections)
├── login.html          # Simulated login page with demo quick-fill
├── register.html       # Simulated registration page with role picker
├── css/
│   ├── style.css       # Core design system, components, light/dark themes, print styles
│   ├── responsive.css  # Tablet & mobile breakpoints and drawer sidebar
│   └── login.css       # Auth pages split layout styling
├── js/
│   ├── data.js         # LocalStorage persistence, seed data & formatters
│   ├── auth.js         # Simulated auth, route guard & role permissions
│   ├── dashboard.js    # KPIs, Chart.js analytics, activity & calendar
│   ├── events.js       # Event CRUD, card/table view, filters & details modal
│   ├── registrations.js# Participant CRUD, duplicate check & check-in/out
│   ├── schedule.js     # Event sessions & daily timelines
│   ├── resources.js    # Resource inventory & allocation tracking
│   ├── volunteers.js   # Volunteer assignment & task completion
│   ├── budget.js       # ₹ Income/expense tracking, charts & overspend alerts
│   ├── gallery.js      # Image URL gallery, filter & lightbox preview
│   ├── reports.js      # Dynamic reports, CSV export & print view
│   └── app.js          # SPA router, theme, dropdowns, modals & toasts
├── assets/
│   └── images/         # Offline-ready SVG event cover illustrations
└── README.md           # Project documentation
```

## Deployment (GitHub Pages / Netlify)

- **GitHub Pages:** Push the `EventSchool/` contents to a GitHub repository, open **Settings → Pages**, select the `main` branch and `/ (root)`, then save.
- **Netlify:** Drag and drop the `EventSchool/` folder into Netlify Drop, or connect the GitHub repository with no build command and publish directory `.`.

## Limitations

- Authentication and data persistence are **browser-local** (`localStorage`). Data does not sync across different browsers or devices.
- Clearing browser site data resets changes back to the default sample dataset.
- Chart.js, Font Awesome, and Google Fonts load from CDNs; an internet connection is recommended for icons and charts (all SVG cover images work offline).
