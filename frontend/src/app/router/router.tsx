import { Navigate, createBrowserRouter } from 'react-router-dom'
import { AppShell } from '../../shared/layout/AppShell'
import { AttendancePage } from '../../features/attendance/AttendancePage'
import { AuditPage } from '../../features/audit/AuditPage'
import { DashboardPage } from '../../features/dashboard/DashboardPage'
import { EventsPage } from '../../features/events/EventsPage'
import { FeedbackPage } from '../../features/feedback/FeedbackPage'
import { LoginPage } from '../../features/auth/LoginPage'
import { OrganizationDetailsPage } from '../../features/organizations/OrganizationDetailsPage'
import { OrganizationsPage } from '../../features/organizations/OrganizationsPage'
import { ReportsPage } from '../../features/reports/ReportsPage'
import { StudentPortalPage } from '../../features/student-portal/StudentPortalPage'
import { ProtectedRoute } from './ProtectedRoute'

export const router = createBrowserRouter([
  { path: '/login', element: <LoginPage /> },
  {
    element: <ProtectedRoute roles={['ADMIN']} />,
    children: [
      {
        path: '/admin',
        element: <AppShell />,
        children: [
          { index: true, element: <Navigate replace to="/admin/dashboard" /> },
          { path: 'dashboard', element: <DashboardPage /> },
          { path: 'organizations', element: <OrganizationsPage /> },
          { path: 'organizations/:id', element: <OrganizationDetailsPage /> },
          { path: 'events', element: <EventsPage /> },
          { path: 'attendance', element: <AttendancePage /> },
          { path: 'feedback', element: <FeedbackPage /> },
          { path: 'reports', element: <ReportsPage /> },
          { path: 'audit', element: <AuditPage /> },
        ],
      },
    ],
  },
  {
    element: <ProtectedRoute roles={['MEMBER']} />,
    children: [
      {
        path: '/member',
        element: <AppShell />,
        children: [
          { index: true, element: <Navigate replace to="/member/dashboard" /> },
          { path: 'dashboard', element: <DashboardPage /> },
          { path: 'organizations', element: <OrganizationsPage /> },
          { path: 'events', element: <EventsPage /> },
          { path: 'attendance', element: <AttendancePage /> },
          { path: 'portal', element: <StudentPortalPage /> },
          { path: 'audit', element: <AuditPage /> },
        ],
      },
    ],
  },
  { path: '*', element: <Navigate replace to="/login" /> },
])
