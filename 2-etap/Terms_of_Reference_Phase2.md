# Terms of Reference — Phase 2

**Project:** HR Recruitment Bot Platform
**Date:** April 7, 2026
**Source:** Client Telegram chat (March 27, 2026) with 14 design mockup images

---

## 1. Overview

Phase 2 extends the HR Recruitment Bot platform with calendar-based scheduling, enhanced organization management, multi-application detection, unified archive views, bot user management, a mandatory hiring workflow, question categorization, candidate tagging, and public-facing pages (landing, login, registration).

---

## 2. Feature Specifications

### 2.1 Calendar View *(ref: 1.jpg, 2.jpg)*

**Monthly Calendar Dashboard**
- Display a full monthly calendar grid on the dashboard.
- Each day cell shows aggregated counts for:
  - New applications received
  - Scheduled meetings/interviews
  - Candidates who passed (attended)
  - Candidates who did not show up
- Counts should be color-coded for quick scanning.

**Day Detail Modal**
- Clicking a date opens a modal with:
  - Summary stat cards (interviews scheduled, new applications, attendance rate).
  - Two tabs:
    1. **Scheduled Interviews** — list of candidates with scheduled meetings for that day, each showing attendance status (attended / did not attend / pending).
    2. **New Applications** — list of candidates who applied on that day.
  - Each row includes candidate name, position applied for, and relevant status indicator.

### 2.2 Organizations Management *(ref: 3.jpg, 4.jpg)*

**Organizations List Page**
- Redesigned organizations page showing:
  - Summary cards at the top: Total organizations, Active, Expired.
  - Table/list of all organizations with columns:
    - Organization name
    - Subscription type
    - Subscription expiration date
    - Status (Active / Expired)
    - Visual progress bar showing remaining subscription time
  - Action buttons: Extend subscription, Activate/Deactivate, Edit, Delete.

**Create/Edit Organization Modal**
- Fields:
  - Organization name (required)
  - Subscription type (dropdown)
  - Subscription expiration date (date picker, required)
  - Platform usage duration — how long the organization can use the platform
  - Auto-block on expiry toggle — when enabled, the organization is automatically blocked when its subscription expires, preventing further access.

### 2.3 Multi-Application Detection *(ref: 5.jpg)*

- When a single Telegram account submits multiple applications (to different positions or bots), display a **badge/indicator** on the candidate card showing the number of applications.
- The badge should be a small numeric indicator (e.g., "3") on the candidate card.
- Clicking the badge opens a panel/popup listing **all applications from that same account**, displayed within the same view.
- Each application entry should show: position applied for, date, and current status.
- A `MULTI-APPLY` tag should be visually prominent on candidates with multiple applications.

### 2.4 Unified Hired & Archive Page *(ref: 6.jpg, 7.jpg, 8.jpg)*

**Merge "Hired" and "Archive" into a single page** with two tabs:
1. **Hired** — candidates who were officially hired.
2. **Rejected / Archive** — candidates who were rejected or archived.

**List Layout**
- Display candidates in a chronological, date-grouped list (not a Kanban board).
- Each group header shows the date.
- Each candidate row shows:
  - Full name
  - Position / job title
  - Date of action (hired/archived date)
  - Source bot name
  - Status badge (Hired / Rejected / Archived)
- Support search and filtering within the archive.

### 2.5 Bot Users Management *(ref: 9.jpg)*

**Dedicated Bot Users Page**
- A new page listing all users who have interacted with the bot, displayed in a table/list format.
- Columns:
  - User name
  - Telegram username
  - Number of applications submitted
  - First interaction date
  - Last activity date
  - Status (Active / Blocked)
- **Block/Unban functionality:**
  - Admins can block a user directly from this list.
  - When a user is blocked (blacklisted), they **cannot submit new applications** through the bot. The bot should reject their attempts with an appropriate message.
  - Unblocking restores the user's ability to submit applications.
- **Export:** Ability to export the bot users list to `.xlsx` (Excel) format.

### 2.6 Hire/Archive Scope Selection *(ref: 10.jpg)*

- When hiring or archiving a candidate who has **multiple applications**, display a scope selection modal:
  - **Current application only** — action applies only to the selected application.
  - **All applications** — action applies to all applications from this candidate.
- Action buttons in the modal:
  - **Hire** — move to hired status.
  - **Blacklist** — block the user from future applications.
  - **Archive** — move to archive.
- The modal should include a checkbox-based selection mechanism (with a "select all" option) to choose which specific applications to act upon.

### 2.7 Mandatory Hiring Workflow (Sequential Stages) *(ref: 11.jpg)*

**Workflow Configuration (Organization Settings)**
- Add a "Hiring Sequence" configuration page under organization settings.
- Toggle: **Enable mandatory sequence** — when enabled, candidates must pass through all mandatory stages in order before being hired.
- **Workflow Stages List:**
  - Admins can define ordered stages (e.g., 1. Initial Interview, 2. Technical Test, 3. Security Check).
  - Each stage has:
    - Order number (drag-to-reorder or manual numbering)
    - Stage name
    - Description
    - Mandatory checkbox — if checked, the candidate **must** complete this stage before advancing.
  - Button to add new stages.
- These stages serve as the **column names** in the candidates pipeline/Kanban board.
- **Movement restriction:** A candidate can only be moved to the **next** stage in the sequence (no skipping stages). Backward movement should also be restricted or require confirmation.

**Candidate Card — Workflow Progress**
- On the candidate detail view, display a vertical timeline/progress indicator showing:
  - All workflow stages
  - Which stages are completed (with completion date)
  - Current active stage (highlighted)
  - Remaining stages (greyed out, locked)
  - Mandatory stages marked with a lock icon and "MANDATORY" label.

