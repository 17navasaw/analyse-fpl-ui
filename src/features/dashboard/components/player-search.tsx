import { createContext, useContext, useState, type ReactNode } from 'react'
import { useQuery } from '@tanstack/react-query'
import { Button } from '@/components/ui/button'
import { Card, CardContent } from '@/components/ui/card'
import { Input } from '@/components/ui/input'
import { Label } from '@/components/ui/label'
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from '@/components/ui/table'
import { fetchPlayerPoints, type PointsHistory } from '../api/analyse'

const History = createContext<PointsHistory>({ gameweeks: [], players: {} })

export function WeekHeaders() {
  const { gameweeks } = useContext(History)
  return gameweeks.map((week) => (
    <TableHead className='text-center' key={week}>
      GW{week}
    </TableHead>
  ))
}

export function WeekPoints({ id }: { id: number }) {
  const { gameweeks, players } = useContext(History)
  return gameweeks.map((week) => (
    <TableCell key={week} className='text-center tabular-nums'>
      {players[id]?.points[week] ?? '—'}
    </TableCell>
  ))
}

function normalize(value: string) {
  return value
    .toLowerCase()
    .normalize('NFD')
    .replace(/\p{M}/gu, '')
    .replace(/ø/g, 'o')
    .replace(/['’.-]/g, '')
}

function SearchResults({ players }: Pick<PointsHistory, 'players'>) {
  const [query, setQuery] = useState('')
  const [limit, setLimit] = useState(10)
  const terms = normalize(query).trim().split(/\s+/).filter(Boolean)
  const matches = terms.length
    ? Object.values(players)
        .filter((player) => {
          const name = normalize(player.web_name + ' ' + player.full_name)
          return terms.every((term) => name.includes(term))
        })
        .sort((a, b) => a.web_name.localeCompare(b.web_name))
    : []

  return (
    <>
      <Input
        type='search'
        id='player-search'
        placeholder='Search by full name or FPL name'
        value={query}
        onChange={(event) => {
          setQuery(event.target.value)
          setLimit(10)
        }}
      />
      {terms.length > 0 && (
        <>
          <p role='status' className='text-sm text-muted-foreground'>
            {matches.length
              ? `${matches.length} player${matches.length === 1 ? '' : 's'} found`
              : 'No players found.'}
          </p>
          {matches.length > 0 && (
            <Table aria-label='Player search results'>
              <TableHeader>
                <TableRow>
                  <TableHead className='sticky left-0 bg-card'>
                    Player
                  </TableHead>
                  <TableHead>Team</TableHead>
                  <TableHead>Position</TableHead>
                  <WeekHeaders />
                </TableRow>
              </TableHeader>
              <TableBody>
                {matches.slice(0, limit).map((player) => (
                  <TableRow key={player.id}>
                    <TableCell className='sticky left-0 max-w-44 bg-card whitespace-normal'>
                      <strong>{player.web_name}</strong>
                      {player.full_name !== player.web_name && (
                        <div className='text-xs text-muted-foreground'>
                          {player.full_name}
                        </div>
                      )}
                    </TableCell>
                    <TableCell>{player.team_name}</TableCell>
                    <TableCell>{player.position}</TableCell>
                    <WeekPoints id={player.id} />
                  </TableRow>
                ))}
              </TableBody>
            </Table>
          )}
          {matches.length > limit && (
            <Button variant='outline' onClick={() => setLimit(limit + 10)}>
              Show more
            </Button>
          )}
        </>
      )}
    </>
  )
}

export function PlayerSearch({
  season,
  children,
}: {
  season: string
  children: ReactNode
}) {
  const [count, setCount] = useState(5)
  const history = useQuery({
    queryKey: ['player-points', season],
    queryFn: ({ signal }) => fetchPlayerPoints(season, signal),
    meta: { handleErrorLocally: true },
  })
  const weeks = history.data?.gameweeks ?? []
  const players = history.data?.players ?? {}
  return (
    <History value={{ gameweeks: weeks.slice(0, count), players }}>
      <Card className='min-w-0'>
        <CardContent className='space-y-3'>
          {history.isPending ? (
            <p role='status'>Loading players…</p>
          ) : history.isError ? (
            <div role='alert'>
              Unable to load player points.{' '}
              <Button variant='outline' onClick={() => void history.refetch()}>
                Retry
              </Button>
            </div>
          ) : (
            <>
              <div className='flex flex-wrap items-center justify-between gap-3'>
                <Label
                  className='text-base font-semibold'
                  htmlFor='player-search'
                >
                  Search all players
                </Label>
                <Label>
                  Points history
                  <select
                    className='h-9 rounded-md border border-input bg-background px-2'
                    disabled={!weeks.length}
                    value={Math.min(count, weeks.length)}
                    onChange={(event) => setCount(Number(event.target.value))}
                  >
                    {!weeks.length && (
                      <option value={0}>No completed weeks</option>
                    )}
                    {weeks.map((_, i) => (
                      <option key={i} value={i + 1}>
                        Last {i + 1} gameweek{i ? 's' : ''}
                      </option>
                    ))}
                  </select>
                </Label>
              </div>
              <SearchResults players={players} />
              <p className='text-xs text-muted-foreground'>
                Weekly points appear in all tables. A dash means no record. Each
                position’s filters apply only to its averages and rankings.
              </p>
            </>
          )}
        </CardContent>
      </Card>
      {children}
    </History>
  )
}
