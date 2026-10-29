import {
  addDoc,
  collection,
  doc,
  getDocs,
  orderBy,
  query,
  serverTimestamp,
  updateDoc,
  type DocumentData,
  type DocumentSnapshot,
} from 'firebase/firestore'
import { db } from '@/lib/firebase'
import type { Gym } from '@/lib/types'
import type { GymFormValue } from './gymForm'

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

export async function createGym(ownerUid: string, value: GymFormValue): Promise<string> {
  const ref = await addDoc(collection(db, 'gyms'), {
    name: value.name,
    ownerUid,
    monthlyFee: value.monthlyFee,
    currency: 'ARS',
    reminderDays: value.reminderDays,
    createdAt: serverTimestamp(),
  })
  return ref.id
}

export async function updateGym(gymId: string, value: GymFormValue): Promise<void> {
  await updateDoc(doc(db, 'gyms', gymId), {
    name: value.name,
    monthlyFee: value.monthlyFee,
    reminderDays: value.reminderDays,
  })
}

export async function listGyms(): Promise<Gym[]> {
  const snap = await getDocs(query(collection(db, 'gyms'), orderBy('name')))
  return snap.docs.map(gymFromSnap)
}
