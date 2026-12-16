import { useEffect, useMemo, useState } from 'react'
import {
  ArrowDown,
  ArrowLeft,
  ArrowRight,
  ArrowUp,
  ChevronDown,
  ExternalLink,
  MapPin,
  Minus,
  Search,
  Trophy,
} from 'lucide-react'
import {
  POINT_SCALE,
  bracketsOf,
  editionResults,
  editions,
  formatDate,
  formatNumber,
  formatShortDate,
  initials,
  isPlayedMatch,
  keyOf,
  latestEdition,
  playerMatches,
  seasonStats,
  standingOf,
  standings,
} from './data.js'

/* ---------- routing ---------- */

const parseHash = () => {
  const hash = decodeURIComponent(window.location.hash.slice(1))
  if (hash.startsWith('jucator=')) return { view: 'player', player: hash.slice(8) }
  if (hash.startsWith('editia-')) return { view: 'edition', edition: Number(hash.slice(7)) || latestEdition.edition }
  if (hash === 'editii') return { view: 'edition', edition: latestEdition.edition }
  if (hash === 'regulament') return { view: 'rules' }
  return { view: 'home', anchor: hash }
}

const playerHref = (name) => `#jucator=${encodeURIComponent(name)}`

/* ---------- small pieces ---------- */

function PlayerLink({ name, className = '' }) {
  return <a className={`player-link ${className}`} href={playerHref(name)} onClick={(event) => event.stopPropagation()}>{name}</a>
}

function Avatar({ name, size = 'md', place }) {
  return <span className={`avatar avatar-${size} ${place && place <= 3 ? `avatar-p${place}` : ''}`} aria-hidden="true">{initials(name)}</span>
}

function Movement({ value }) {
  if (value == null) return <span className="move move-new" title="Nou în clasament după ultima ediție">nou</span>
  if (value === 0) return <span className="move move-same" title="Aceeași poziție ca după ediția anterioară"><Minus size={12} /></span>
  const up = value > 0
  const count = Math.abs(value)
  return (
    <span className={`move ${up ? 'move-up' : 'move-down'}`} title={`${up ? 'Urcă' : 'Coboară'} ${count} ${count === 1 ? 'loc' : 'locuri'} față de ediția anterioară`}>
      {up ? <ArrowUp size={12} /> : <ArrowDown size={12} />}{count}
    </span>
  )
}

function PlaceBadge({ place }) {
  return <span className={`place place-${place != null && place <= 3 ? place : 'n'}`}>{place ?? '—'}</span>
}

function PointsBar({ placement, bonus, max }) {
  return (
    <span className="points-bar" title={`Loc: ${formatNumber(placement)} · Bonusuri: ${formatNumber(bonus)}`}>
      <span className="seg seg-place" style={{ width: `${(placement / max) * 100}%` }} />
      <span className="seg seg-bonus" style={{ width: `${(bonus / max) * 100}%` }} />
    </span>
  )
}

function Legend() {
  return (
    <div className="legend">
      <span><i className="swatch swatch-place" /> Puncte din loc</span>
      <span><i className="swatch swatch-bonus" /> Bonusuri (180, finish 100+, medie)</span>
    </div>
  )
}

function Breakdown({ result }) {
  return (
    <div className="breakdown">
      <div><span>Locul {result.rank_final ?? '—'}</span><b>{formatNumber(result.placement)}</b></div>
      <div><span>{result.score_180s} × 180</span><b>+{formatNumber(result.oneEighties)}</b></div>
      <div><span>Finish {result.high_finish || '—'}{result.high_finish && result.high_finish < 100 ? ' (sub 100)' : ''}</span><b>+{formatNumber(result.finish)}</b></div>
      <div><span>Medie {formatNumber(result.three_darts_average, 2)}</span><b>+{formatNumber(result.average)}</b></div>
      <div className="breakdown-total"><span>Total</span><b>{formatNumber(result.points)}</b></div>
    </div>
  )
}

/* ---------- layout ---------- */

function Header({ route }) {
  const [open, setOpen] = useState(false)
  const links = [
    { href: '#clasament', label: 'Clasament', active: route.view === 'home' || route.view === 'player' },
    { href: `#editia-${latestEdition.edition}`, label: 'Ediții', active: route.view === 'edition' },
    { href: '#regulament', label: 'Regulament', active: route.view === 'rules' },
  ]
  return (
    <header className="header">
      <div className="container header-inner">
        <a className="brand" href="#acasa" aria-label="Alpha Darts Sibiu — acasă">
          <img src="/images/alpha-darts-sibiu.png" alt="" />
          <span><strong>Alpha Darts</strong><small>Liga Sibiu · 2026</small></span>
        </a>
        <nav className={open ? 'nav nav-open' : 'nav'} onClick={() => setOpen(false)}>
          {links.map((link) => <a key={link.label} href={link.href} className={link.active ? 'active' : ''}>{link.label}</a>)}
        </nav>
        <button className="menu-button" type="button" onClick={() => setOpen((value) => !value)} aria-expanded={open} aria-label="Meniu">
          <span /><span />
        </button>
      </div>
    </header>
  )
}

