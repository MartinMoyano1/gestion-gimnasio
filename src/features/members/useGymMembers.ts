import { useEffect, useState } from 'react'
import { collection, onSnapshot } from 'firebase/firestore'
import { db } from '@/lib/firebase'
import type { Member } from '@/lib/types'
import { memberFromSnap } from './membersApi'

interface State {
  members: Member[]
  loading: boolean
  error: string | null
}

export function useGymMembers(gymId: string | null): State {
  const [state, setState] = useState<State>({ members: [], loading: true, error: null })

  useEffect(() => {
    if (!gymId) {
      setState({ members: [], loading: false, error: null })
      return
    }
    setState({ members: [], loading: true, error: null })
    return onSnapshot(
      collection(db, 'gyms', gymId, 'members'),
      (snap) => {
        const members = snap.docs
          .map(memberFromSnap)
          .sort((a, b) => a.displayName.localeCompare(b.displayName, 'es'))
        setState({ members, loading: false, error: null })
      },
      (error) => {
        console.error(error)
        setState({ members: [], loading: false, error: 'No pudimos cargar los alumnos.' })
      },
    )
  }, [gymId])

  return state
}
