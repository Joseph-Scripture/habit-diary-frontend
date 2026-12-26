import { Navigate, Route, Routes } from 'react-router-dom'
import AppShell from './components/AppShell.jsx'
import { GuestRoute, ProtectedRoute } from './components/RouteGuards.jsx'
import LoginPage from './pages/LoginPage.jsx'
import RegisterPage from './pages/RegisterPage.jsx'
import ForgotPasswordPage from './pages/ForgotPasswordPage.jsx'
import ResetPasswordPage from './pages/ResetPasswordPage.jsx'
import TodayPage from './pages/TodayPage.jsx'
import ComingSoonPage from './pages/ComingSoonPage.jsx'

export default function App() {
  return (
    <Routes>
      <Route
        element={
          <ProtectedRoute>
            <AppShell />
          </ProtectedRoute>
        }
      >
        <Route path="/" element={<TodayPage />} />
        <Route
          path="/goals"
          element={<ComingSoonPage titleKey="navGoals" icon="fa-bullseye" />}
        />
        <Route
          path="/habits"
          element={<ComingSoonPage titleKey="navHabits" icon="fa-list-check" />}
        />
        <Route
          path="/journal"
          element={<ComingSoonPage titleKey="navJournal" icon="fa-book-open" />}
        />
        <Route
          path="/ai"
          element={<ComingSoonPage titleKey="navAi" icon="fa-wand-magic-sparkles" />}
        />
        <Route
          path="/settings"
          element={<ComingSoonPage titleKey="navSettings" icon="fa-gear" />}
        />
      </Route>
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
      <Route path="*" element={<Navigate to="/" replace />} />
    </Routes>
  )
}
