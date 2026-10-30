import { TriangleAlert } from 'lucide-react'
import { Button } from '@/components/ui/button'

export function SessionErrorScreen({ onRetry }: { onRetry: () => void }) {
  return (
    <div className="grid min-h-dvh place-items-center p-6">
      <div className="flex max-w-sm flex-col items-center gap-6 text-center">
        <div className="flex size-20 items-center justify-center rounded-full border border-border bg-card text-warning">
          <TriangleAlert className="size-9" aria-hidden="true" />
        </div>
        <div role="alert" className="space-y-2">
          <h1 className="display-title text-2xl">No pudimos cargar tus datos</h1>
          <p className="text-sm text-muted-foreground">Revisá tu conexión e intentá de nuevo.</p>
        </div>
        <Button size="lg" onClick={onRetry}>
          Reintentar
        </Button>
      </div>
    </div>
  )
}
