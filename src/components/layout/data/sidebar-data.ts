import { House, ListOrdered, Table2, Users } from 'lucide-react'
import { type SidebarData } from '../types'

export const sidebarData: SidebarData = {
  navGroups: [
    {
      title: 'Player Insights',
      items: [
        { title: 'Home', url: '/', icon: House },
        { title: 'Player Data', url: '/player-data', icon: Table2 },
        { title: 'My Team', url: '/my-team', icon: Users },
        { title: 'Team Form', url: '/team-form', icon: ListOrdered },
      ],
    },
  ],
}
