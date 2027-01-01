import { useRef, useState } from 'react'
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
} from '@/components/ui/dialog'
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from '@/components/ui/table'
import type { Fixture, FormReport, OutlookClub, Standing } from './api'

const bands = [
  'bg-rose-200 text-rose-950 dark:bg-rose-900 dark:text-rose-100',
  'bg-orange-100 text-orange-950 dark:bg-orange-950 dark:text-orange-100',
  'bg-slate-100 text-slate-900 dark:bg-slate-700 dark:text-slate-100',
  'bg-teal-100 text-teal-950 dark:bg-teal-950 dark:text-teal-100',
  'bg-emerald-300 text-emerald-950 dark:bg-emerald-800 dark:text-emerald-100',
]

function fixtureScore(fixture: Fixture, opponentWeight: number) {
  const { club_strength: own, opponent_weakness: opponent } = fixture
  if (opponentWeight === 0) return own
  if (opponentWeight === 100) return opponent
  if (own === null || opponent === null) return null
  return (own * (100 - opponentWeight) + opponent * opponentWeight) / 100
}

function rankedRuns(report: FormReport, weight: number) {
  const runs = report.outlook
    .map((club) => {
      const fixtures = report.upcoming_gameweeks.flatMap(
        (week) => club.fixtures[week] ?? []
      )
      const values = fixtures.map((fixture) => fixtureScore(fixture, weight))
      const average =
        values.length && values.every((value) => value !== null)
          ? Number(
              (values.reduce((a, b) => a + b, 0) / values.length).toFixed(1)
            )
          : null
      return { club, count: fixtures.length, average }
    })
    .sort(
      (a, b) =>
        (b.average ?? -1) - (a.average ?? -1) ||
        Number(a.count === 0) - Number(b.count === 0) ||
        a.club.name.localeCompare(b.club.name)
    )

  let rank = 0
  return runs.map((run, index) => {
    if (index === 0 || run.average !== runs[index - 1].average) rank = index + 1
    return { ...run, rank: run.average === null ? null : rank }
  })
}

const display = (n: number | null) => n?.toFixed(1) ?? '—'

function trend(delta: number | null) {
  if (delta === null) return 'Limited history'
  return `${delta > 0 ? '↑' : delta < 0 ? '↓' : '→'} ${Math.abs(delta).toFixed(1)}`
}

function ClubDetail({
  club,
  venue,
  standing,
}: {
  club: OutlookClub
  venue: string
  standing: Standing
}) {
  return (
    <div className='space-y-1'>
      <h4 className='font-semibold'>
        {club.name} · {venue}
      </h4>
      <p>Last 5 matches · {display(club.overall_ppm)} pts/match</p>
      <p>
        {venue} record · {standing.wins}W {standing.draws}D {standing.losses}L
        {' · '}
        {standing.played
          ? `${display(standing.points / standing.played)} pts/match`
          : club.overall_ppm === null
            ? 'No results yet'
            : 'Using overall form'}
      </p>
      <p>
        Momentum · {trend(club.momentum)}
        {club.momentum !== null && ' pts/match'}
      </p>
      {club.momentum !== null && (
        <p className='text-muted-foreground'>
          Previous {display(club.previous_ppm)} → recent{' '}
          {display(club.recent_ppm)} pts/match
        </p>
      )}
    </div>
  )
}

interface Selection {
  week: number
  club: OutlookClub
  fixture: Fixture
}

