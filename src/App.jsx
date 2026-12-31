import { lazy, Suspense } from 'react'
import { Navigate, Route, Routes } from 'react-router-dom'
import AppShell from './components/AppShell.jsx'
import { AdminRoute, GuestRoute, ProtectedRoute } from './components/RouteGuards.jsx'
import { AuthBootSkeleton } from './components/Skeleton.jsx'

const LoginPage = lazy(() => import('./pages/LoginPage.jsx'))
const RegisterPage = lazy(() => import('./pages/RegisterPage.jsx'))
const ForgotPasswordPage = lazy(() => import('./pages/ForgotPasswordPage.jsx'))
const ResetPasswordPage = lazy(() => import('./pages/ResetPasswordPage.jsx'))
const TodayPage = lazy(() => import('./pages/TodayPage.jsx'))
const GoalsPage = lazy(() => import('./pages/GoalsPage.jsx'))
const GoalDetailPage = lazy(() => import('./pages/GoalDetailPage.jsx'))
const HabitsPage = lazy(() => import('./pages/HabitsPage.jsx'))
const HabitDetailPage = lazy(() => import('./pages/HabitDetailPage.jsx'))
const JournalPage = lazy(() => import('./pages/JournalPage.jsx'))
const InsightsPage = lazy(() => import('./pages/InsightsPage.jsx'))
const AiPage = lazy(() => import('./pages/AiPage.jsx'))
const SettingsPage = lazy(() => import('./pages/SettingsPage.jsx'))
const TermsPage = lazy(() => import('./pages/TermsPage.jsx'))
const PrivacyPage = lazy(() => import('./pages/PrivacyPage.jsx'))
const AdminPage = lazy(() => import('./pages/AdminPage.jsx'))

export default function App() {
  return (
    <Suspense fallback={<AuthBootSkeleton />}>
      <Routes>
        <Route
          element={
            <ProtectedRoute>
              <AppShell />
            </ProtectedRoute>
          }
        >
          <Route path="/" element={<TodayPage />} />
          <Route path="/goals" element={<GoalsPage />} />
          <Route path="/goals/:goalId" element={<GoalDetailPage />} />
          <Route path="/habits" element={<HabitsPage />} />
          <Route path="/habits/:habitId" element={<HabitDetailPage />} />
          <Route path="/journal" element={<JournalPage />} />
          <Route path="/insights" element={<InsightsPage />} />
          <Route path="/ai" element={<AiPage />} />
          <Route path="/settings" element={<SettingsPage />} />
        </Route>
        <Route
          path="/admin"
          element={
            <AdminRoute>
              <AdminPage />
            </AdminRoute>
          }
        />
        <Route
          path="/login"
          element={
            <GuestRoute>
              <LoginPage />
            </GuestRoute>
          }
        />
        <Route
          path="/register"
          element={
            <GuestRoute>
              <RegisterPage />
            </GuestRoute>
          }
        />
        <Route
          path="/forgot-password"
          element={
            <GuestRoute>
              <ForgotPasswordPage />
            </GuestRoute>
          }
        />
        <Route
          path="/reset-password"
          element={
            <GuestRoute>
              <ResetPasswordPage />
            </GuestRoute>
          }
        />
        <Route path="/terms" element={<TermsPage />} />
        <Route path="/privacy" element={<PrivacyPage />} />
        <Route path="*" element={<Navigate to="/" replace />} />
      </Routes>
    </Suspense>
  )
}
