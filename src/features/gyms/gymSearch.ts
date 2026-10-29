import type { Gym } from '@/lib/types'

function normalize(text: string): string {
  return text.normalize('NFD').replace(/\p{Diacritic}/gu, '').toLowerCase().trim()
}

export function filterGyms(gyms: Gym[], term: string): Gym[] {
  const needle = normalize(term)
  if (!needle) return gyms
  return gyms.filter((gym) => normalize(gym.name).includes(needle))
}