const partners = [
  { name: 'Silvana Caffe-Pub', logo: 'silvana.png', height: 30, href: 'https://www.facebook.com/profile.php?id=100057303765565' },
  { name: 'Private Society Events', logo: 'private-society-events.png', height: 60, href: 'https://www.facebook.com/profile.php?id=61567108509858' },
  { name: 'Crama Oprișor', logo: 'crama-oprisor.png', height: 54 },
  { name: 'Farel DSL', logo: 'farel-dsl.png', height: 22 },
  { name: "Lay's", logo: 'lays.png', height: 38 },
]

function Partners() {
  return (
    <section className="container partners" aria-labelledby="partners-title">
      <h2 id="partners-title">Parteneri</h2>
      <ul>
        {partners.map(({ name, logo, height, href }) => {
          const image = <img src={`/images/parteneri/${logo}`} alt={name} style={{ height }} />
          return <li key={name}>{href ? <a href={href} target="_blank" rel="noreferrer">{image}</a> : image}</li>
        })}
      </ul>
    </section>
  )
}

function Footer() {
  return (
    <footer className="footer">
      <div className="container footer-inner">
        <div className="footer-brand">
          <img src="/images/alpha-darts-sibiu.png" alt="Alpha Darts Sibiu" />
          <div><strong>Alpha Darts Sibiu</strong><span>Liga 2026 · rezultate oficiale</span></div>
        </div>
        <div className="footer-venue">
          <MapPin size={16} />
          <div>
            <strong>Silvana Caffe-Pub</strong>
            <span>Complex Cedonia, Sibiu. Mulțumim partenerilor pentru infrastructura și echipamentele de joc.</span>
            <div className="footer-links">
              <a href="https://www.facebook.com/profile.php?id=100057303765565" target="_blank" rel="noreferrer">Silvana Caffe-Pub <ExternalLink size={12} /></a>
              <a href="https://www.facebook.com/profile.php?id=61567108509858" target="_blank" rel="noreferrer">Private Society Events <ExternalLink size={12} /></a>
            </div>
          </div>
        </div>
      </div>
      <Partners />
    </footer>
  )
}

/* ---------- home ---------- */

function SeasonOverview() {
  const leader = standings[0]
  const second = standings[1]
  const podium = editionResults(latestEdition).slice(0, 3)
  return (
    <section className="overview container">
      <div className="overview-main">
        <p className="kicker">Sezonul 2026 · după {latestEdition.label}</p>
        <h1>Liga Alpha Darts Sibiu</h1>
        <p className="lede">Clasamentul general adună punctele din fiecare ediție: locul final plus bonusuri pentru 180, finish-uri de 100+ și medie.</p>

        <div className="leader-card">
          <Avatar name={leader.name} size="lg" place={1} />
          <div className="leader-copy">
            <span className="label">Lider în clasament</span>
            <PlayerLink name={leader.name} className="leader-name" />
            <span className="muted">{leader.tournaments} ediții · {leader.wins} {leader.wins === 1 ? 'titlu' : 'titluri'} · medie {formatNumber(leader.average, 2)}</span>
          </div>
          <div className="leader-points">
            <strong>{formatNumber(leader.points)}</strong>
            <span>+{formatNumber(leader.points - second.points)} față de locul 2</span>
          </div>
        </div>

        <div className="kpis">
          <div><strong>{editions.length}</strong><span>ediții jucate</span></div>
          <div><strong>{seasonStats.players}</strong><span>jucători</span></div>
          <div><strong>{seasonStats.oneEighties}</strong><span>aruncări de 180</span></div>
          <div><strong>{formatNumber(seasonStats.bestAverage.three_darts_average, 2)}</strong><span>cea mai bună medie · {seasonStats.bestAverage.name}, {seasonStats.bestAverage.edition.short}</span></div>
        </div>
      </div>

      <a className="latest-card" href={`#editia-${latestEdition.edition}`}>
        <div className="latest-image"><img src={latestEdition.cover} alt={`Podiumul ${latestEdition.label}`} /></div>
        <div className="latest-body">
          <span className="label">Ultima ediție · {formatDate(latestEdition.date)}</span>
          <h2>{latestEdition.title} · {latestEdition.label}</h2>
          <p className="muted with-icon"><MapPin size={13} /> {latestEdition.venue}</p>
          <ol className="mini-podium">
            {podium.map((player) => (
              <li key={player.name}><PlaceBadge place={player.rank_final} /><span>{player.name}</span><b>{formatNumber(player.points)} pct</b></li>
            ))}
          </ol>
          <span className="text-link">Rezultate și bracket <ArrowRight size={14} /></span>
        </div>
      </a>
    </section>
  )
}

