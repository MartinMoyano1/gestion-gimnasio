import type { LucideIcon } from 'lucide-react'
import { Link } from 'react-router-dom'
import { Skeleton } from '@/components/ui/skeleton'
import { cn } from '@/lib/utils'

interface StatTileProps {
  value: number | string | null
  label: string
  icon: LucideIcon
  to?: string
  className?: string
}

export function StatTile({ value, label, icon: Icon, to, className }: StatTileProps) {
  const body = (
    <>
      <div className="flex items-center justify-between gap-2 text-muted-foreground">
        <span className="text-xs font-semibold tracking-wider uppercase">{label}</span>
        <Icon className="size-4 shrink-0" aria-hidden="true" />
      </div>
      <div className="mt-4">
        {value === null ? (
          <Skeleton className="h-10 w-16" />
        ) : (
          <span className="display-number text-5xl text-primary">{value}</span>
        )}
      </div>
    </>
  )
  const classes = cn(
    'block rounded-2xl border border-border bg-card p-5 transition-colors duration-150',
    to && 'hover:border-primary/60 hover:bg-secondary/40',
    className,
  )
  return to ? (
    <Link to={to} className={classes}>
      {body}
    </Link>
  ) : (
    <div className={classes}>{body}</div>
  )
}
