import { BrowserRouter, Navigate, Route, Routes } from 'react-router-dom'
import { AuthProvider } from '@/features/auth/auth-context'
import { LoginPage } from '@/features/auth/LoginPage'
import { CreateGymPage } from '@/features/gyms/CreateGymPage'
import { JoinGymPage } from '@/features/gyms/JoinGymPage'
import { OnboardingPage } from '@/features/gyms/OnboardingPage'
import { GymSettingsPage } from '@/features/gyms/GymSettingsPage'
import { AdminHomePage } from '@/features/members/AdminHomePage'
import { MemberHomePage } from '@/features/members/MemberHomePage'
import { MembersPage } from '@/features/members/MembersPage'
import { RequestsPage } from '@/features/members/RequestsPage'
import { StatusPage } from '@/features/members/StatusPage'
import { HomeRedirect, RequireAuth, RequireKind } from '@/features/session/routing'

export function App() {
  return (
    <BrowserRouter>
      <AuthProvider>
        <Routes>
          <Route path="/login" element={<LoginPage />} />
          <Route element={<RequireAuth />}>
            <Route index element={<HomeRedirect />} />
            <Route path="empezar" element={<OnboardingPage />} />
            <Route path="crear-gimnasio" element={<CreateGymPage />} />
            <Route path="unirme" element={<JoinGymPage />} />
            <Route path="estado" element={<StatusPage />} />
            <Route path="admin" element={<RequireKind kind="owner" />}>
              <Route index element={<AdminHomePage />} />
              <Route path="solicitudes" element={<RequestsPage />} />
              <Route path="alumnos" element={<MembersPage />} />
              <Route path="configuracion" element={<GymSettingsPage />} />
            </Route>
            <Route path="alumno" element={<RequireKind kind="member" />}>
              <Route index element={<MemberHomePage />} />
            </Route>
          </Route>
          <Route path="*" element={<Navigate to="/" replace />} />
        </Routes>
      </AuthProvider>
    </BrowserRouter>
  )
}