function StandingsTable() {
  const [query, setQuery] = useState('')
  const [showAll, setShowAll] = useState(false)
  const [expanded, setExpanded] = useState(null)
  const max = standings[0].points
  const filtered = standings.filter((player) => keyOf(player.name).includes(keyOf(query)))
  const visible = query || showAll ? filtered : filtered.slice(0, 16)

  return (
    <section id="clasament" className="container section">
      <div className="section-head">
        <div>
          <p className="kicker">Clasament general</p>
          <h2>Cine conduce sezonul</h2>
        </div>
        <label className="search">
          <Search size={16} />
          <input value={query} onChange={(event) => setQuery(event.target.value)} placeholder="Caută jucător" aria-label="Caută jucător" />
        </label>
      </div>
      <Legend />

      <div className="table standings" role="table" aria-label="Clasament general" style={{ "--eds": editions.length }}>
        <div className="tr th" role="row">
          <span role="columnheader">#</span>
          <span role="columnheader">Jucător</span>
          {editions.map((edition) => <span role="columnheader" className="col-ed num" key={edition.edition} title={`${edition.label} · ${formatDate(edition.date)}`}>{edition.short}</span>)}
          <span role="columnheader" className="col-bar">Compoziție</span>
          <span role="columnheader" className="num">Puncte</span>
          <span role="columnheader" className="num col-gap">Dif.</span>
          <span aria-hidden="true" />
        </div>
        {visible.map((player) => {
          const isOpen = expanded === player.key
          return (
            <div className={`row-group ${isOpen ? 'open' : ''}`} key={player.key}>
              <div className="tr clickable" role="row" onClick={() => setExpanded(isOpen ? null : player.key)} aria-expanded={isOpen}>
                <span className="rank-cell"><b>{player.rank}</b><Movement value={player.movement} /></span>
                <span className="name-cell">
                  <Avatar name={player.name} place={player.rank} />
                  <span className="name-stack">
                    <PlayerLink name={player.name} />
                    <small>{player.tournaments}/{editions.length} ediții · medie {formatNumber(player.average, 2)}{player.oneEighties ? ` · ${player.oneEighties}×180` : ''}</small>
                  </span>
                </span>
                {editions.map((edition) => {
                  const result = player.byEdition[edition.edition]
                  return (
                    <span className="col-ed ed-cell num" key={edition.edition}>
                      {result ? <><b>{formatNumber(result.points, 0)}</b><small className={result.rank_final <= 3 ? `podium-${result.rank_final}` : ''}>loc {result.rank_final}</small></> : <em>—</em>}
                    </span>
                  )
                })}
                <span className="col-bar"><PointsBar placement={player.placement} bonus={player.bonus} max={max} /></span>
                <strong className="num total">{formatNumber(player.points)}</strong>
                <span className="num col-gap muted">{player.gap ? `−${formatNumber(player.gap)}` : '—'}</span>
                <span className="chev"><ChevronDown size={16} /></span>
              </div>
              {isOpen && (
                <div className="row-detail">
                  <div className="detail-grid">
                    {editions.map((edition) => {
                      const result = player.byEdition[edition.edition]
                      return (
                        <div className="detail-card" key={edition.edition}>
                          <span className="label">{edition.label} · {formatShortDate(edition.date)}</span>
                          {result ? <Breakdown result={result} /> : <p className="muted">Nu a participat</p>}
                        </div>
                      )
                    })}
                  </div>
                  <a className="text-link" href={playerHref(player.name)}>Fișa completă a jucătorului <ArrowRight size={14} /></a>
                </div>
              )}
            </div>
          )
        })}
        {!visible.length && <p className="empty">Niciun jucător nu se potrivește căutării.</p>}
      </div>
      {!query && filtered.length > 16 && (
        <button className="button-secondary" type="button" onClick={() => setShowAll((value) => !value)}>
          {showAll ? 'Arată doar primii 16' : `Arată toți cei ${filtered.length} jucători`}
        </button>
      )}
      <p className="footnote">Săgețile arată mișcarea față de clasamentul de după {editions.at(-2)?.label}. Apasă pe un rând ca să vezi cum s-au strâns punctele.</p>
    </section>
  )
}

