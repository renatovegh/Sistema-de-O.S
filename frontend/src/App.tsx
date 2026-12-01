import { Navigate, Route, Routes, useLocation } from 'react-router-dom'
import type { ReactNode } from 'react'
import { useAuth } from './contexts/AuthContext'
import { AdminDashboardPage } from './pages/AdminDashboardPage'
import { GoogleCallbackPage } from './pages/GoogleCallbackPage'
import { AdminNewOrderPage } from './pages/AdminNewOrderPage'
import { AdminTeamPage } from './pages/AdminTeamPage'
import { LoginPage } from './pages/LoginPage'
import { TechnicianAgendaPage } from './pages/TechnicianAgendaPage'
import { TechnicianOrderPage } from './pages/TechnicianOrderPage'

function ProtectedRoute({ role, children }: { role: 'ADMIN' | 'TECNICO'; children: ReactNode }) {
  const { user } = useAuth()
  const location = useLocation()
  if (!user) return <Navigate to="/login" replace state={{ from: location.pathname }} />
  if (user.perfil !== role) {
    return <Navigate to={user.perfil === 'ADMIN' ? '/admin/dashboard' : '/tecnico/agenda'} replace />
  }
  return children
}

function HomeRedirect() {
  const { user } = useAuth()
  if (!user) return <Navigate to="/login" replace />
  return <Navigate to={user.perfil === 'ADMIN' ? '/admin/dashboard' : '/tecnico/agenda'} replace />
}

export default function App() {
  return (
    <Routes>
      <Route path="/login" element={<LoginPage />} />
      <Route path="/google/callback" element={<GoogleCallbackPage />} />
      <Route
        path="/admin/dashboard"
        element={<ProtectedRoute role="ADMIN"><AdminDashboardPage /></ProtectedRoute>}
      />
      <Route
        path="/admin/nova-os"
        element={<ProtectedRoute role="ADMIN"><AdminNewOrderPage /></ProtectedRoute>}
      />
      <Route
        path="/admin/equipe"
        element={<ProtectedRoute role="ADMIN"><AdminTeamPage /></ProtectedRoute>}
      />
      <Route
        path="/tecnico/agenda"
        element={<ProtectedRoute role="TECNICO"><TechnicianAgendaPage /></ProtectedRoute>}
      />
      <Route
        path="/tecnico/os/:id"
        element={<ProtectedRoute role="TECNICO"><TechnicianOrderPage /></ProtectedRoute>}
      />
      <Route path="/" element={<HomeRedirect />} />
      <Route path="*" element={<HomeRedirect />} />
    </Routes>
  )
}
