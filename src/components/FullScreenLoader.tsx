import { LogoMark } from './Logo'

export function FullScreenLoader() {
  return (
    <div role="status" className="grid min-h-dvh place-items-center">
      <LogoMark className="h-10 animate-pulse text-primary" />
      <span className="sr-only">Cargando…</span>
    </div>
  )
}
