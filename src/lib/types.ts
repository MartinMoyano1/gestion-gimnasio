export type MemberStatus = 'pending' | 'active' | 'rejected' | 'inactive'

export interface Gym {
  id: string
  name: string
  ownerUid: string
  monthlyFee: number
  currency: string
  reminderDays: number
}

export interface Member {
  uid: string
  status: MemberStatus
  displayName: string
  email: string
  photoURL: string | null
  joinedAt: Date | null
  paidUntil: Date | null
}
