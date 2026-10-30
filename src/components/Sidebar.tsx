import { LogOut } from 'lucide-react'
import { logOut } from '@/features/auth/authApi'
import { useRequiredUser } from '@/features/auth/auth-context'
import { profileFromUser } from '@/features/members/membersApi'
import type { NavConfig } from '@/features/session/navigation'
import { GymSwitcher } from '@/features/session/GymSwitcher'
import { Avatar } from './Avatar'
import { Logo } from './Logo'
import { NavList } from './NavList'
import { Button } from './ui/button'

export function Sidebar({ nav }: { nav: NavConfig }) {
  const profile = profileFromUser(useRequiredUser())

  return (
    <aside className="fixed inset-y-0 left-0 z-20 hidden w-60 flex-col gap-6 border-r border-border bg-sidebar p-4 md:flex">
      <Logo />
      <GymSwitcher className="w-full" />
      <nav aria-label={nav.label} className="flex flex-col gap-1">
        <NavList items={nav.items} orientation="vertical" />
      </nav>
      <div className="mt-auto flex items-center gap-3 border-t border-border pt-4">
        <Avatar name={profile.displayName} size="md" />
        <div className="min-w-0 flex-1">
          <p className="truncate text-sm font-semibold">{profile.displayName}</p>
          <p className="truncate text-xs text-muted-foreground">{profile.email}</p>
        </div>
        <Button variant="ghost" size="icon" aria-label="Salir" onClick={() => void logOut()}>
          <LogOut aria-hidden="true" />
        </Button>
      </div>
    </aside>
  )
}
