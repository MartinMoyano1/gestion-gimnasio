import { NavLink } from 'react-router-dom'
import type { NavItem } from '@/features/session/navigation'
import { cn } from '@/lib/utils'

interface NavListProps {
  items: NavItem[]
  orientation: 'horizontal' | 'vertical'
}

export function NavList({ items, orientation }: NavListProps) {
  return (
    <>
      {items.map((item) => (
        <NavLink
          key={item.to}
          to={item.to}
          end={item.end}
          className={({ isActive }) =>
            cn(
              'relative flex items-center font-semibold transition-colors duration-150',
              orientation === 'horizontal'
                ? 'h-16 flex-1 flex-col justify-center gap-1 text-[11px]'
                : 'h-11 gap-3 rounded-xl px-3 text-sm',
              isActive ? 'text-primary' : 'text-muted-foreground hover:text-foreground',
              orientation === 'vertical' && isActive && 'bg-primary/10',
            )
          }
        >
          <span className="relative">
            <item.icon className="size-5" aria-hidden="true" />
            {item.badge ? (
              <span className="absolute -top-2 -right-3 flex h-4 min-w-4 items-center justify-center rounded-full bg-primary px-1 text-[10px] font-bold text-primary-foreground">
                {item.badge}
              </span>
            ) : null}
          </span>
          <span>
            {item.label}
            {item.badge ? <span className="sr-only"> pendientes</span> : null}
          </span>
        </NavLink>
      ))}
    </>
  )
}
