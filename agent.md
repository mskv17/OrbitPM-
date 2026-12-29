# OrbitPM — AI Agent Engineering Guide (`agent.md`)

Welcome, Agent. This document is the **canonical instruction manual** for all AI agents and developers operating in the OrbitPM repository. It details operational rules, token reduction strategies, architectural conventions across Frontend, Backend, and Test suites, and instructions for maintaining synchronization.

---

## ⚡ Top Golden Directives

> [!IMPORTANT]
> ### 1. Read `docs/schema.md` First (Token Optimization Rule)
> - **ALWAYS inspect [`docs/schema.md`](file:///d:/OrbitPM/docs/schema.md) before searching or reading backend model files or controller files.**
> - `docs/schema.md` contains the full, verified database schemas for all 14 MongoDB collections (User, Organization, Member, Project, Board, List, Card, Comment, Attachment, Activity, Notification, Invitation, Document, Wireframe, Milestone), compound indexes, types, refs, and default values.
> - **Only read actual backend model or controller files when the required information is NOT present in `schema.md`**. This strictly cuts down token usage and minimizes unnecessary context bloat.
> - **Schema Maintenance Duty**: Whenever you modify or add any Mongoose schema, you **MUST update `docs/schema.md`** immediately in the exact established format.

> [!CAUTION]
> ### 2. Strict Prompt Scope & Engineer Intent
> - **Only do what the prompt engineer asks or prompts.**
> - Do not perform unsolicited refactoring, invent arbitrary dependencies, or inject rigid, fragmented input forms when a flexible, streamlined workspace is requested (e.g. PRD/FRD drafting must remain Notion/Google Docs style, freeform in a single content body with one-click templates).
> - Respect all architectural boundaries, constraints, and instructions given by the user.

> [!TIP]
> ### 3. Automated Test Synchronization Rule
> - Whenever frontend components, navigation tabs, routes, modals, or backend endpoints are modified, **you must review and update the Playwright test suite in `/test`** (`test/tests/*.spec.js`).
> - Keep tests in sync with UI updates (e.g. "Start from Scratch" wireframe mode, PRD/FRD tab switches, roadmap deliverable toggling, deep linking parameters).

---

## 📁 Repository Structure

```
OrbitPM/
├── backend/                  # Node.js + Express.js API Server (Port: 1800)
│   ├── controllers/          # Business logic & request handlers
│   ├── models/               # Mongoose schemas (Documented in docs/schema.md)
│   ├── routes/               # Express route definitions
│   ├── utils/                # Error handling (AppError), responses (sendResponse)
│   ├── seedData.js           # Idempotent seed script (`npm run seed`)
│   └── .env                  # Backend environment configuration
├── frontend/                 # React 19 + Vite SPA (Port: 4321)
│   ├── src/
│   │   ├── components/       # UI, kanban, product, organization components
│   │   ├── hooks/            # Custom hooks (useStorageUpload, AuthMe)
│   │   ├── pages/            # Page views (ProjectBoardPage, DashboardPage, AuthPage)
│   │   ├── services/         # Axios API client, Socket.io client
│   │   └── utils/            # Helper utilities, validators, initials
│   └── vite.config.js        # Vite build & plugin configuration
├── test/                     # Playwright End-to-End Test Suite
│   ├── tests/                # Test specifications (*.spec.js)
│   │   ├── fixtures/         # Shared test helpers & seed credentials
│   │   ├── auth.spec.js
│   │   ├── organization.spec.js
│   │   ├── kanban.spec.js
│   │   ├── product-management.spec.js
│   │   └── notifications.spec.js
│   ├── playwright.config.js  # Playwright configuration
│   └── package.json          # Test dependencies & execution scripts
├── docs/
│   └── schema.md             # ⭐ Single Source of Truth for Database Models
└── agent.md                  # This AI Agent Engineering Guide
```

---

## 🏛️ Data Hierarchy & Domain Models

OrbitPM represents a complete **Product & Project Management Platform**, bridging product specification and agile sprint execution:

```mermaid
graph TD
  User["User (Admin/User)"] --> Member["Member (Owner/Admin/Editor/Viewer)"]
  Organization["Organization"] --> Member
  Organization --> Project["Project"]
  
  subgraph Product Management Hub
    Project --> Document["Document (PRD / FRD)"]
    Project --> Wireframe["Wireframe (Scratch / Figma / Image)"]
    Project --> Milestone["Milestone (Quarterly Roadmap)"]
  end
  
  subgraph Sprint Execution Hub
    Project --> Board["Kanban Board"]
    Board --> List["Kanban List"]
    List --> Card["Card / Ticket"]
    Card --> Comment["Comments"]
    Card --> Attachment["Attachments (Supabase S3)"]
  end

  Project --> Activity["Activity Logs"]
  User --> Notification["Real-Time Notifications"]
```

---

## 🛠️ Backend Guidelines & Conventions

1. **Environment Configuration**:
   - Environment variables are defined in [`backend/.env`](file:///d:/OrbitPM/backend/.env).
   - When executing standalone Node scripts, always resolve the path explicitly:
     ```javascript
     dotenv.config({ path: path.join(__dirname, ".env") });
     ```

2. **Error Handling & Response Format**:
   - Always throw custom `AppError(message, statusCode)` inside controllers.
   - Use `sendResponse(res, statusCode, message, data)` for all successful HTTP returns.

3. **Multi-Tenant Authorization & Roles**:
   - Verify organization membership before any read/write operations:
     ```javascript
     await verifyMemberForProject(project.organization, req.user._id, ["owner", "admin", "editor"], "perform action");
     ```
   - Role hierarchy: `owner > admin > editor > viewer`.
   - Block suspended members (`isSuspended: true`) and ignore soft-deleted documents (`isDeleted: false`).

4. **Storage Pipeline (Supabase S3 Direct Upload)**:
   - Use `POST /api/storage/create-path` to acquire signed upload URLs for valid storage categories: `"attachments"`, `"wireframes"`, `"documents"`, `"avathar"`, `"logo"`.
   - Never stream large file binaries through Node.js Express memory.

5. **Socket.io Real-Time Synchronization**:
   - Rooms: `board:<boardId>`, `card:<cardId>`, `user:<userId>`.
   - Standard events: `card:moved`, `card:created`, `card:updated`, `card:deleted`, `list:created`, `notification:received`.

6. **Production Readiness**:
   - Must pass `cd backend; npm run lint` with **0 errors and 0 warnings**.

---

## 🎨 Frontend Guidelines & Conventions

1. **Component Design System**:
   - Use OrbitPM's styling conventions: clean card borders (`#e2e8f0`), Lucide icons, responsive modals, and alert badges.
   - **Lucide Icons Precaution**: Always verify that an icon is actually exported by `lucide-react`. For example, Figma is not exported; use `Layers` or custom SVG icons instead.

2. **React 19 & State Rules**:
   - Never trigger un-guarded `setState` calls directly within render-phase hooks or effects without dependency checking.
   - For state dependent on URL params, use React's state-adjustment-during-render pattern with a previous-state guard.

3. **Project Hub Tab Navigation**:
   - Controlled via URL search parameters: `?tab=board|prd|frd|wireframes|roadmap`.
   - Keeps browser history, bookmarks, and deep links functional.

4. **Product Management Components**:
   - [`DocumentEditorModal.jsx`](file:///d:/OrbitPM/frontend/src/components/product/DocumentEditorModal.jsx): Freeform Notion/Google Docs-style drafting editor with quick markdown format snippets and one-click templates.
   - [`PrdView.jsx`](file:///d:/OrbitPM/frontend/src/components/product/PrdView.jsx) & [`FrdView.jsx`](file:///d:/OrbitPM/frontend/src/components/product/FrdView.jsx): Full specifications listings, search, and document reader modals.
   - [`WireframesView.jsx`](file:///d:/OrbitPM/frontend/src/components/product/WireframesView.jsx) & [`WireframeModal.jsx`](file:///d:/OrbitPM/frontend/src/components/product/WireframeModal.jsx): Multi-device frames (Desktop, Mobile, Tablet, Responsive) supporting 3 creation modes: "Start from Scratch" (blueprint concept), "Figma Prototype Embed", and "Image Upload".
   - [`RoadmapView.jsx`](file:///d:/OrbitPM/frontend/src/components/product/RoadmapView.jsx) & [`MilestoneModal.jsx`](file:///d:/OrbitPM/frontend/src/components/product/MilestoneModal.jsx): Quarterly milestone timeline with interactive deliverables checklist.

5. **Production Readiness**:
   - Must pass `cd frontend; npm run lint` with **0 errors and 0 warnings**.
   - Must pass `cd frontend; npm run build` with clean Vite compilation.

---

## 🧪 End-to-End Testing Guidelines (Playwright)

1. **Location & Setup**:
   - Located in the `/test` directory (`d:\OrbitPM\test`).
   - Do not run `npm i` automatically unless requested; the engineer installs with `npm i`.
   - Run tests:
     ```bash
     cd test
     npm test                  # Run all E2E tests headless
     npm run test:headed       # Run tests with visible browser
     npm run test:ui           # Launch Playwright UI mode
     ```

2. **Test Specifications**:
   - `auth.spec.js`: Login, signup, password reset request, and route protection.
   - `organization.spec.js`: Dashboard statistics, organization details, and member privileges.
   - `kanban.spec.js`: Board lists, cards, checklist items, comments, attachments, and activity drawer.
   - `product-management.spec.js`:
     - PRD document reading and editing.
     - FRD technical specifications viewer.
     - Wireframe device filtering, "Start from Scratch" blueprint mode, Figma prototype embed, and fullscreen lightbox viewer.
     - Roadmap quarterly timeline, progress bars, and deliverable checklist toggles.
   - `notifications.spec.js`: Notification bell, badge count, popover drawer, and deep linking into cards.

3. **Database Seed Data**:
   - Tests run against the deterministic database state created by:
     ```bash
     cd backend
     npm run seed
     ```
   - Seed user: `Muhammed Sinan K V` (`muhammedsinankv06@gmail.com` / `password123`).
   - Seed organization: `OrbitPM` (`orbitpm-5cf46d`).
   - Seed projects: `OrbitPM Web App` and `OrbitPM Backend Engine`.

---

## 📋 Checklist for Future Turns

Before declaring any feature complete:
- [ ] Has `docs/schema.md` been checked first before reading code files?
- [ ] Has `docs/schema.md` been updated if any DB schema was touched?
- [ ] Does the implementation strictly address the prompt without unnecessary changes?
- [ ] Have the Playwright tests in `/test` been updated to cover any UI/flow modifications?
- [ ] Does `cd backend; npm run lint` pass with 0 errors/warnings?
- [ ] Does `cd frontend; npm run lint` pass with 0 errors/warnings?
- [ ] Does `cd frontend; npm run build` compile cleanly?
