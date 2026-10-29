import { createContext, useContext, useEffect, useMemo, useState, type ReactNode } from 'react'
import { collection, collectionGroup, doc, onSnapshot, query, where } from 'firebase/firestore'
import { FullScreenLoader } from '@/components/FullScreenLoader'
import { db } from '@/lib/firebase'
import { resolveHome, type HomeTarget, type MembershipRef } from '@/lib/home'
import type { Gym, MemberStatus } from '@/lib/types'
import { useRequiredUser } from '@/features/auth/auth-context'
import { gymFromSnap } from '@/features/gyms/gymsApi'
import { SessionErrorScreen } from './SessionErrorScreen'

interface SessionState {
  ownedGyms: Gym[]
  memberships: MembershipRef[]
  gymsById: Record<string, Gym>
  activeGymId: string | null
  activeGym: Gym | null
  setActiveGymId: (gymId: string) => void
  home: HomeTarget
}

const SessionContext = createContext<SessionState | null>(null)

export function SessionProvider({ children }: { children: ReactNode }) {
  const user = useRequiredUser()
  const storageKey = `activeGymId:${user.uid}`

  const [ownedGyms, setOwnedGyms] = useState<Gym[] | null>(null)
  const [memberships, setMemberships] = useState<MembershipRef[] | null>(null)
  const [memberGyms, setMemberGyms] = useState<Record<string, Gym>>({})
  const [preferredGymId, setPreferredGymId] = useState<string | null>(() => localStorage.getItem(storageKey))
  const [loadError, setLoadError] = useState(false)

  // Gimnasios de los que el usuario es dueño.
  useEffect(() => {
    return onSnapshot(
      query(collection(db, 'gyms'), where('ownerUid', '==', user.uid)),
      (snap) => setOwnedGyms(snap.docs.map(gymFromSnap)),
      (error) => {
        console.error(error)
        setLoadError(true)
      },
    )
  }, [user.uid])

  // Membresías del usuario en cualquier gimnasio.
  useEffect(() => {
    return onSnapshot(
      query(collectionGroup(db, 'members'), where('uid', '==', user.uid)),
      (snap) =>
        setMemberships(
          snap.docs.map((d) => ({ gymId: d.ref.parent.parent!.id, status: d.data().status as MemberStatus })),
        ),
      (error) => {
        console.error(error)
        setLoadError(true)
      },
    )
  }, [user.uid])

  // Datos de los gimnasios en los que el usuario tiene membresía (para mostrar el nombre).
  const memberGymKey = (memberships ?? [])
    .map((m) => m.gymId)
    .sort()
    .join(',')
  useEffect(() => {
    const ids = memberGymKey ? memberGymKey.split(',') : []
    const unsubscribes = ids.map((id) =>
      onSnapshot(doc(db, 'gyms', id), (snap) =>
        setMemberGyms((prev) => {
          const next = { ...prev }
          if (snap.exists()) next[id] = gymFromSnap(snap)
          else delete next[id]
          return next
        }),
      ),
    )
    return () => unsubscribes.forEach((unsubscribe) => unsubscribe())
  }, [memberGymKey])

  const value = useMemo<SessionState | null>(() => {
    if (ownedGyms === null || memberships === null) return null
    const gymsById: Record<string, Gym> = { ...memberGyms }
    for (const gym of ownedGyms) gymsById[gym.id] = gym
    const home = resolveHome({ ownedGymIds: ownedGyms.map((g) => g.id), memberships, preferredGymId })
    const activeGymId = home.kind === 'onboarding' ? null : home.gymId
    return {
      ownedGyms,
      memberships,
      gymsById,
      activeGymId,
      activeGym: activeGymId ? (gymsById[activeGymId] ?? null) : null,
      setActiveGymId: (gymId: string) => {
        localStorage.setItem(storageKey, gymId)
        setPreferredGymId(gymId)
      },
      home,
    }
  }, [ownedGyms, memberships, memberGyms, preferredGymId, storageKey])

  if (loadError) return <SessionErrorScreen onRetry={() => window.location.reload()} />
  if (!value) return <FullScreenLoader />
  return <SessionContext.Provider value={value}>{children}</SessionContext.Provider>
}

export function useSession(): SessionState {
  const value = useContext(SessionContext)
  if (!value) throw new Error('useSession se usó fuera de SessionProvider')
  return value
}