/* ---------- edition ---------- */

function Bracket({ matches }) {
  const rounds = useMemo(() => {
    const byRound = new Map()
    matches.filter(isPlayedMatch).forEach((match) => {
      const round = byRound.get(match.round_index) ?? { name: match.round_name, matches: [] }
      round.matches.push(match)
      byRound.set(match.round_index, round)
    })
    return [...byRound.entries()].sort((a, b) => a[0] - b[0]).map(([, round]) => round)
  }, [matches])

  if (!rounds.length) return <p className="empty">Nu există meciuri înregistrate pentru acest bracket.</p>

  return (
    <>
      <p className="footnote">Sunt afișate doar meciurile jucate; bye-urile sunt ascunse. Derulează orizontal pentru rundele următoare.</p>
      <div className="bracket" tabIndex={0} aria-label="Bracket">
        {rounds.map((round) => (
          <div className="round" key={round.name}>
            <h4>{round.name}<small>{round.matches.length} {round.matches.length === 1 ? 'meci' : 'meciuri'}</small></h4>
            <div className="round-matches">
              {round.matches.map((match) => (
                <div className="match" key={match.match_id}>
                  {[match.player1, match.player2].map((player) => (
                    <div className={`match-side ${player.is_winner ? 'winner' : ''}`} key={player.id}>
                      <PlayerLink name={player.name} />
                      <span className="match-avg">{player.avg == null ? '' : formatNumber(player.avg, 2)}</span>
                      <b>{player.score ?? '—'}</b>
                    </div>
                  ))}
                </div>
              ))}
            </div>
          </div>
        ))}
      </div>
    </>
  )
}

function ResultsTable({ rows, firstColumn, label }) {
  return (
    <div className="table edition-table" role="table" aria-label={label}>
      <div className="tr th" role="row">
        <span>Loc</span><span>{firstColumn}</span><span className="num">Pct. loc</span><span className="num">180</span><span className="num">Finish</span><span className="num">Medie</span><span className="num">Total</span>
      </div>
      {rows.map(({ key, result, title, subtitle }) => (
        <div className="tr" role="row" key={key}>
          <span><PlaceBadge place={result.rank_final} /></span>
          <span className="name-cell"><span className="name-stack">{title}<small>{subtitle}</small></span></span>
          <span className="num">{formatNumber(result.placement, 0)}</span>
          <span className={`num ${result.score_180s ? 'hot' : 'muted'}`}>{result.score_180s ? <>{result.score_180s}<small> +{result.oneEighties}</small></> : '—'}</span>
          <span className={`num ${result.finish ? 'hot' : 'muted'}`}>{result.high_finish || '—'}{result.finish ? <small> +{formatNumber(result.finish)}</small> : null}</span>
          <span className="num">{formatNumber(result.three_darts_average, 2)}</span>
          <strong className="num total">{formatNumber(result.points)}</strong>
        </div>
      ))}
    </div>
  )
}

