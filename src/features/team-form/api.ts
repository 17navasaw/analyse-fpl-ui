import { apiClient } from '@/lib/api-client'

export interface Standing {
  code: number
  name: string
  rank: number | null
  played: number
  wins: number
  draws: number
  losses: number
  gf: number
  ga: number
  gd: number
  points: number
  form: ('W' | 'D' | 'L')[]
}

export interface Fixture {
  opponent_code: number
  opponent: string
  short_name: string
  venue: 'H' | 'A'
  opponent_rank: number | null
  club_strength: number | null
  opponent_weakness: number | null
}

export interface OutlookClub {
  code: number
  name: string
  overall_ppm: number | null
  recent_ppm: number | null
  previous_ppm: number | null
  momentum: number | null
  fixtures: Record<number, Fixture[]>
}

export interface FormReport {
  season: string
  through_gw: number
  momentum_gameweeks: number
  available_cutoffs: number[]
  upcoming_gameweeks: number[]
  home: Standing[]
  away: Standing[]
  outlook: OutlookClub[]
}

export async function fetchTeamForm(
  params: {
    season: string
    through_gw?: number
    past_matches: number
    future_gameweeks: number
    momentum_gameweeks: number
  },
  signal: AbortSignal
) {
  return (await apiClient.get<FormReport>('/team-form', { params, signal }))
    .data
}