export function OutlookTable({
  report,
  opponentWeight,
}: {
  report: FormReport
  opponentWeight: number
}) {
  const [selected, setSelected] = useState<Selection | null>(null)
  const trigger = useRef<HTMLButtonElement | null>(null)
  const runs = rankedRuns(report, opponentWeight)
  const isHome = selected?.fixture.venue === 'H'
  const opponent =
    selected &&
    report.outlook.find((club) => club.code === selected.fixture.opponent_code)
  const ownStanding =
    selected &&
    (isHome ? report.home : report.away).find(
      (row) => row.code === selected.club.code
    )
  const otherStanding =
    opponent &&
    (isHome ? report.away : report.home).find(
      (row) => row.code === opponent.code
    )
  const sticky = 'sticky left-0 z-10 bg-background'
  return (
    <>
      <div className='flex flex-wrap items-center justify-between gap-2 text-sm text-muted-foreground'>
        <span>
          Average across scheduled fixtures · Momentum in points per match
        </span>
        <span className='flex items-center gap-1.5'>
          Difficult
          <span className='flex overflow-hidden rounded' aria-hidden>
            {bands.map((color) => (
              <span key={color} className={`h-3 w-5 ${color}`} />
            ))}
          </span>
          Favourable
        </span>
      </div>
      <div className='overflow-hidden rounded-md border'>
        <Table aria-label='Fixture outlook' className='tabular-nums'>
          <TableHeader>
            <TableRow>
              <TableHead>Rank</TableHead>
              <TableHead className={sticky}>Club</TableHead>
              <TableHead>Run /100</TableHead>
              <TableHead>Fixtures</TableHead>
              <TableHead>Momentum</TableHead>
              {report.upcoming_gameweeks.map((week) => (
                <TableHead key={week}>GW {week}</TableHead>
              ))}
            </TableRow>
          </TableHeader>
          <TableBody>
            {runs.map(({ club, rank, count, average }) => (
              <TableRow key={club.code}>
                <TableCell>{rank ?? '—'}</TableCell>
                <TableCell className={`${sticky} font-medium`}>
                  {club.name}
                </TableCell>
                <TableCell className='font-semibold'>
                  {display(average)}
                </TableCell>
                <TableCell>{count}</TableCell>
                <TableCell>{trend(club.momentum)}</TableCell>
                {report.upcoming_gameweeks.map((week) => (
                  <TableCell key={week}>
                    {club.fixtures[week]?.length ? (
                      <div className='grid gap-1'>
                        {club.fixtures[week].map((fixture, idx) => {
                          const score = fixtureScore(fixture, opponentWeight)
                          const color =
                            score === null
                              ? 'bg-muted text-muted-foreground'
                              : bands[Math.min(4, Math.floor(score / 20))]
                          return (
                            <button
                              type='button'
                              key={idx}
                              className={`flex min-h-9 items-center justify-between gap-2 rounded px-2 text-xs hover:underline focus-visible:outline-2 ${color}`}
                              aria-label={`${club.name} vs ${fixture.opponent}, GW ${week}, ${fixture.venue === 'H' ? 'home' : 'away'}, score ${display(score)}`}
                              onClick={(event) => {
                                trigger.current = event.currentTarget
                                setSelected({ club, week, fixture })
                              }}
                            >
                              <span>
                                {fixture.short_name} ({fixture.venue})
                              </span>
                              <strong>{display(score)}</strong>
                            </button>
                          )
                        })}
                      </div>
                    ) : (
                      <span className='text-muted-foreground'>Blank</span>
                    )}
                  </TableCell>
                ))}
              </TableRow>
            ))}
          </TableBody>
        </Table>
      </div>
      <Dialog
        open={selected !== null}
        onOpenChange={(open) => {
          if (!open) setSelected(null)
        }}
      >
        {selected && opponent && ownStanding && otherStanding && (
          <DialogContent
            className='max-h-[85dvh] overflow-y-auto'
            onCloseAutoFocus={(event) => {
              event.preventDefault()
              trigger.current?.focus()
            }}
          >
            <DialogHeader>
              <DialogTitle>
                {selected.club.name} vs {opponent.name}
              </DialogTitle>
              <DialogDescription>
                GW {selected.week} · {isHome ? 'Home' : 'Away'} for{' '}
                {selected.club.name}
              </DialogDescription>
            </DialogHeader>
            <div className='space-y-1 rounded-md bg-muted p-3 text-sm'>
              <p className='font-semibold'>
                Fixture score ·{' '}
                {display(fixtureScore(selected.fixture, opponentWeight))} / 100
              </p>
              <p>
                {100 - opponentWeight}% ×{' '}
                {display(selected.fixture.club_strength)} club strength
                {' + '}
                {opponentWeight}% ×{' '}
                {display(selected.fixture.opponent_weakness)} opponent weakness
              </p>
            </div>
            <p className='text-sm text-muted-foreground'>
              Strength uses 70% overall form and 30% venue form. Momentum
              compares the last {report.momentum_gameweeks} gameweeks with the
              previous {report.momentum_gameweeks}.
            </p>
            <div className='grid gap-4 text-sm sm:grid-cols-2'>
              <ClubDetail
                club={selected.club}
                venue={isHome ? 'Home' : 'Away'}
                standing={ownStanding}
              />
              <ClubDetail
                club={opponent}
                venue={isHome ? 'Away' : 'Home'}
                standing={otherStanding}
              />
            </div>
          </DialogContent>
        )}
      </Dialog>
    </>
  )
}
