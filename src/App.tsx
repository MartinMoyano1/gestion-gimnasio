import { BrowserRouter, Navigate, Route, Routes } from 'react-router-dom'
import { AuthProvider } from '@/features/auth/auth-context'
import { LoginPage } from '@/features/auth/LoginPage'
import { CreateGymPage } from '@/features/gyms/CreateGymPage'
import { JoinGymPage } from '@/features/gyms/JoinGymPage'
import { OnboardingPage } from '@/features/gyms/OnboardingPage'
import { StatusPage } from '@/features/members/StatusPage'
import { HomeRedirect, RequireAuth } from '@/features/session/routing'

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
          </Route>
          <Route path="*" element={<Navigate to="/" replace />} />
        </Routes>
      </AuthProvider>
    </BrowserRouter>
  )
}
