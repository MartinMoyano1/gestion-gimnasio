import type { DocumentData, DocumentSnapshot } from 'firebase/firestore'
import type { Gym } from '@/lib/types'

export function gymFromSnap(snap: DocumentSnapshot<DocumentData>): Gym {
  const data = snap.data()!
  return {
    id: snap.id,
    name: data.name,
    ownerUid: data.ownerUid,
    monthlyFee: data.monthlyFee,
    currency: data.currency,
    reminderDays: data.reminderDays,
  }
}
