import type { NavConfig } from '@/features/session/navigation'
import { NavList } from './NavList'

export function BottomNav({ nav }: { nav: NavConfig }) {
  return (
    <nav
      aria-label={nav.label}
      className="fixed inset-x-0 bottom-0 z-30 flex border-t border-border bg-background/95 pb-[env(safe-area-inset-bottom)] backdrop-blur md:hidden"
    >
      <NavList items={nav.items} orientation="horizontal" />
    </nav>
  )
}
