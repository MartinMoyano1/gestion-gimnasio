import { Button } from '@/components/ui/button'

export function SessionErrorScreen({ onRetry }: { onRetry: () => void }) {
  return (
    <div className="grid min-h-dvh place-items-center p-6">
      <div className="flex flex-col items-center gap-4 text-center">
        <div role="alert" className="space-y-1">
          <p className="text-lg font-semibold">No pudimos cargar tus datos</p>
          <p className="text-sm text-muted-foreground">Revisá tu conexión e intentá de nuevo.</p>
        </div>
        <Button onClick={onRetry}>Reintentar</Button>
      </div>
    </div>
  )
}
