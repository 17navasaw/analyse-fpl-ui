import { useQuery } from '@tanstack/react-query'
import { Button } from '@/components/ui/button'
import { Header } from '@/components/layout/header'
import { Main } from '@/components/layout/main'
import { ThemeSwitch } from '@/components/theme-switch'
import { fetchPlayerMomentum, type MomentumPlayer } from './api'

const signedPoints = new Intl.NumberFormat('en-GB', {
  signDisplay: 'exceptZero',
  minimumFractionDigits: 1,
  maximumFractionDigits: 1,
})

const positionTitles = {
  Goalkeeper: 'Goalkeepers',
  Defender: 'Defenders',
  Midfielder: 'Midfielders',
  Forward: 'Forwards',
}

function PositionRanking({
  title,
  players,
}: {
  title: string
  players: MomentumPlayer[]
}) {
  return (
    <section className='min-w-0 overflow-hidden rounded-lg border bg-card'>
      <h3 className='px-4 py-3 text-xl font-semibold'>{title}</h3>
      {players.length ? (
        <ol aria-label={title} className='divide-y border-t'>
          {players.map((player, index) => (
            <li
              key={player.id}
              className='grid grid-cols-[auto_1fr_auto] items-center gap-x-3 px-4 py-4 first:bg-emerald-50 sm:gap-x-6 sm:px-7 dark:first:bg-emerald-950/40'
            >
              <span
                aria-hidden='true'
                className='text-xl font-medium text-muted-foreground tabular-nums'
              >
                {index + 1}
              </span>
              <div className='min-w-0'>
                <p className='text-xl font-bold tracking-tight wrap-break-word sm:text-2xl'>
                  {player.name}
                </p>
                <p className='text-sm text-muted-foreground'>
                  {player.club} ·{' '}
                  {player.minutes_per_fixture.toLocaleString('en-GB', {
                    maximumFractionDigits: 1,
                  })}{' '}
                  min/fixture
                </p>
              </div>
              <div className='text-right tabular-nums'>
                <p className='text-3xl font-bold tracking-tight sm:text-4xl'>
                  {signedPoints.format(player.momentum)}
                </p>
                <p className='text-sm text-muted-foreground'>
                  <span className='sr-only'>Previous average </span>
                  {player.previous_ppm.toFixed(1)}
                  <span aria-hidden='true'> → </span>
                  <span className='sr-only'> to recent average </span>
                  {player.recent_ppm.toFixed(1)}
                </p>
              </div>
            </li>
          ))}
        </ol>
      ) : (
        <p className='border-t p-4 text-sm text-muted-foreground'>
          No qualifying players.
        </p>
      )}
    </section>
  )
}

function PlayerMomentum() {
  const query = useQuery({
    queryKey: ['player-momentum'],
    queryFn: ({ signal }) => fetchPlayerMomentum(signal),
    meta: { handleErrorLocally: true },
  })
  const report = query.data

  return (
    <section
      aria-labelledby='momentum-heading'
      className='overflow-hidden rounded-xl border bg-card'
    >
      <div className='space-y-2 p-5 sm:p-7'>
        <h2
          id='momentum-heading'
          className='text-3xl font-bold tracking-tight sm:text-4xl'
        >
          Player momentum
        </h2>
        <p>
          Top five in each position by change in FPL points per club fixture.
          Players must average at least 65 minutes per club fixture across both
          periods combined.
        </p>
        {report && (
          <p className='text-sm text-muted-foreground'>
            {report.season}
            {report.previous_range &&
              report.recent_range &&
              ` · GW${report.previous_range.join('–')} → GW${report.recent_range.join('–')}`}
          </p>
        )}
      </div>
      {query.isError ? (
        <div role='alert' className='flex items-center gap-3 border-t p-5'>
          Unable to load player momentum.
          <Button
            variant='outline'
            disabled={query.isFetching}
            onClick={() => void query.refetch()}
          >
            Retry
          </Button>
        </div>
      ) : query.isPending ? (
        <p role='status' className='border-t p-5'>
          Loading player momentum…
        </p>
      ) : !report?.recent_range ? (
        <p role='status' className='border-t p-5'>
          Rankings need ten consecutive completed gameweeks.
        </p>
      ) : !report.players.length ? (
        <p role='status' className='border-t p-5'>
          No players qualify across these two periods.
        </p>
      ) : (
        <div className='grid gap-4 bg-muted/30 p-4 xl:grid-cols-2'>
          {Object.entries(positionTitles).map(([position, title]) => (
            <PositionRanking
              key={position}
              title={title}
              players={report.players.filter(
                (player) => player.position === position
              )}
            />
          ))}
        </div>
      )}
    </section>
  )
}

export function Home() {
  return (
    <>
      <Header>
        <div className='ms-auto'>
          <ThemeSwitch />
        </div>
      </Header>
      <Main className='space-y-5'>
        <h1 className='text-2xl font-bold tracking-tight'>Home</h1>
        <PlayerMomentum />
      </Main>
    </>
  )
}
