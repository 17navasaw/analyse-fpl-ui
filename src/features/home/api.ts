import { apiClient } from '@/lib/api-client'

export interface MomentumPlayer {
  id: number
  name: string
  club: string
  position: string
  minutes_per_fixture: number
  previous_ppm: number
  recent_ppm: number
  momentum: number
}

interface MomentumReport {
  season: string
  through_gw: number
  previous_range: [number, number] | null
  recent_range: [number, number] | null
  players: MomentumPlayer[]
}

export async function fetchPlayerMomentum(signal: AbortSignal) {
  return (await apiClient.get<MomentumReport>('/player-momentum', { signal }))
    .data
}
