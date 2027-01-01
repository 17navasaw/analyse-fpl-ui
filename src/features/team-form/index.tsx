import { useId, useState } from 'react'
import { useQuery } from '@tanstack/react-query'
import { Button } from '@/components/ui/button'
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from '@/components/ui/table'
import { Header } from '@/components/layout/header'
import { Main } from '@/components/layout/main'
import { ThemeSwitch } from '@/components/theme-switch'
import { fetchSeasons } from '@/features/dashboard/api/analyse'
import { fetchTeamForm, type Standing } from './api'
import { OutlookTable } from './outlook'

function weekLabel(week: number) {
  return week === 0 ? 'Preseason' : `GW ${week}`
}

function Filter({
  label,
  value,
  options,
  onChange,
}: {
  label: string
  value: string
  options: { value: string; label: string }[]
  onChange: (value: string) => void
}) {
  const id = useId()
  return (
    <div className='grid gap-1 text-sm font-medium'>
      <label htmlFor={id}>{label}</label>
      <select
        id={id}
        className='rounded-md border bg-background px-3 py-2'
        value={value}
        disabled={!options.length}
        onChange={(event) => onChange(event.target.value)}
      >
        {options.map((option) => (
          <option key={option.value} value={option.value}>
            {option.label}
          </option>
        ))}
      </select>
    </div>
  )
}

const countOptions = (max: number) =>
  Array.from({ length: max }, (_, i) => ({
    value: String(i + 1),
    label: String(i + 1),
  }))

function Standings({ title, rows }: { title: string; rows: Standing[] }) {
  return (
    <section className='min-w-0 space-y-2'>
      <h2 className='text-xl font-semibold'>{title}</h2>
      <div className='overflow-hidden rounded-md border'>
        <Table aria-label={title}>
          <TableHeader>
            <TableRow>
              {[
                'Rank',
                'Club',
                'P',
                'W',
                'D',
                'L',
                'GF',
                'GA',
                'GD',
                'Pts',
                'Form (oldest to newest)',
              ].map((label) => (
                <TableHead key={label}>{label}</TableHead>
              ))}
            </TableRow>
          </TableHeader>
          <TableBody>
            {rows.map((row) => (
              <TableRow key={row.code}>
                <TableCell>{row.rank ?? '—'}</TableCell>
                <TableCell className='font-medium'>{row.name}</TableCell>
                {[
                  row.played,
                  row.wins,
                  row.draws,
                  row.losses,
                  row.gf,
                  row.ga,
                  row.gd,
                ].map((value, index) => (
                  <TableCell key={index}>{value}</TableCell>
                ))}
                <TableCell className='font-semibold'>{row.points}</TableCell>
                <TableCell>
                  {row.form.length ? row.form.join(' ') : '—'}
                </TableCell>
              </TableRow>
            ))}
          </TableBody>
        </Table>
      </div>
    </section>
  )
}

