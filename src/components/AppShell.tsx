import { Outlet } from 'react-router-dom'
import { Button } from '@/components/ui/button'
import { logOut } from '@/features/auth/authApi'
import { OwnerNav } from '@/features/members/OwnerNav'
import { GymSwitcher } from '@/features/session/GymSwitcher'
import { OfflineBanner } from './OfflineBanner'

export function AppShell() {
  return (
    <div className="mx-auto flex min-h-dvh max-w-3xl flex-col">
      <OfflineBanner />
      <header className="flex items-center justify-between gap-2 border-b p-3">
        <GymSwitcher />
        <Button variant="ghost" onClick={() => void logOut()}>
          Salir
        </Button>
      </header>
      <main className="flex-1 p-4">
        <Outlet />
      </main>
      <OwnerNav />
    </div>
  )
}
