import { Outlet, useLocation } from 'react-router-dom'
import { useGymMembers } from '@/features/members/useGymMembers'
import { GymSwitcher } from '@/features/session/GymSwitcher'
import { navFor } from '@/features/session/navigation'
import { useSession } from '@/features/session/SessionProvider'
import { cn } from '@/lib/utils'
import { BottomNav } from './BottomNav'
import { OfflineBanner } from './OfflineBanner'
import { Sidebar } from './Sidebar'
import { UserMenu } from './UserMenu'

export function AppShell() {
  const { home, activeGymId } = useSession()
  const location = useLocation()
  const { members } = useGymMembers(home.kind === 'owner' ? activeGymId : null)
  const pending = members.filter((m) => m.status === 'pending').length
  const nav = navFor(home.kind, { pending })

  return (
    <div className="min-h-dvh">
      <OfflineBanner />
      {nav && <Sidebar nav={nav} />}
      <div className={cn(nav && 'md:pl-60')}>
        <header
          className={cn(
            'sticky top-0 z-20 flex items-center justify-between gap-3 border-b border-border bg-background/85 px-4 py-3 backdrop-blur',
            nav && 'md:hidden',
          )}
        >
          <GymSwitcher className="flex-1" />
          <UserMenu />
        </header>
        <main className={cn('mx-auto w-full px-4 pt-6 pb-28 md:px-8 md:pb-10', nav ? 'max-w-[960px]' : 'max-w-xl')}>
          <div key={location.pathname} className="animate-page-enter">
            <Outlet />
          </div>
        </main>
      </div>
      {nav && <BottomNav nav={nav} />}
    </div>
  )
}