function EditionPage({ editionNumber }) {
  const edition = editions.find((item) => item.edition === editionNumber) ?? latestEdition
  const results = useMemo(() => editionResults(edition), [edition])
  const [tab, setTab] = useState('results')
  const { winners, losers } = bracketsOf(edition)
  const podium = [results[1], results[0], results[2]].filter(Boolean)
  const playedMatches = [...winners, ...losers].filter(isPlayedMatch).length
  const bestAverage = results.reduce((best, player) => (player.three_darts_average > best.three_darts_average ? player : best))
  const bestFinish = results.reduce((best, player) => (player.high_finish > best.high_finish ? player : best))

  return (
    <main className="container page">
      <div className="edition-tabs" role="tablist" aria-label="Alege ediția">
        {editions.map((item) => (
          <a key={item.edition} href={`#editia-${item.edition}`} role="tab" aria-selected={item.edition === edition.edition} className={item.edition === edition.edition ? 'active' : ''}>
            <b>{item.label}</b><small>{formatShortDate(item.date)}</small>
          </a>
        ))}
      </div>

      <section className="edition-hero">
        <div className="edition-photo"><img src={edition.cover} alt={`Podiumul ${edition.label}`} /></div>
        <div className="edition-info">
          <p className="kicker">{edition.label} · {formatDate(edition.date)}</p>
          <h1>{edition.title}</h1>
          <p className="muted with-icon"><MapPin size={14} /> {edition.venue}</p>
          <div className="podium">
            {podium.map((player) => (
              <a className={`podium-step step-${player.rank_final}`} key={player.name} href={playerHref(player.name)}>
                <Avatar name={player.name} size="lg" place={player.rank_final} />
                <span className="podium-place">{player.rank_final === 1 ? <Trophy size={13} /> : null}Locul {player.rank_final}</span>
                <strong>{player.name}</strong>
                <small>{formatNumber(player.points)} pct</small>
              </a>
            ))}
          </div>
          {edition['full-results-url'] && (
            <a className="text-link" href={edition['full-results-url']} target="_blank" rel="noreferrer">Rezultatele complete pe N01 <ExternalLink size={13} /></a>
          )}
        </div>
      </section>

      <div className="kpis kpis-row">
        <div><strong>{results.length}</strong><span>participanți</span></div>
        <div><strong>{playedMatches}</strong><span>meciuri jucate</span></div>
        <div><strong>{results.reduce((sum, player) => sum + player.score_180s, 0)}</strong><span>aruncări de 180</span></div>
        <div><strong>{formatNumber(bestAverage.three_darts_average, 2)}</strong><span>cea mai bună medie · {bestAverage.name}</span></div>
        <div><strong>{bestFinish.high_finish}</strong><span>high finish · {bestFinish.name}</span></div>
      </div>

      <div className="segmented" role="tablist">
        {[['results', 'Clasament final'], ['winners', 'Winners bracket'], ['losers', 'Losers bracket']].map(([value, label]) => (
          <button key={value} type="button" role="tab" aria-selected={tab === value} className={tab === value ? 'active' : ''} onClick={() => setTab(value)}>{label}</button>
        ))}
      </div>

      {tab === 'results' && (
        <ResultsTable
          label={`Clasament final ${edition.label}`}
          firstColumn="Jucător"
          rows={results.map((result) => ({
            key: result.name,
            result,
            title: <PlayerLink name={result.name} />,
            subtitle: `${result.matches_won}/${result.matches_played} meciuri câștigate`,
          }))}
        />
      )}
      {tab === 'winners' && <Bracket matches={winners} />}
      {tab === 'losers' && <Bracket matches={losers} />}
    </main>
  )
}

/* ---------- player charts ---------- */

const CHART = { w: 440, h: 220, top: 28, right: 16, bottom: 30, left: 40 }

function useTooltip() {
  const [tip, setTip] = useState(null)
  const show = (event, content) => {
    const box = event.currentTarget.closest('.chart').getBoundingClientRect()
    setTip({ x: event.clientX - box.left, y: event.clientY - box.top, flip: event.clientX - box.left > box.width * 0.6, content })
  }
  return [tip, show, () => setTip(null)]
}

function Tooltip({ tip }) {
  if (!tip) return null
  return <div className={`tooltip ${tip.flip ? 'flip' : ''}`} style={{ left: tip.x, top: tip.y }}>{tip.content}</div>
}

function AverageChart({ player }) {
  const [tip, show, hide] = useTooltip()
  const points = editions.map((edition, index) => ({ edition, index, result: player.byEdition[edition.edition] }))
  const values = points.filter((point) => point.result).map((point) => point.result.three_darts_average)
  const lo = Math.max(0, Math.floor((Math.min(...values) - 5) / 10) * 10)
  const hi = Math.ceil((Math.max(...values) + 5) / 10) * 10
  const innerW = CHART.w - CHART.left - CHART.right
  const innerH = CHART.h - CHART.top - CHART.bottom
  const x = (index) => CHART.left + 24 + (index / Math.max(editions.length - 1, 1)) * (innerW - 48)
  const y = (value) => CHART.top + innerH - ((value - lo) / (hi - lo)) * innerH
  const ticks = Array.from({ length: (hi - lo) / 10 + 1 }, (_, i) => lo + i * 10)

  const segments = []
  let current = []
  points.forEach((point) => {
    if (point.result) current.push(point)
    else if (current.length) { segments.push(current); current = [] }
  })
  if (current.length) segments.push(current)

  return (
    <div className="chart" onMouseLeave={hide}>
      <svg viewBox={`0 0 ${CHART.w} ${CHART.h}`} role="img" aria-label="Media 3 darts pe ediții">
        {ticks.map((tick) => (
          <g key={tick}>
            <line className="grid" x1={CHART.left} x2={CHART.w - CHART.right} y1={y(tick)} y2={y(tick)} />
            <text className="axis" x={CHART.left - 8} y={y(tick) + 4} textAnchor="end">{tick}</text>
          </g>
        ))}
        {points.map((point) => <text key={point.edition.edition} className="axis" x={x(point.index)} y={CHART.h - 8} textAnchor="middle">{point.edition.short}</text>)}
        {segments.map((segment) => (
          <polyline key={segment[0].index} className="line" points={segment.map((p) => `${x(p.index)},${y(p.result.three_darts_average)}`).join(' ')} />
        ))}
        {points.filter((point) => point.result).map((point) => (
          <g key={point.edition.edition}>
            <circle className="dot" cx={x(point.index)} cy={y(point.result.three_darts_average)} r="5" />
            <text className="value" x={x(point.index)} y={y(point.result.three_darts_average) - 12} textAnchor="middle">{formatNumber(point.result.three_darts_average, 1)}</text>
            <circle
              className="hit" cx={x(point.index)} cy={y(point.result.three_darts_average)} r="20"
              onMouseMove={(event) => show(event, <><b>{point.edition.label}</b><span>Medie 3 darts: {formatNumber(point.result.three_darts_average, 2)}</span><span>Media primelor 9: {formatNumber(point.result.first_9_average, 2)}</span></>)}
            />
          </g>
        ))}
        {points.filter((point) => !point.result).map((point) => (
          <text key={point.edition.edition} className="axis faint" x={x(point.index)} y={CHART.top + innerH - 6} textAnchor="middle">absent</text>
        ))}
      </svg>
      <Tooltip tip={tip} />
    </div>
  )
}

