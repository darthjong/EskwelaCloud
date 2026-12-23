# EskwelaCloud

EskwelaCloud is a comprehensive School Management System built with React, TypeScript, Vite, and Tailwind CSS. It brings together student attendance, weighted grade tracking, automated printable report cards, registrar office management, fee payment processing, library circulation, teacher lesson plans and assignments, parent–teacher messaging, role-based access control (RBAC), and real-time notifications in a single Cloudflare Pages–ready web app.

## Features

- **Role-Based Access Control (RBAC)**: Five distinct roles (`Admin`, `Registrar`, `Teacher`, `Parent`, and `Student`) with strict module-level permissions, student data scoping (parents only see linked children; students only see their own records), an interactive permission matrix for Admins, and a security audit log.
- **Registrar Office**: Student admissions and enrollment modal, searchable and filterable student directory, enrollment standing and grade-level promotion controls, compliance document checklists, and official student record views.
- **Student Attendance**: Daily roll call by section and date (`Present`, `Late`, `Absent`, `Excused`), optional notes, bulk "Mark All Present" action, and cumulative attendance summaries. Marking a student `Absent` or `Late` automatically triggers an in-app and email alert.
- **Grade Tracking & Gradebook**: Interactive course gradebook matrix organized by term (`Term 1`–`Term 3`), custom weighted assessments (`Exam`, `Quiz`, `Essay`, `Lab`, `Project`), inline score editing, and automatic weighted average and GPA calculation. Posting or updating a grade automatically notifies the parent and student.
- **Automated Report Cards**: Print-ready academic report cards generated live from gradebook scores, attendance records, library clearance status, honor roll standing, and editable faculty advisor remarks (`Print / Save PDF` via browser print stylesheet).
- **Fee Payment Processing**: Tuition and fee ledger with invoice creation, status filtering (`Paid`, `Partial`, `Pending`, `Overdue`), partial and full payment processing (Card, Bank Transfer, Check, Cash), printable receipts, and one-click payment deadline reminders.
- **Library Management**: Catalog inventory management, copy availability tracking, book loan issuance, returns, 14-day renewals, automatic overdue detection with late fee calculation (`$0.50/day`), and one-click due-date reminders.
- **Teacher Portal**: Structured lesson plan authoring and assignment management with due dates, instructions, student submission tracking, and one-click syncing into the Gradebook.
- **Parent–Teacher Messaging**: Split-pane threaded conversations between faculty, parents, and students with unread indicators and automatic alert dispatch on new replies.
- **Parent & Student Portals**: Dedicated family view scoped to linked children (or the student's own profile) summarizing GPA, course grades, attendance, open assignments, borrowed library books, fee balance, and recent alerts.
- **Real-Time Alerts & Email Outbox**: Header Alerts drawer, toast notifications, full Notifications Center, per-event delivery preferences (`In-App` / `Email`), and an Email Outbox viewer for inspecting every dispatched notification.

## Role Switching & Demo Data

Because EskwelaCloud runs as a static client-side application without an external database or SMTP server:

- All records persist automatically in the browser's `localStorage` under the key `eskwelacloud_sms_state_v1`.
- Email alerts are logged and previewable in the built-in **Alerts & Email → Email Outbox** view (no external emails are actually sent).
- Use the **Active RBAC Role** selector at the bottom of the sidebar to preview the app as **Admin**, **Registrar**, **Teacher**, **Parent**, or **Student**.
- Use **Reset Sample Data** in the sidebar footer to restore the default seed records.

## Tech Stack

- **Frontend**: React 19, TypeScript, Vite 8
- **Styling**: Tailwind CSS v4 (`@tailwindcss/vite`), Lucide React icons
- **Fonts**: Plus Jakarta Sans, DM Sans, IBM Plex Mono (loaded via Google Fonts)
- **Persistence**: Browser `localStorage`

## Getting Started Locally

### Prerequisites

- Node.js 20 or newer (tested on Node.js 22)
- npm 10+

### Installation & Development

```bash
npm install
npm run dev
```

The dev server starts on port `3000`.

### Available Scripts

| Command | Description |
| :--- | :--- |
| `npm run dev` | Start the Vite development server |
| `npm run build` | Build the production static bundle into `dist/` |
| `npm run preview` | Preview the production build locally |
| `npm run lint` | Run TypeScript type-checking (`tsc --noEmit`) |
| `npm run clean` | Remove `dist/` |

## Deploying to Cloudflare Pages

EskwelaCloud is pre-configured for static hosting on Cloudflare Pages:

- **Framework preset**: `Vite` (or `None`)
- **Build command**: `npm run build`
- **Build output directory**: `dist`
- **SPA Routing**: Handled by `public/_redirects` (`/* /index.html 200`)
- **Security & Caching Headers**: Configured in `public/_headers`
- **Peer Dependency Note**: `esbuild` is pinned to `^0.28.0` in `package.json` for compatibility with `vite@8.x` during strict `npm install` on Cloudflare Pages.

## Project Structure

```text
├── public/
│   ├── _headers          # Cloudflare Pages security and caching headers
│   └── _redirects        # SPA fallback rule for client-side routing
├── src/
│   ├── assets/images/    # Bundled campus, library, and profile portraits
│   ├── components/       # Feature views (Registrar, Attendance, Gradebook, etc.)
│   ├── assets.ts         # ES imports for Vite-hashed static image assets
│   ├── rbac.ts           # Role definitions, permission matrix, scoping helpers
│   ├── seedData.ts       # Initial sample school records
│   ├── store.tsx         # App state, localStorage persistence, alert dispatcher
│   ├── types.ts          # Shared TypeScript interfaces
│   ├── App.tsx           # Main shell, RBAC navigation, role switcher, alert drawer
│   ├── index.css         # Tailwind v4 theme tokens and print stylesheet
│   └── main.tsx          # React entry point
├── index.html
├── package.json
├── tsconfig.json
└── vite.config.ts
```

## License

Apache-2.0
