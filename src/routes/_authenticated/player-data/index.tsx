import { createFileRoute } from '@tanstack/react-router'
import { PlayerData } from '@/features/dashboard'

export const Route = createFileRoute('/_authenticated/player-data/')({
  component: PlayerData,
})