export function TeamForm() {
  const [selectedSeason, setSeason] = useState<string>()
  const [cutoff, setCutoff] = useState<number>()
  const [past, setPast] = useState(5)
  const [future, setFuture] = useState(5)
  const [momentum, setMomentum] = useState(5)
  const [opponentWeight, setOpponentWeight] = useState(72)
  const weightId = useId()
  const seasons = useQuery({
    queryKey: ['seasons'],
    queryFn: ({ signal }) => fetchSeasons(signal),
    meta: { handleErrorLocally: true },
  })
  const season = selectedSeason ?? seasons.data?.[0] ?? ''
  const params = {
    season,
    through_gw: cutoff,
    past_matches: past,
    future_gameweeks: future,
    momentum_gameweeks: momentum,
  }
  const report = useQuery({
    queryKey: ['team-form', params],
    queryFn: ({ signal }) => fetchTeamForm(params, signal),
    enabled: Boolean(season),
    placeholderData: (previous) =>
      previous?.season === season &&
      previous.through_gw ===
        (cutoff ??
          previous.available_cutoffs[previous.available_cutoffs.length - 1])
        ? previous
        : undefined,
    meta: { handleErrorLocally: true },
  })
  const data = report.data
  return (
    <>
      <Header>
        <div className='ms-auto'>
          <ThemeSwitch />
        </div>
      </Header>
      <Main className='min-w-0 space-y-6'>
        <div>
          <h1 className='text-2xl font-bold tracking-tight'>Team Form</h1>
          <p className='text-muted-foreground'>
            Compare Premier League home and away records and see who each club
            faces next.
          </p>
        </div>
        <div className='grid gap-3 sm:grid-cols-3'>
          <Filter
            label='Season'
            value={season}
            options={(seasons.data ?? []).map((s) => ({ value: s, label: s }))}
            onChange={(s) => {
              setSeason(s)
              setCutoff(undefined)
            }}
          />
          <Filter
            label='Gameweek cutoff'
            value={String(cutoff ?? data?.through_gw ?? '')}
            options={(data?.available_cutoffs ?? []).map((week) => ({
              value: String(week),
              label: weekLabel(week),
            }))}
            onChange={(s) => setCutoff(Number(s))}
          />
          <Filter
            label='Past matches per venue'
            value={String(past)}
            options={countOptions(19)}
            onChange={(s) => setPast(Number(s))}
          />
        </div>
        {seasons.isError || report.isError ? (
          <div role='alert'>
            Unable to load team form.{' '}
            <Button
              variant='outline'
              onClick={() =>
                void (seasons.isError ? seasons : report).refetch()
              }
            >
              Retry
            </Button>
          </div>
        ) : seasons.isPending || (season && report.isPending) ? (
          <p role='status'>Loading team form…</p>
        ) : data ? (
          <>
            <p className='font-medium'>
              {data.season} ·{' '}
              {data.through_gw
                ? `Through ${weekLabel(data.through_gw)}`
                : 'Preseason'}
            </p>
            <Standings title='Home form' rows={data.home} />
            <Standings title='Away form' rows={data.away} />
            <section className='space-y-3' aria-labelledby='outlook-title'>
              <h2 id='outlook-title' className='text-xl font-semibold'>
                Fixture outlook
              </h2>
              {!data.upcoming_gameweeks.length ? (
                <p>Season complete. All gameweeks have been played.</p>
              ) : (
                <>
                  <div className='grid gap-4 rounded-md border p-4 sm:grid-cols-2 lg:grid-cols-[2fr_1fr_1fr]'>
                    <div className='grid gap-1 text-sm sm:col-span-2 lg:col-span-1'>
                      <label className='font-medium' htmlFor={weightId}>
                        Fixture score weights
                      </label>
                      <div className='flex justify-between gap-2 text-xs'>
                        <span>Club strength {100 - opponentWeight}%</span>
                        <span>Opponent weakness {opponentWeight}%</span>
                      </div>
                      <input
                        id={weightId}
                        type='range'
                        min={0}
                        max={100}
                        value={opponentWeight}
                        aria-valuetext={`${100 - opponentWeight}% club strength, ${opponentWeight}% opponent weakness`}
                        className='w-full accent-primary'
                        onChange={(event) =>
                          setOpponentWeight(Number(event.target.value))
                        }
                      />
                    </div>
                    <Filter
                      label='Momentum window (gameweeks)'
                      value={String(momentum)}
                      options={countOptions(19)}
                      onChange={(value) => setMomentum(Number(value))}
                    />
                    <Filter
                      label='Upcoming gameweeks'
                      value={String(future)}
                      options={countOptions(38)}
                      onChange={(value) => setFuture(Number(value))}
                    />
                  </div>
                  {report.isPlaceholderData && (
                    <p role='status'>Updating fixture outlook…</p>
                  )}
                  <OutlookTable report={data} opponentWeight={opponentWeight} />
                </>
              )}
            </section>
          </>
        ) : (
          <p>No seasons available.</p>
        )}
      </Main>
    </>
  )
}