function PointsChart({ player }) {
  const [tip, show, hide] = useTooltip()
  const max = Math.max(...Object.values(player.byEdition).map((result) => result.points))
  const hi = Math.ceil(max / 25) * 25
  const innerW = CHART.w - CHART.left - CHART.right
  const innerH = CHART.h - CHART.top - CHART.bottom
  const slot = innerW / editions.length
  const barW = Math.min(44, slot * 0.5)
  const scale = (value) => (value / hi) * innerH
  const base = CHART.top + innerH
  const ticks = Array.from({ length: hi / 25 + 1 }, (_, i) => i * 25)

  return (
    <div className="chart" onMouseLeave={hide}>
      <svg viewBox={`0 0 ${CHART.w} ${CHART.h}`} role="img" aria-label="Puncte pe ediții, împărțite în puncte din loc și bonusuri">
        {ticks.map((tick) => (
          <g key={tick}>
            <line className={tick === 0 ? 'baseline' : 'grid'} x1={CHART.left} x2={CHART.w - CHART.right} y1={base - scale(tick)} y2={base - scale(tick)} />
            <text className="axis" x={CHART.left - 8} y={base - scale(tick) + 4} textAnchor="end">{tick}</text>
          </g>
        ))}
        {editions.map((edition, index) => {
          const result = player.byEdition[edition.edition]
          const cx = CHART.left + slot * index + slot / 2
          const x0 = cx - barW / 2
          if (!result) {
            return (
              <g key={edition.edition}>
                <text className="axis" x={cx} y={CHART.h - 8} textAnchor="middle">{edition.short}</text>
                <text className="axis faint" x={cx} y={base - 6} textAnchor="middle">absent</text>
              </g>
            )
          }
          const placeH = scale(result.placement)
          const bonusH = Math.max(scale(result.bonus) - 2, 0)
          const bonusTop = base - placeH - 2 - bonusH
          const r = Math.min(4, bonusH)
          return (
            <g key={edition.edition}>
              <rect className="bar-place" x={x0} y={base - placeH} width={barW} height={placeH} />
              <path className="bar-bonus" d={`M${x0},${bonusTop + bonusH} V${bonusTop + r} Q${x0},${bonusTop} ${x0 + r},${bonusTop} H${x0 + barW - r} Q${x0 + barW},${bonusTop} ${x0 + barW},${bonusTop + r} V${bonusTop + bonusH} Z`} />
              <text className="value" x={cx} y={bonusTop - 7} textAnchor="middle">{formatNumber(result.points)}</text>
              <text className="axis" x={cx} y={CHART.h - 8} textAnchor="middle">{edition.short}</text>
              <rect
                className="hit" x={cx - slot / 2} y={CHART.top - 20} width={slot} height={innerH + 20}
                onMouseMove={(event) => show(event, <><b>{edition.label} · locul {result.rank_final}</b><span><i className="swatch swatch-place" />Loc: {formatNumber(result.placement)}</span><span><i className="swatch swatch-bonus" />Bonusuri: {formatNumber(result.bonus)}</span><span>Total: {formatNumber(result.points)}</span></>)}
              />
            </g>
          )
        })}
      </svg>
      <Tooltip tip={tip} />
    </div>
  )
}

/* ---------- player ---------- */

