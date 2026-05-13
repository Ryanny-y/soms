# SOMS Feature-Based Implementation Plan

This file is the resumable implementation guide for rebuilding SOMS with React, Spring Boot, PostgreSQL-ready schema, JWT-style authentication, local uploads, admin dashboards, and member dashboards.

## Feature 0: Project Foundation

Status: Implemented as an MVP scaffold.

Frontend:
- Replaced the Vite starter with a SOMS app shell.
- Added shared layout patterns for sidebar, topbar, cards, modals, empty states, filters, and dashboard sections.
- Added feature-oriented demo data and shared formatting utilities.

Backend:
- Keep Spring Boot as the API service.
- Configure CORS, exception handling, and structured API responses.
- Keep Flyway migration files aligned to the SQL dump shape.

Verification:
- Run `npm run build` in `frontend`.
- Run `mvn test` in `backend`.

## Feature 1: Authentication And Role Routing

Status: Implemented in frontend as demo login; backend API scaffold planned/implemented separately.

Frontend:
- Demo login supports `ADMIN` and `MEMBER`.
- Admin routes land on `/admin/dashboard`.
- Member routes land on `/member/dashboard`.
- Sidebar navigation changes by role.
- Logout clears the demo token and returns to login.

Backend:
- `POST /api/auth/login`
- `GET /api/auth/me`
- Roles: `ADMIN`, `MEMBER`

Seed users:
- Juan Dela Cruz as admin.
- Charlotte Torres as member.

## Feature 2: Shared Layout And Navigation

Status: Implemented.

Admin sidebar:
- Dashboard
- Organizations
- Events
- Attendance
- Feedback & Evaluation placeholder
- Reports & Insights placeholder
- Audit

Member sidebar:
- Dashboard
- My Organizations
- Events
- Attendance
- Student Portal
- Audit

## Feature 3: Organization Management

Status: Implemented in frontend with demo data.

Frontend:
- Admin organization registry.
- Member My Organizations page.
- Shared organization cards.
- Admin Register Organization modal with required fields.

Backend endpoints:
- `GET /api/admin/organizations`
- `POST /api/admin/organizations`
- `GET /api/admin/organizations/{id}`
- `PUT /api/admin/organizations/{id}`
- `DELETE /api/admin/organizations/{id}`
- `GET /api/member/organizations`

## Feature 4: Local File Uploads

Status: Planned in backend API scaffold.

Backend endpoints:
- `POST /api/uploads`
- `GET /uploads/{fileName}`

Used for:
- Organization logos.
- Event banners.
- Future avatars.

## Feature 5: Event Management And Browsing

Status: Implemented in frontend with demo data and event detail modal.

Frontend:
- Admin/member events page.
- Search and status filters.
- Event cards.
- Event details modal.
- Empty state when no events match.

Backend endpoints:
- `GET /api/admin/events`
- `POST /api/admin/events`
- `GET /api/admin/events/{id}`
- `PUT /api/admin/events/{id}`
- `DELETE /api/admin/events/{id}`
- `GET /api/member/events`
- `GET /api/member/events/{id}`

## Feature 6: Admin Dashboard

Status: Implemented in frontend with demo data.

Dashboard includes:
- Greeting.
- Organization count.
- Total events.
- Active members.
- Ongoing events.
- Top organizations.
- Upcoming events.
- Activity feed.

Backend endpoint:
- `GET /api/admin/dashboard`

## Feature 7: Member Dashboard

Status: Implemented in frontend with demo data.

Dashboard includes:
- Personalized greeting for Charlotte Torres.
- Member topbar and member sidebar.
- Summary cards.
- Top organizations.
- Upcoming events.
- Member activity feed.

Backend endpoint:
- `GET /api/member/dashboard`

## Feature 8: Attendance And Analytics

Status: Implemented in frontend with demo data.

Frontend:
- Organization activity ranking cards.
- Admin event attendance detail table.
- Safe zero-rate handling.

Backend endpoints:
- `GET /api/admin/attendance/organizations`
- `GET /api/admin/attendance/organizations/{organizationId}/events`
- `GET /api/member/attendance`

## Feature 9: Student Portal

Status: Implemented in frontend with demo data.

Frontend:
- Member profile hero.
- My Organizations list.
- Upcoming events empty state.
- Recent activity empty state.
- Quick links.

Backend endpoint:
- `GET /api/member/portal`

## Feature 10: Audit And Activity Logs

Status: Implemented in frontend with demo data.

Backend endpoints:
- `GET /api/admin/audit-logs`
- `GET /api/member/activity`

Activity sources:
- Login.
- Organization changes.
- Event changes.
- Membership changes.
- Attendance changes.

## Feature 11: Database Import And Seed Cleanup

Status: Migration files should be generated from `D:\Downloads\soms.sql`.

Required schema cleanup:
- Add `phone` and `college` to users.
- Add organization totals, attendance rate, budget fields, academic program, adviser/contact, mission, vision, positions, and permissions.
- Add event location, capacity, RSVP, banner, online, end-time, and members-only fields.
- Preserve demo users and organizations.

## Feature 12: Final Polish And Acceptance

Frontend acceptance:
- Admin login.
- Admin dashboard.
- Organization registry.
- Register organization modal.
- Events page.
- Event detail modal.
- Attendance page.
- Member login.
- Member dashboard.
- My Organizations.
- Member Events empty state.
- Member Attendance.
- Student Portal.
- Logout.

Commands:
- `npm run lint`
- `npm run build`
- `mvn test`

