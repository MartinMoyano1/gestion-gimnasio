import { LoaderCircle } from 'lucide-react'
import { useState, type FormEvent } from 'react'
import { Navigate } from 'react-router-dom'
import { LogoMark } from '@/components/Logo'
import { Alert, AlertDescription } from '@/components/ui/alert'
import { Button } from '@/components/ui/button'
import { Card, CardContent } from '@/components/ui/card'
import { Input } from '@/components/ui/input'
import { Label } from '@/components/ui/label'
import { signInWithEmail, signInWithGoogle, signUpWithEmail } from './authApi'
import { useAuth } from './auth-context'
import { authErrorMessage } from './authErrors'

type Mode = 'login' | 'signup'

export function LoginPage() {
  const { user, loading } = useAuth()
  const [mode, setMode] = useState<Mode>('login')
  const [name, setName] = useState('')
  const [email, setEmail] = useState('')
  const [password, setPassword] = useState('')
  const [error, setError] = useState<string | null>(null)
  const [busy, setBusy] = useState(false)

  if (!loading && user) return <Navigate to="/" replace />

  const isLogin = mode === 'login'

  async function run(action: () => Promise<void>) {
    setError(null)
    setBusy(true)
    try {
      await action()
    } catch (e) {
      setError(authErrorMessage(e))
    } finally {
      setBusy(false)
    }
  }

  function handleSubmit(e: FormEvent) {
    e.preventDefault()
    if (!isLogin && name.trim().length < 2) {
      setError('Ingresá tu nombre.')
      return
    }
    void run(() => (isLogin ? signInWithEmail(email, password) : signUpWithEmail(name.trim(), email, password)))
  }

  return (
    <div className="relative isolate flex min-h-dvh items-center justify-center overflow-hidden px-4 py-10">
      <div
        aria-hidden="true"
        className="pointer-events-none absolute inset-x-0 top-0 -z-10 h-[460px] bg-[radial-gradient(60%_80%_at_50%_0%,rgba(255,90,31,0.28),transparent_70%)]"
      />
      <div className="animate-page-enter w-full max-w-md">
        <div className="mb-8 text-center">
          <LogoMark className="mx-auto mb-6 h-12 text-primary" />
          <h1 className="display-title text-4xl sm:text-5xl">{isLogin ? 'Entrá a tu gimnasio' : 'Creá tu cuenta'}</h1>
          <p className="mt-3 text-sm text-muted-foreground">Cuotas, rutinas y seguimiento en un solo lugar.</p>
        </div>
        <Card>
          <CardContent className="grid gap-5">
            <Button
              type="button"
              variant="outline"
              size="lg"
              disabled={busy}
              onClick={() => void run(signInWithGoogle)}
            >
              Continuar con Google
            </Button>
            <div className="flex items-center gap-3 text-xs tracking-widest text-muted-foreground uppercase">
              <span className="h-px flex-1 bg-border" />o con tu correo
              <span className="h-px flex-1 bg-border" />
            </div>
            <form onSubmit={handleSubmit} className="grid gap-4">
              {!isLogin && (
                <div className="grid gap-2">
                  <Label htmlFor="name">Nombre</Label>
                  <Input id="name" autoComplete="name" value={name} onChange={(e) => setName(e.target.value)} />
                </div>
              )}
              <div className="grid gap-2">
                <Label htmlFor="email">Email</Label>
                <Input
                  id="email"
                  type="email"
                  autoComplete="email"
                  required
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                />
              </div>
              <div className="grid gap-2">
                <Label htmlFor="password">Contraseña</Label>
                <Input
                  id="password"
                  type="password"
                  autoComplete={isLogin ? 'current-password' : 'new-password'}
                  required
                  minLength={6}
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                />
              </div>
              {error && (
                <Alert variant="destructive">
                  <AlertDescription>{error}</AlertDescription>
                </Alert>
              )}
              <Button type="submit" size="lg" disabled={busy} className="w-full">
                {busy && <LoaderCircle className="animate-spin" aria-hidden="true" />}
                {isLogin ? 'Ingresar' : 'Crear cuenta'}
              </Button>
            </form>
            <p className="text-center text-sm text-muted-foreground">
              {isLogin ? '¿No tenés cuenta? ' : '¿Ya tenés cuenta? '}
              <button
                type="button"
                className="inline-flex min-h-11 items-center px-2 font-semibold text-primary underline-offset-4 hover:underline"
                onClick={() => {
                  setMode(isLogin ? 'signup' : 'login')
                  setError(null)
                }}
              >
                {isLogin ? 'Registrate' : 'Ingresá'}
              </button>
            </p>
          </CardContent>
        </Card>
      </div>
    </div>
  )
}
