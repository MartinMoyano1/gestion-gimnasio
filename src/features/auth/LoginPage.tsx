import { useState, type FormEvent } from 'react'
import { Navigate } from 'react-router-dom'
import { Alert, AlertDescription } from '@/components/ui/alert'
import { Button } from '@/components/ui/button'
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card'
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
    <div className="mx-auto grid min-h-dvh max-w-md content-center gap-4 p-4">
      <div className="text-center">
        <img src="/logo.svg" alt="" className="mx-auto mb-3 size-16" />
        <h1 className="text-2xl font-bold">Gestión Gimnasio</h1>
      </div>
      <Card>
        <CardHeader>
          <CardTitle>{isLogin ? 'Ingresá a tu cuenta' : 'Creá tu cuenta'}</CardTitle>
          <CardDescription>
            {isLogin ? 'Entrá con Google o con tu email.' : 'Registrate con Google o con tu email.'}
          </CardDescription>
        </CardHeader>
        <CardContent className="grid gap-4">
          <Button type="button" variant="outline" disabled={busy} onClick={() => void run(signInWithGoogle)}>
            Continuar con Google
          </Button>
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
            <Button type="submit" disabled={busy}>
              {isLogin ? 'Ingresar' : 'Crear cuenta'}
            </Button>
          </form>
          <p className="text-center text-sm text-muted-foreground">
            {isLogin ? '¿No tenés cuenta? ' : '¿Ya tenés cuenta? '}
            <button
              type="button"
              className="inline-flex min-h-11 items-center px-2 font-medium text-primary underline-offset-4 hover:underline"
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
  )
}
