import { WifiOff } from 'lucide-react'
import { useEffect, useState } from 'react'

export function OfflineBanner() {
  const [online, setOnline] = useState(() => navigator.onLine)

  useEffect(() => {
    const goOnline = () => setOnline(true)
    const goOffline = () => setOnline(false)
    window.addEventListener('online', goOnline)
    window.addEventListener('offline', goOffline)
    return () => {
      window.removeEventListener('online', goOnline)
      window.removeEventListener('offline', goOffline)
    }
  }, [])

  if (online) return null
  return (
    <div
      role="status"
      className="sticky top-0 z-40 flex items-center justify-center gap-2 border-b border-warning/30 bg-warning/15 px-3 py-2 text-center text-sm font-medium text-warning backdrop-blur"
    >
      <WifiOff className="size-4 shrink-0" aria-hidden="true" />
      <span>Sin conexión: los cambios se guardarán cuando vuelva internet.</span>
    </div>
  )
}