function PlayerPage({ name }) {
  const standing = standingOf(name)
  if (!standing) {
    return (
      <main className="container page">
        <a className="back" href="#clasament"><ArrowLeft size={16} /> Clasament general</a>
        <p className="empty">Jucătorul „{name}” nu a fost găsit.</p>
      </main>
    )
  }

  const matches = playerMatches(standing.name)
  const wins = matches.filter((match) => match.won).length
  const losses = matches.length - wins
  const averages = matches.map((match) => match.own.avg).filter((value) => value != null)
  const bestMatchAvg = averages.length ? Math.max(...averages) : null
  const h2h = [...matches.reduce((map, match) => {
    const key = keyOf(match.opponent.name)
    const row = map.get(key) ?? { name: match.opponent.name, wins: 0, losses: 0, legsFor: 0, legsAgainst: 0 }
    row.wins += match.won ? 1 : 0
    row.losses += match.won ? 0 : 1
    row.legsFor += match.own.score ?? 0
    row.legsAgainst += match.opponent.score ?? 0
    map.set(key, row)
    return map
  }, new Map()).values()].sort((a, b) => b.wins + b.losses - (a.wins + a.losses) || b.wins - a.wins)

  // match_no follows play order within a bracket; the grand final has none, so it goes last
  const order = (match) => match.match_no ?? 999
  const grouped = editions
    .slice()
    .reverse()
    .map((edition) => ({
      edition,
      matches: matches
        .filter((match) => match.edition.edition === edition.edition)
        .sort((a, b) => b.round_index + (b.side === 'L' ? 0.5 : 0) - (a.round_index + (a.side === 'L' ? 0.5 : 0)) || order(b) - order(a)),
    }))
    .filter((group) => group.matches.length)

  return (
    <main className="container page">
      <a className="back" href="#clasament"><ArrowLeft size={16} /> Clasament general</a>

      <section className="player-head">
        <Avatar name={standing.name} size="xl" place={standing.rank} />
        <div className="player-title">
          <p className="kicker">Fișa jucătorului · Sezon 2026</p>
          <h1>{standing.name}</h1>
          <p className="muted">{standing.tournaments}/{editions.length} ediții · {standing.wins ? `${standing.wins} ${standing.wins === 1 ? 'titlu' : 'titluri'} · ` : ''}{standing.podiums} {standing.podiums === 1 ? 'podium' : 'podiumuri'} · cel mai bun loc: {Number.isFinite(standing.bestPlace) ? standing.bestPlace : '—'}</p>
        </div>
        <div className="player-rank">
          <span className="label">Loc în clasament</span>
          <strong>#{standing.rank} <Movement value={standing.movement} /></strong>
          <span>{formatNumber(standing.points)} puncte{standing.gap ? ` · −${formatNumber(standing.gap)} față de lider` : ''}</span>
        </div>
      </section>

      <section className="kpis kpis-row">
        <div><strong>{wins}–{losses}</strong><span>victorii – înfrângeri</span></div>
        <div><strong>{matches.length ? `${Math.round((wins / matches.length) * 100)}%` : '—'}</strong><span>meciuri câștigate</span></div>
        <div><strong>{formatNumber(standing.average, 2)}</strong><span>medie pe sezon</span></div>
        <div><strong>{bestMatchAvg == null ? '—' : formatNumber(bestMatchAvg, 2)}</strong><span>cea mai bună medie într-un meci</span></div>
        <div><strong>{standing.oneEighties}</strong><span>aruncări de 180</span></div>
        <div><strong>{standing.highFinish || '—'}</strong><span>high finish</span></div>
      </section>

      <section className="chart-grid">
        <article className="panel">
          <header><h3>Puncte pe ediții</h3><Legend /></header>
          <PointsChart player={standing} />
        </article>
        <article className="panel">
          <header><h3>Media 3 darts pe ediții</h3><p className="muted">Media din fiecare turneu</p></header>
          <AverageChart player={standing} />
        </article>
      </section>

      <section className="panel">
        <header><h3>Rezultate pe ediții</h3></header>
        <ResultsTable
          label="Rezultate pe ediții"
          firstColumn="Ediție"
          rows={editions.filter((edition) => standing.byEdition[edition.edition]).map((edition) => ({
            key: edition.edition,
            result: standing.byEdition[edition.edition],
            title: <a className="player-link" href={`#editia-${edition.edition}`}>{edition.label}</a>,
            subtitle: `${formatDate(edition.date)} · ${edition.venue}`,
          }))}
        />
      </section>

      <section className="two-col">
        <article className="panel">
          <header><h3>Head to head</h3><p className="muted">Meciuri jucate, fără bye-uri</p></header>
          <div className="table h2h-table" role="table">
            <div className="tr th" role="row"><span>Adversar</span><span className="num">V–Î</span><span className="num">Legs</span></div>
            {h2h.map((row) => (
              <div className="tr" role="row" key={row.name}>
                <span className="name-cell"><PlayerLink name={row.name} /></span>
                <span className="num"><span className={`record ${row.wins > row.losses ? 'pos' : row.wins < row.losses ? 'neg' : ''}`}>{row.wins}–{row.losses}</span></span>
                <span className="num muted">{row.legsFor}–{row.legsAgainst}</span>
              </div>
            ))}
            {!h2h.length && <p className="empty">Nu există meciuri înregistrate.</p>}
          </div>
        </article>

        <article className="panel">
          <header><h3>Istoric meciuri</h3><p className="muted">De la cea mai recentă ediție</p></header>
          <div className="history">
            {grouped.map((group) => (
              <div key={group.edition.edition}>
                <h4 className="history-edition">{group.edition.label} <small>{formatShortDate(group.edition.date)}</small></h4>
                {group.matches.map((match) => (
                  <div className="history-row" key={match.match_id}>
                    <span className={`result-pill ${match.won ? 'win' : 'loss'}`} title={match.won ? 'Victorie' : 'Înfrângere'}>{match.won ? 'V' : 'Î'}</span>
                    <span className="history-main">
                      <span>vs <PlayerLink name={match.opponent.name} /></span>
                      <small>{match.round_name}{match.own.avg != null ? ` · medie ${formatNumber(match.own.avg, 2)} vs ${match.opponent.avg == null ? '—' : formatNumber(match.opponent.avg, 2)}` : ''}</small>
                    </span>
                    <b className="num">{match.own.score ?? '—'}–{match.opponent.score ?? '—'}</b>
                  </div>
                ))}
              </div>
            ))}
            {!grouped.length && <p className="empty">Nu există meciuri înregistrate.</p>}
          </div>
        </article>
      </section>
    </main>
  )
}

