import { createFileRoute } from '@tanstack/react-router'
import { TeamForm } from '@/features/team-form'

export const Route = createFileRoute('/_authenticated/team-form/')({
  component: TeamForm,
})