### 2.8 Redesigned Candidate Detail Card *(ref: 12.jpg)*

**Left Sidebar — Hiring Progress**
- Vertical timeline showing all hiring stages with:
  - Stage name
  - Status icon (completed ✓, in-progress, locked)
  - Date of completion (if applicable)
  - Current stage label: "Hozirgi bosqich" (Current stage)
- Action buttons on the current stage:
  - **Schedule Meeting** button
  - **Approve / Reject** buttons (Tasdiqlash / Rad etish)

**Right Panel — Candidate Profile**
- Header area with:
  - Candidate initials / avatar
  - Full name
  - Position / Job title
  - Contact icons (Telegram, Phone)
- Contact details:
  - Phone number
  - Source (e.g., "Telegram Bot")
- **Tabs:**
  1. **Anketa javoblari (Survey Answers)** — candidate's questionnaire responses
  2. **Hujjatlar (Documents)** — uploaded files and documents
  3. **Izohlar (Comments/Notes)** — admin notes and comments

### 2.9 Question Categorization *(ref: 13.jpg, 14.jpg)*

**Category System for Questions**
- Add the ability to assign questions to **categories** (e.g., "Personal Questions", "Experience Questions", "Additional Information").
- Each category has:
  - Name
  - Icon/emoji
  - Display order
- Questions within a category are grouped together.

**Impact on Candidate Answer Display (14.jpg)**
- When viewing a candidate's survey answers, responses are **grouped by category**:
  - Category headers (e.g., "SHAXSIY SAVOLLAR" / Personal Questions, "TAJRIBA BO'YICHA SAVOLLAR" / Experience Questions, "QO'SHIMCHA MA'LUMOTLAR" / Additional Information)
  - Each category section shows its questions and answers in a card-based layout.
  - Answers are displayed in a clean, two-column grid where applicable.
- This provides a structured, organized view of candidate data instead of a flat list.

### 2.10 Candidate Tags / Labels *(ref: 13.jpg — chat text)*

- Add a **tags/labels** system to candidate profiles.
- Admins can assign tags to candidates (e.g., "frontend", "backend", "designer", "senior").
- Tags appear below the candidate's profile information.
- Tags are **searchable** — admins can filter/search candidates by tag across the platform.
- Tags should be reusable (predefined tag library) and support creating new tags inline.

### 2.11 Landing Page, Login & Registration *(chat text, line 41)*

**Landing Page**
- A public-facing marketing/information page for the HR platform.
- Should introduce the platform, its features, and benefits.
- Call-to-action buttons leading to registration.

**Login Page**
- Authentication page for existing users.
- Fields: Email/Username, Password.
- "Forgot password" link.

**Registration Page**
- New user/organization signup page.
- Required fields: Organization name, Admin name, Email, Password.
- Should create both the organization and the first admin account.

---

## 3. Technical Requirements

### 3.1 Backend
- All new entities (categories, tags, workflow stages) require corresponding Prisma schema models and migrations.
- API endpoints for CRUD operations on all new entities.
- Bot user blocking must be enforced at the bot level — blocked users receive an error message and their input is rejected before processing.
- Calendar data endpoints should aggregate from existing meetings and candidate data.
- Multi-application detection should match by `telegramId` across candidates.
- Export functionality (xlsx) requires a server-side Excel generation library.

### 3.2 Frontend
- All new pages and components must support the existing i18n system (EN, RU, UZ).
- Responsive design following existing Tailwind CSS patterns.
- Real-time updates via existing WebSocket infrastructure where applicable (e.g., new applications appearing on calendar).
- All new UI must follow the design mockups provided in the referenced images.

### 3.3 Database
- New tables/models needed:
  - `WorkflowStage` — hiring pipeline stage definitions per organization/bot
  - `QuestionCategory` — question groupings
  - `CandidateTag` / `Tag` — tagging system
  - `BotUserBlock` or a `blocked` field on user records
  - Organization subscription fields (type, expiration date, auto-block flag)

---

## 4. Feature Priority Summary

| # | Feature | Complexity | Priority |
|---|---------|-----------|----------|
| 1 | Landing Page, Login & Registration | Medium | High |
| 2 | Organizations Management (subscription tracking) | Medium | High |
| 3 | Mandatory Hiring Workflow (sequential stages) | High | High |
| 4 | Redesigned Candidate Detail Card | Medium | High |
| 5 | Question Categorization | Medium | Medium |
| 6 | Candidate Tags / Labels | Medium | Medium |
| 7 | Calendar View | High | Medium |
| 8 | Unified Hired & Archive Page | Medium | Medium |
| 9 | Multi-Application Detection | Medium | Medium |
| 10 | Bot Users Management | Medium | Medium |
| 11 | Hire/Archive Scope Selection | Low | Low |

---

## 5. Acceptance Criteria

1. All features match the provided design mockups (1.jpg–14.jpg).
2. Mandatory hiring workflow enforces stage ordering — candidates cannot skip stages.
3. Blocked bot users are prevented from submitting new applications at the bot level.
4. Multi-application badge correctly identifies and links all applications from the same Telegram account.
5. Calendar accurately reflects meetings, applications, and attendance data.
6. Question categories properly group answers in the candidate detail view.
7. Tags are searchable across the platform.
8. Organization subscription expiry auto-blocks access when configured.
9. All UI text is translated in all three languages (EN, RU, UZ).
10. Landing, login, and registration pages are functional and publicly accessible.
