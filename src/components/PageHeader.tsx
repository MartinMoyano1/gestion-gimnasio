import type { ReactNode } from 'react'

interface PageHeaderProps {
  title: string
  eyebrow?: string
  description?: string
  action?: ReactNode
}

export function PageHeader({ title, eyebrow, description, action }: PageHeaderProps) {
  return (
    <header className="mb-6 flex items-end justify-between gap-4">
      <div className="min-w-0">
        {eyebrow && <p className="mb-1 text-xs font-bold break-words tracking-[0.14em] text-primary uppercase">{eyebrow}</p>}
        <h1 className="display-title text-3xl break-words md:text-4xl">{title}</h1>
        {description && <p className="mt-2 text-sm text-muted-foreground">{description}</p>}
      </div>
      {action}
    </header>
  )
}
