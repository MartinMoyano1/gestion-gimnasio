import { cn } from '@/lib/utils'

export function LogoMark({ className }: { className?: string }) {
  return (
    <svg viewBox="96 176 320 160" aria-hidden="true" fill="currentColor" className={className}>
      <rect x="96" y="216" width="40" height="80" rx="8" />
      <rect x="144" y="176" width="40" height="160" rx="8" />
      <rect x="184" y="240" width="144" height="32" />
      <rect x="328" y="176" width="40" height="160" rx="8" />
      <rect x="376" y="216" width="40" height="80" rx="8" />
    </svg>
  )
}

export function Logo({ className }: { className?: string }) {
  return (
    <span className={cn('inline-flex items-center gap-2', className)}>
      <LogoMark className="h-4 text-primary" />
      <span className="display-title text-sm">
        Gestión <span className="text-primary">Gimnasio</span>
      </span>
    </span>
  )
}