/* ---------- rules ---------- */

function RulesPage() {
  const example = editionResults(latestEdition).slice(0, 2)
  return (
    <main className="container page rules">
      <p className="kicker">Regulament clasament</p>
      <h1>Cum se calculează punctele</h1>
      <p className="lede">Fiecare participare aduce puncte. Totalul unei ediții este suma dintre punctele pentru locul final și trei bonusuri care răsplătesc performanța la tablă. Absențele nu punctează.</p>

      <section className="rules-grid">
        <article className="panel">
          <header><h3>1. Puncte pentru locul final</h3></header>
          <div className="scale">
            {POINT_SCALE.map((step) => <div key={step.label}><span>Locul {step.label}</span><b>{step.points}</b></div>)}
          </div>
        </article>
        <article className="panel">
          <header><h3>2. Bonusuri</h3></header>
          <ul className="bonus-list">
            <li><b>+10</b><span>pentru fiecare <strong>180</strong> aruncat</span></li>
            <li><b>finish ÷ 10</b><span>pentru cel mai mare <strong>finish de 100+</strong> (ex. 120 → +12)</span></li>
            <li><b>medie ÷ 10</b><span>din <strong>media 3 darts</strong> a turneului (ex. 55,00 → +5,5)</span></li>
          </ul>
        </article>
      </section>

      <section className="panel">
        <header><h3>Exemplu: {latestEdition.label}</h3><p className="muted">Bonusurile pot răsturna ordinea: locul 2 poate lua mai multe puncte decât câștigătorul.</p></header>
        <div className="example-grid">
          {example.map((player) => (
            <div className="detail-card" key={player.name}>
              <span className="label">{player.name}</span>
              <Breakdown result={player} />
            </div>
          ))}
        </div>
      </section>
    </main>
  )
}

/* ---------- app ---------- */

export default function App() {
  const [route, setRoute] = useState(parseHash)
  useEffect(() => {
    const onHash = () => setRoute(parseHash())
    window.addEventListener('hashchange', onHash)
    return () => window.removeEventListener('hashchange', onHash)
  }, [])
  useEffect(() => {
    if (route.view === 'home' && route.anchor === 'clasament') document.getElementById('clasament')?.scrollIntoView()
    else window.scrollTo({ top: 0 })
  }, [route])

  return (
    <div className="app">
      <Header route={route} />
      {route.view === 'home' && <main><SeasonOverview /><StandingsTable /></main>}
      {route.view === 'edition' && <EditionPage key={route.edition} editionNumber={route.edition} />}
      {route.view === 'player' && <PlayerPage key={route.player} name={route.player} />}
      {route.view === 'rules' && <RulesPage />}
      <Footer />
    </div>
  )
}
