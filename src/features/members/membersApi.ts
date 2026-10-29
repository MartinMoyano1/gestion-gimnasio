import type { User } from 'firebase/auth'
import { deleteDoc, doc, serverTimestamp, setDoc } from 'firebase/firestore'
import { db } from '@/lib/firebase'

export interface MemberProfile {
  uid: string
  displayName: string
  email: string
  photoURL: string | null
}

export function profileFromUser(user: User): MemberProfile {
  return {
    uid: user.uid,
    displayName: user.displayName || user.email?.split('@')[0] || 'Sin nombre',
    email: user.email ?? '',
    photoURL: user.photoURL ?? null,
  }
}

export async function requestToJoin(gymId: string, profile: MemberProfile): Promise<void> {
  await setDoc(doc(db, 'gyms', gymId, 'members', profile.uid), {
    uid: profile.uid,
    status: 'pending',
    displayName: profile.displayName,
    email: profile.email,
    photoURL: profile.photoURL,
    joinedAt: serverTimestamp(),
    paidUntil: null,
  })
}

export async function cancelRequest(gymId: string, uid: string): Promise<void> {
  await deleteDoc(doc(db, 'gyms', gymId, 'members', uid))
}
