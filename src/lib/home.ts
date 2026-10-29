import type { MemberStatus } from './types'

export interface MembershipRef {
  gymId: string
  status: MemberStatus
}

export type HomeTarget =
  | { kind: 'onboarding' }
  | { kind: 'owner'; gymId: string }
  | { kind: 'member'; gymId: string }
  | { kind: 'pending'; gymId: string }
  | { kind: 'blocked'; gymId: string; status: 'rejected' | 'inactive' }

interface ResolveHomeInput {
  ownedGymIds: string[]
  memberships: MembershipRef[]
  preferredGymId: string | null
}

const STATUS_RANK: Record<MemberStatus, number> = {
  active: 0,
  pending: 1,
  rejected: 2,
  inactive: 3,
}

export function resolveHome({ ownedGymIds, memberships, preferredGymId }: ResolveHomeInput): HomeTarget {
  const targetFor = (gymId: string): HomeTarget | null => {
    if (ownedGymIds.includes(gymId)) return { kind: 'owner', gymId }
    const membership = memberships.find((m) => m.gymId === gymId)
    if (!membership) return null
    switch (membership.status) {
      case 'active':
        return { kind: 'member', gymId }
      case 'pending':
        return { kind: 'pending', gymId }
      default:
        return { kind: 'blocked', gymId, status: membership.status }
    }
  }

  if (preferredGymId) {
    const preferred = targetFor(preferredGymId)
    if (preferred) return preferred
  }

  const ordered = [
    ...ownedGymIds,
    ...[...memberships].sort((a, b) => STATUS_RANK[a.status] - STATUS_RANK[b.status]).map((m) => m.gymId),
  ]
  for (const gymId of ordered) {
    const target = targetFor(gymId)
    if (target) return target
  }
  return { kind: 'onboarding' }
}
