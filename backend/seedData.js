import path from "path";
import { fileURLToPath } from "url";
import dotenv from "dotenv";
import mongoose from "mongoose";

// Resolve paths for environment variables
const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);
dotenv.config({ path: path.join(__dirname, ".env") });

import User from "./models/User.js";
import Organization from "./models/Organization.js";
import Member from "./models/Member.js";
import Project from "./models/Project.js";
import Board from "./models/Board.js";
import List from "./models/List.js";
import Card from "./models/Card.js";
import Comment from "./models/Comment.js";
import Activity from "./models/Activity.js";
import Notification from "./models/Notification.js";
import Document from "./models/Document.js";
import Wireframe from "./models/Wireframe.js";
import Milestone from "./models/Milestone.js";

async function seed() {
  console.log("Connecting to MongoDB...");
  await mongoose.connect(process.env.MONGO_URL);
  console.log("Connected successfully to MongoDB.");

  // 1. Find or create an owner user
  let user = await User.findOne({ isDeleted: false });
  if (!user) {
    console.log("No existing user found. Creating default admin user...");
    user = await User.create({
      name: "OrbitPM Admin",
      email: "admin@orbitpm.com",
      password: "password123", // placeholder hashed in real flow
      role: "admin",
      isVerified: true,
      totalOrganizations: 0,
      totalMemberShips: 0,
    });
    console.log(`Created user: ${user.name} (${user.email})`);
  } else {
    console.log(`Using existing user: ${user.name} (${user.email}, ID: ${user._id})`);
  }

  const orgSlug = `orbitpm-${user._id.toString().slice(-6)}`;

  // 2. Clean up previous seed data for OrbitPM org if exists to allow safe re-running
  const existingOrg = await Organization.findOne({
    $or: [{ slug: "orbitpm" }, { slug: orgSlug }, { name: "OrbitPM" }],
    owner: user._id,
  });

  if (existingOrg) {
    console.log(`Found existing OrbitPM organization (${existingOrg._id}). Cleaning up old test data...`);
    const oldCards = await Card.find({ organization: existingOrg._id });
    const oldCardIds = oldCards.map((c) => c._id);

    await Comment.deleteMany({ card: { $in: oldCardIds } });
    await Card.deleteMany({ organization: existingOrg._id });
    await List.deleteMany({ organization: existingOrg._id });
    await Board.deleteMany({ organization: existingOrg._id });
    await Project.deleteMany({ organization: existingOrg._id });
    await Member.deleteMany({ organization: existingOrg._id });
    await Activity.deleteMany({ organization: existingOrg._id });
    await Notification.deleteMany({ organization: existingOrg._id });
    await Document.deleteMany({ organization: existingOrg._id });
    await Wireframe.deleteMany({ organization: existingOrg._id });
    await Milestone.deleteMany({ organization: existingOrg._id });
    await Organization.deleteOne({ _id: existingOrg._id });
    console.log("Previous OrbitPM test data removed.");
  }

  // 3. Create the OrbitPM Organization
  console.log("Creating Organization: OrbitPM...");
  const org = await Organization.create({
    name: "OrbitPM",
    slug: orgSlug,
    description: "Official workspace for OrbitPM product development, agile sprints, and team collaboration.",
    logo: "https://images.unsplash.com/photo-1618005182384-a83a8bd57fbe?w=200&h=200&fit=crop",
    owner: user._id,
    totalProjects: 2,
    totalTeamMembers: 1,
    isActive: true,
    isDeleted: false,
  });

  // Create Owner Membership
  await Member.create({
    organization: org._id,
    user: user._id,
    title: "Product Lead / Founder",
    role: "owner",
    isSuspended: false,
    isDeleted: false,
  });

  // Track user org counts
  await User.findByIdAndUpdate(user._id, {
    $inc: { totalOrganizations: 1, totalMemberShips: 1 },
  });

  // 4. Create Project 1: Web Application
  console.log("Creating Project 1: OrbitPM Web App...");
  const project1 = await Project.create({
    name: "OrbitPM Web App",
    slug: "orbitpm-web-app",
    description: "React 19 & Vite frontend dashboard, real-time Kanban board, command palette, and notification center.",
    organization: org._id,
    owner: user._id,
    status: "active",
  });

  // Track Activity: Org & Project Creation
  await Activity.create({
    user: user._id,
    action: "created_organization",
    details: `Created organization "${org.name}"`,
    organization: org._id,
    project: project1._id,
    card: null,
  });

  await Activity.create({
    user: user._id,
    action: "created_project",
    details: `Created project "${project1.name}"`,
    organization: org._id,
    project: project1._id,
    card: null,
  });

  // Board for Project 1
  const board1 = await Board.create({
    name: "Sprint 1 - Core Frontend",
    description: "Active sprint items, UI components, and real-time collaboration widgets.",
    project: project1._id,
    organization: org._id,
    createdBy: user._id,
  });

  // Lists for Board 1
  const p1Lists = await List.insertMany([
    { name: "Todo", board: board1._id, project: project1._id, organization: org._id, position: 0 },
    { name: "In Progress", board: board1._id, project: project1._id, organization: org._id, position: 1 },
    { name: "Review & QA", board: board1._id, project: project1._id, organization: org._id, position: 2 },
    { name: "Done", board: board1._id, project: project1._id, organization: org._id, position: 3 },
  ]);

  const [p1Todo, p1InProgress, p1Review, p1Done] = p1Lists;

  // Cards for Board 1
  // Card 1: Real-time Socket.io Sync
  const card1 = await Card.create({
    title: "Implement real-time sync with Socket.io",
    description: "Synchronize Kanban cards, list movements, checklists, and discussions live across multiple user sessions.",
    list: p1InProgress._id,
    board: board1._id,
    project: project1._id,
    organization: org._id,
    position: 0,
    priority: "urgent",
    dueDate: new Date(Date.now() + 2 * 24 * 60 * 60 * 1000), // 2 days from now
    labels: [
      { text: "Realtime", color: "#ef4444" },
      { text: "Frontend", color: "#3b82f6" },
      { text: "Socket.IO", color: "#a855f7" },
    ],
    assignees: [user._id],
    checklist: [
      { text: "Initialize socket.io client singleton", isCompleted: true },
      { text: "Re-join rooms automatically on network reconnect", isCompleted: true },
      { text: "Broadcast position shifts and update TanStack Query cache", isCompleted: true },
      { text: "Verify real-time badge count updates", isCompleted: false },
    ],
    attachments: [
      {
        name: "architecture_flow.png",
        url: "https://images.unsplash.com/photo-1557804506-669a67965ba0?w=1200",
        fileType: "image/png",
        size: 342150,
      },
    ],
    createdBy: user._id,
  });

  // Comments for Card 1
  await Comment.create({
    card: card1._id,
    user: user._id,
    text: "Socket room subscriptions now maintain active rooms automatically on reconnects! Tested across multiple browser tabs.",
  });

  // Activity for Card 1
  await Activity.create({
    user: user._id,
    action: "updated_card",
    details: `Added attachment "architecture_flow.png" to "${card1.title}"`,
    organization: org._id,
    project: project1._id,
    card: card1._id,
  });

  // Card 2: Deep-linked Notification Center
  await Card.create({
    title: "Deep-linked notification drawer & badge counter",
    description: "Clicking in-app notifications automatically routes users to the project and opens the target card modal.",
    list: p1Review._id,
    board: board1._id,
    project: project1._id,
    organization: org._id,
    position: 0,
    priority: "high",
    dueDate: new Date(Date.now() + 1 * 24 * 60 * 60 * 1000), // tomorrow
    labels: [
      { text: "Notifications", color: "#06b6d4" },
      { text: "UX", color: "#22c55e" },
    ],
    assignees: [user._id],
    checklist: [
      { text: "Create NotificationBell dropdown with unread badge", isCompleted: true },
      { text: "Support ?cardId= query parameters in ProjectBoardPage", isCompleted: true },
      { text: "Add optimistic mark-as-read mutations", isCompleted: true },
    ],
    attachments: [],
    createdBy: user._id,
  });

  // Card 3: Design Dark Mode & Theme Tokens
  await Card.create({
    title: "Design dark mode theme tokens & palette",
    description: "Define CSS custom properties for dark surfaces, high-contrast borders, and accessible badge colors.",
    list: p1Todo._id,
    board: board1._id,
    project: project1._id,
    organization: org._id,
    position: 0,
    priority: "medium",
    dueDate: new Date(Date.now() + 5 * 24 * 60 * 60 * 1000),
    labels: [
      { text: "Design", color: "#ec4899" },
      { text: "UI/UX", color: "#8b5cf6" },
    ],
    assignees: [],
    checklist: [
      { text: "Audit existing hex colors in layout.css and kanban.css", isCompleted: true },
      { text: "Create dark mode color variables in index.css", isCompleted: false },
      { text: "Add theme toggle control in User Profile", isCompleted: false },
    ],
    attachments: [],
    createdBy: user._id,
  });

  // Card 4: Keyboard Shortcuts & Omni Search
  await Card.create({
    title: "Omni search (Ctrl+K) command palette",
    description: "Global modal to quickly search across projects, cards, and team members with regex-safe filtering.",
    list: p1Done._id,
    board: board1._id,
    project: project1._id,
    organization: org._id,
    position: 0,
    priority: "medium",
    dueDate: new Date(Date.now() - 1 * 24 * 60 * 60 * 1000), // yesterday
    labels: [
      { text: "Search", color: "#3b82f6" },
      { text: "Completed", color: "#16a34a" },
    ],
    assignees: [user._id],
    checklist: [
      { text: "Register global keydown listener for Ctrl+K / Cmd+K", isCompleted: true },
      { text: "Connect search API endpoint with safe regex escape", isCompleted: true },
      { text: "Allow direct click navigation to target cards", isCompleted: true },
    ],
    attachments: [
      {
        name: "omni_search_specs.pdf",
        url: "https://www.w3.org/WAI/ER/tests/xhtml/testfiles/resources/pdf/dummy.pdf",
        fileType: "application/pdf",
        size: 18450,
      },
    ],
    createdBy: user._id,
  });

  // 5. Create Project 2: Backend Engine
  console.log("Creating Project 2: OrbitPM Backend Engine...");
  const project2 = await Project.create({
    name: "OrbitPM Backend Engine",
    slug: "orbitpm-backend-engine",
    description: "Express 5 REST API, Supabase file storage, Redis caching, and role-based permissions.",
    organization: org._id,
    owner: user._id,
    status: "active",
  });

  await Activity.create({
    user: user._id,
    action: "created_project",
    details: `Created project "${project2.name}"`,
    organization: org._id,
    project: project2._id,
    card: null,
  });

  // Board for Project 2
  const board2 = await Board.create({
    name: "API & Infrastructure Roadmap",
    description: "Database models, storage pipelines, and background processing tasks.",
    project: project2._id,
    organization: org._id,
    createdBy: user._id,
  });

  // Lists for Board 2
  const p2Lists = await List.insertMany([
    { name: "Backlog", board: board2._id, project: project2._id, organization: org._id, position: 0 },
    { name: "In Progress", board: board2._id, project: project2._id, organization: org._id, position: 1 },
    { name: "Completed", board: board2._id, project: project2._id, organization: org._id, position: 2 },
  ]);

  const [p2Backlog, p2InProgress, p2Completed] = p2Lists;

  // Cards for Board 2
  // Card B1: Supabase Attachments Pipeline
  await Card.create({
    title: "Supabase file attachments pipeline",
    description: "Signed storage upload paths, bucket security policies, and client direct upload with token authorization.",
    list: p2Completed._id,
    board: board2._id,
    project: project2._id,
    organization: org._id,
    position: 0,
    priority: "urgent",
    dueDate: new Date(Date.now() + 1 * 24 * 60 * 60 * 1000),
    labels: [
      { text: "Storage", color: "#f97316" },
      { text: "Supabase", color: "#22c55e" },
    ],
    assignees: [user._id],
    checklist: [
      { text: "Register 'attachments' in storageRegistry", isCompleted: true },
      { text: "Sanitize filenames and generate timestamped unique IDs", isCompleted: true },
      { text: "Support PDF, images, docs, and zip file types", isCompleted: true },
    ],
    attachments: [
      {
        name: "storage_security_policy.pdf",
        url: "https://www.w3.org/WAI/ER/tests/xhtml/testfiles/resources/pdf/dummy.pdf",
        fileType: "application/pdf",
        size: 24800,
      },
    ],
    createdBy: user._id,
  });

  // Card B2: Redis Session Store & Token Rotation
  await Card.create({
    title: "Redis session store & token rotation",
    description: "Cache authenticated user payloads in Redis with 2-hour TTL to reduce MongoDB load on high concurrency.",
    list: p2Completed._id,
    board: board2._id,
    project: project2._id,
    organization: org._id,
    position: 1,
    priority: "high",
    labels: [
      { text: "Redis", color: "#ef4444" },
      { text: "Auth", color: "#16a34a" },
    ],
    assignees: [user._id],
    checklist: [
      { text: "Setup Redis client connection and error handlers", isCompleted: true },
      { text: "Store user JSON in cache on first auth check", isCompleted: true },
      { text: "Invalidate Redis cache on logout or profile update", isCompleted: true },
    ],
    attachments: [],
    createdBy: user._id,
  });

  // Card B3: API Rate Limiting & Helmet Guard
  await Card.create({
    title: "Security hardening: Rate limiting & Helmet headers",
    description: "Protect sensitive endpoints (login, forgot-password, invitations) against brute-force attacks.",
    list: p2InProgress._id,
    board: board2._id,
    project: project2._id,
    organization: org._id,
    position: 0,
    priority: "high",
    dueDate: new Date(Date.now() + 4 * 24 * 60 * 60 * 1000),
    labels: [
      { text: "Security", color: "#ef4444" },
      { text: "Backend", color: "#3b82f6" },
    ],
    assignees: [user._id],
    checklist: [
      { text: "Configure Helmet HTTP security headers", isCompleted: true },
      { text: "Setup protector-shield request sanitization", isCompleted: true },
      { text: "Add rate limiting on authentication routes", isCompleted: false },
    ],
    attachments: [],
    createdBy: user._id,
  });

  // Card B4: Webhook & Email Delivery
  await Card.create({
    title: "Brevo transactional email integration",
    description: "Deliver account verification links, password reset tokens, and organization invitations via SMTP / Brevo API.",
    list: p2Backlog._id,
    board: board2._id,
    project: project2._id,
    organization: org._id,
    position: 0,
    priority: "medium",
    dueDate: new Date(Date.now() + 8 * 24 * 60 * 60 * 1000),
    labels: [
      { text: "Email", color: "#f97316" },
      { text: "Backend", color: "#3b82f6" },
    ],
    assignees: [],
    checklist: [
      { text: "Email service provider setup", isCompleted: true },
      { text: "Create HTML invitation and reset templates", isCompleted: true },
      { text: "Verify deliverability and bounce handling", isCompleted: false },
    ],
    attachments: [],
    createdBy: user._id,
  });

  // 6. Seed Product Management Modules (PRD, FRD, Wireframes, Milestones)
  console.log("Seeding PRD (Product Requirements Documents)...");
  await Document.create({
    title: "OrbitPM Platform Overview & Scope PRD",
    type: "prd",
    status: "approved",
    content: `# OrbitPM Platform Overview & Scope PRD

## 1. Problem Statement
Modern high-growth software teams suffer from tool fragmentation. Product managers draft requirements in Notion or Google Docs, designers iterate mockups in Figma, and engineering teams execute tasks in Jira or Linear. This creates disconnects between product intent and technical execution.

## 2. Product Vision
OrbitPM bridges the gap by unifying **Product Definition (PRDs, FRDs, Wireframes, Roadmaps)** and **Task Execution (Kanban, Sprints, Checklists, Real-time Sockets)** in a single fast, modern workspace.

## 3. Target Audience & Personas
- **Product Managers**: Fast specification drafting, roadmap tracking, acceptance criteria alignment.
- **Engineers**: Live Kanban boards, instant attachments, deep-linked notifications, technical specs.
- **Designers**: Multi-device mockup frames, interactive Figma embeds, visual version hand-offs.

## 4. Key Functional Requirements
- **Freeform Document Workspace**: Streamlined Notion-style drafting for PRD and FRD specs with live preview and one-click templates.
- **Device Frame Wireframes**: Visual device previews for Desktop, Mobile, and Tablet with direct Figma embed support.
- **Real-Time Kanban Board**: Drag-and-drop task movement, multi-column sprint workflows, file attachments, and activity history.
- **Quarterly Roadmap Timeline**: Milestones tracking quarterly deliverables, completion percentages, and acceptance criteria.

## 5. Success Metrics
- 50% faster onboarding for cross-functional contributors.
- 0% loss of context between specification handoff and ticket creation.
- Sub-100ms real-time update propagation across all team members.`,
    project: project1._id,
    organization: org._id,
    author: user._id,
  });

  await Document.create({
    title: "Real-Time Collaboration & Sockets PRD",
    type: "prd",
    status: "in-review",
    content: `# Real-Time Collaboration & Sockets PRD

## Overview
Enable real-time synchronization so that when a team member moves a card, adds a comment, or updates a milestone, all other collaborators view the update instantaneously without refreshing the browser.

## Core Requirements
- **WebSocket Rooms**: Board-level rooms (\`joinBoard\`, \`leaveBoard\`) and Card-level rooms.
- **Optimistic UI**: Immediate local cache updates via TanStack Query with server rollback on failure.
- **Reconnection Handling**: Automatic room re-subscription when network disconnects and reconnects.
- **Presence Indicators**: Visual indicators showing active editors on the current board.`,
    project: project1._id,
    organization: org._id,
    author: user._id,
  });

  console.log("Seeding FRD (Technical & Functional Specs)...");
  await Document.create({
    title: "Supabase Storage Architecture & Asset Pipeline FRD",
    type: "frd",
    status: "approved",
    content: `# Supabase Storage Architecture & Asset Pipeline FRD

## 1. System Overview
OrbitPM utilizes a secure signed-URL upload pipeline to transfer user attachments directly to Supabase S3 storage without routing large file binaries through Node.js memory.

## 2. API Endpoints
- **POST \`/api/storage/create-path\`**
  - Input: \`{ toStore: "attachments" | "wireframes", fileName: string, extension: string }\`
  - Output: \`{ signedUrl: string, publicUrl: string, path: string, token: string }\`
- **PUT \`<signedUrl>\`**
  - Binary direct upload with \`Content-Type\` header and authorization token.

## 3. Data Flow
1. Client requests a cryptographic signed path via authenticated session.
2. Backend validates member permissions and storage registry quotas.
3. Client issues direct \`PUT\` binary upload to Supabase storage.
4. Client stores returned \`publicUrl\` and metadata into MongoDB collection.`,
    project: project1._id,
    organization: org._id,
    author: user._id,
  });

  await Document.create({
    title: "JWT Authentication & Multi-Tenant Authorization FRD",
    type: "frd",
    status: "draft",
    content: `# JWT Authentication & Multi-Tenant Authorization FRD

## 1. Authentication Scheme
- **Access Tokens**: Short-lived JWTs (15m expiry) containing \`userId\` and base claims.
- **Refresh Tokens**: Long-lived secure tokens stored in DB with automatic rotation upon reuse.

## 2. Organization Boundary Security
All project and card operations must verify active membership in the parent organization:
- Role privileges: \`owner > admin > editor > viewer\`
- Suspended members are blocked from all read/write mutations.
- Soft-deleted items (\`isDeleted: true\`) are excluded from all query pipelines.`,
    project: project1._id,
    organization: org._id,
    author: user._id,
  });

  console.log("Seeding Wireframes & Prototypes...");
  await Wireframe.create({
    title: "Desktop Sprint Board & Task Drawer",
    description: "Sleek high-density desktop board layout with collapsible lists, activity drawer, and quick filters.",
    deviceType: "desktop",
    type: "upload",
    imageUrl: "https://images.unsplash.com/photo-1618005182384-a83a8bd57fbe?w=1200&fit=crop",
    version: "v1.2",
    status: "approved",
    tags: ["kanban", "desktop", "core"],
    project: project1._id,
    organization: org._id,
    createdBy: user._id,
  });

  await Wireframe.create({
    title: "Mobile Responsive Task Details Modal",
    description: "Touch-friendly bottom sheet and full-screen card modal with interactive checklist and attachment previews.",
    deviceType: "mobile",
    type: "upload",
    imageUrl: "https://images.unsplash.com/photo-1551650975-87deedd944c3?w=600&fit=crop",
    version: "v1.0",
    status: "in-review",
    tags: ["mobile", "modal", "responsive"],
    project: project1._id,
    organization: org._id,
    createdBy: user._id,
  });

  await Wireframe.create({
    title: "Interactive Design System & Component Library",
    description: "Figma design tokens, typography scale, responsive button matrix, and input states.",
    deviceType: "desktop",
    type: "figma",
    embedUrl: "https://www.figma.com/file/LKQ4FJ4bTnCSjedbRpk931/Sample-Mobile-UI-Kit",
    version: "v2.0",
    status: "hand-off",
    tags: ["figma", "design-system", "tokens"],
    project: project1._id,
    organization: org._id,
    createdBy: user._id,
  });

  await Wireframe.create({
    title: "Tablet Device Dashboard & Analytics View",
    description: "Dual-column tablet layout for sprint burndown, cycle time, and milestone delivery status.",
    deviceType: "tablet",
    type: "upload",
    imageUrl: "https://images.unsplash.com/photo-1507238691740-187a5b1d37b8?w=900&fit=crop",
    version: "v0.9",
    status: "concept",
    tags: ["tablet", "analytics"],
    project: project1._id,
    organization: org._id,
    createdBy: user._id,
  });

  console.log("Seeding Roadmap Milestones & Deliverables...");
  await Milestone.create({
    title: "Q1 2026: Foundation & Real-Time Kanban",
    description: "Establish core multi-tenant data layer, interactive sprint board, drag-and-drop, and WebSocket synchronization.",
    status: "completed",
    quarter: "Q1 2026",
    progress: 100,
    startDate: new Date("2026-01-01"),
    targetDate: new Date("2026-03-31"),
    deliverables: [
      { title: "Multi-tenant Organization & Project data hierarchy", isCompleted: true },
      { title: "Interactive Drag-and-Drop Sprint Board", isCompleted: true },
      { title: "WebSocket live event sync across active users", isCompleted: true },
      { title: "Supabase storage engine for card attachments & media", isCompleted: true },
    ],
    project: project1._id,
    organization: org._id,
    owner: user._id,
  });

  await Milestone.create({
    title: "Q2 2026: Product Management Suite (PRD/FRD & Wireframes)",
    description: "Expand OrbitPM from task execution to full product management: document drafting workspace, device wireframes, and roadmap matrices.",
    status: "in-progress",
    quarter: "Q2 2026",
    progress: 75,
    startDate: new Date("2026-04-01"),
    targetDate: new Date("2026-06-30"),
    deliverables: [
      { title: "Streamlined PRD/FRD document drafting editor with templates", isCompleted: true },
      { title: "Device frames (Desktop, Mobile, Tablet) wireframe gallery", isCompleted: true },
      { title: "Interactive Figma prototype embedding and lightbox view", isCompleted: true },
      { title: "Quarterly Roadmap timeline & deliverable checklist", isCompleted: false },
    ],
    project: project1._id,
    organization: org._id,
    owner: user._id,
  });

  await Milestone.create({
    title: "Q3 2026: Automations & Developer Integrations",
    description: "Connect code repositories, PR webhooks, Slack alerts, and automated task workflow rules.",
    status: "planned",
    quarter: "Q3 2026",
    progress: 20,
    startDate: new Date("2026-07-01"),
    targetDate: new Date("2026-09-30"),
    deliverables: [
      { title: "GitHub PR & Commit auto-linking to cards", isCompleted: true },
      { title: "Slack & Microsoft Teams notification webhooks", isCompleted: false },
      { title: "Automated card movement rules engine", isCompleted: false },
    ],
    project: project1._id,
    organization: org._id,
    owner: user._id,
  });

  await Milestone.create({
    title: "Q4 2026: AI Copilot & Sprint Velocity Analytics",
    description: "AI-assisted PRD drafting, automated ticket breakdown, sprint burndown reports, and cycle time analytics.",
    status: "planned",
    quarter: "Q4 2026",
    progress: 0,
    startDate: new Date("2026-10-01"),
    targetDate: new Date("2026-12-31"),
    deliverables: [
      { title: "AI PRD generation from brief product prompts", isCompleted: false },
      { title: "Automated ticket breakdown & estimation suggestions", isCompleted: false },
      { title: "Sprint burndown and cycle time velocity dashboard", isCompleted: false },
    ],
    project: project1._id,
    organization: org._id,
    owner: user._id,
  });

  // 7. Create Seed Notifications for User
  console.log("Generating initial in-app notifications...");
  await Notification.create({
    recipient: user._id,
    sender: user._id,
    type: "assignment",
    title: "Task Assigned",
    message: `You were assigned to "${card1.title}"`,
    link: `/project/${project1._id}?cardId=${card1._id}`,
    organization: org._id,
    project: project1._id,
    card: card1._id,
    isRead: false,
  });

  await Notification.create({
    recipient: user._id,
    sender: user._id,
    type: "comment",
    title: "New Comment",
    message: `${user.name} commented on "${card1.title}"`,
    link: `/project/${project1._id}?cardId=${card1._id}`,
    organization: org._id,
    project: project1._id,
    card: card1._id,
    isRead: false,
  });

  await Notification.create({
    recipient: user._id,
    sender: user._id,
    type: "system",
    title: "Welcome to OrbitPM",
    message: `Welcome! Your organization "${org.name}" has been initialized with starter projects and Kanban boards.`,
    link: `/project/${project1._id}`,
    organization: org._id,
    project: project1._id,
    isRead: false,
  });

  console.log("====================================================");
  console.log("SEEDING COMPLETE SUCCESSFUL!");
  console.log(`Organization:  ${org.name} (/organization/${org.slug})`);
  console.log(`Projects:      1. ${project1.name} (/project/${project1._id})`);
  console.log(`               2. ${project2.name} (/project/${project2._id})`);
  console.log(`Total Cards:   8 rich cards across 7 Kanban lists`);
  console.log(`PRDs / FRDs:   4 product & functional requirement documents`);
  console.log(`Wireframes:    4 mockups across Desktop, Mobile, and Figma`);
  console.log(`Milestones:    4 quarterly roadmap milestones with checklists`);
  console.log(`Attachments:   Images & PDFs attached`);
  console.log(`Notifications: 3 test notifications linked to tasks`);
  console.log("====================================================");

  await mongoose.disconnect();
}

seed().catch((err) => {
  console.error("Seeding failed with error:", err);
  process.exit(1);
});
