import editionOne from '../results_editia_1.json'
import editionTwo from '../results_editia_2.json'
import editionThree from '../results_editia_3.json'
import editionFour from '../results_editia_4.json'
import editionFive from '../results_editia_5.json'

export const editions = [
  {
    ...editionOne,
    title: 'Cupa Alpha Darts',
    label: 'Ediția 1',
    short: 'E1',
    venue: 'Kub Social Club, Sibiu',
    cover: '/images/edition1/edition-1-podium.jpeg',
  },
  {
    ...editionTwo,
    title: 'Cupa Alpha Darts',
    label: 'Ediția 2',
    short: 'E2',
    venue: 'Silvana Caffe-Pub, Sibiu',
    cover: '/images/edition2/edition-2-podium.jpeg',
  },
  {
    ...editionThree,
    title: 'Cupa Alpha Darts',
    label: 'Ediția 3',
    short: 'E3',
    venue: 'Sibiu',
    cover: '/images/edition3/WhatsApp%20Image%202026-10-10%20at%2001.00.59.jpeg',
  },
  {
    ...editionFour,
    title: 'Cupa Alpha Darts',
    label: 'Ediția 4',
    short: 'E4',
    venue: 'Silvana Caffe-Pub, Sibiu',
    cover: '/images/edition4/Alpha%20Darts%20Sibiu%20Award%20Ceremony.png',
  },
  {
    ...editionFive,
    title: 'Cupa Alpha Darts',
    label: 'Ediția 5',
    short: 'E5',
    venue: 'Silvana Caffe-Pub, Sibiu',
    cover: '/images/edition5/Premiere.jpeg',
  },
]

export const latestEdition = editions.at(-1)

export const POINT_SCALE = [
  { label: '1', points: 100 },
  { label: '2', points: 80 },
  { label: '3', points: 70 },
  { label: '4', points: 60 },
  { label: '5–8', points: 45 },
  { label: '9–16', points: 30 },
  { label: '17–32', points: 20 },
  { label: '33+', points: 10 },
]

export const placePoints = (place) => {
  if (place == null) return 10
  if (place === 1) return 100
  if (place === 2) return 80
  if (place === 3) return 70
  if (place === 4) return 60
  if (place <= 8) return 45
  if (place <= 16) return 30
  if (place <= 32) return 20
  return 10
}

export const scorePlayer = (player) => {
  const placement = placePoints(player.rank_final)
  const oneEighties = player.score_180s * 10
  const finish = player.high_finish >= 100 ? player.high_finish / 10 : 0
  const average = player.three_darts_average / 10
  const bonus = oneEighties + finish + average
  return { ...player, placement, oneEighties, finish, average, bonus, points: placement + bonus }
}

export const keyOf = (name = '') => name.trim().toLocaleLowerCase('ro-RO')
export const initials = (name = '') => name.split(' ').filter(Boolean).map((part) => part[0]).join('').slice(0, 2)

export const editionResults = (edition) =>
  edition.results
    .map(scorePlayer)
    .sort((a, b) => (a.rank_final ?? Infinity) - (b.rank_final ?? Infinity) || b.points - a.points)

const buildStandings = (subset) => {
  const players = new Map()
  subset.forEach((edition) => {
    edition.results.map(scorePlayer).forEach((result) => {
      const key = keyOf(result.name)
      const current = players.get(key) ?? {
        key,
        name: result.name,
        points: 0,
        placement: 0,
        bonus: 0,
        tournaments: 0,
        oneEighties: 0,
        averageSum: 0,
        wins: 0,
        podiums: 0,
        bestPlace: Infinity,
        highFinish: 0,
        byEdition: {},
      }
      current.points += result.points
      current.placement += result.placement
      current.bonus += result.bonus
      current.tournaments += 1
      current.oneEighties += result.score_180s
      current.averageSum += result.three_darts_average
      current.wins += result.rank_final === 1 ? 1 : 0
      current.podiums += result.rank_final != null && result.rank_final <= 3 ? 1 : 0
      current.bestPlace = Math.min(current.bestPlace, result.rank_final ?? Infinity)
      current.highFinish = Math.max(current.highFinish, result.high_finish)
      current.byEdition[edition.edition] = result
      players.set(key, current)
    })
  })
  return [...players.values()]
    .map((player) => ({ ...player, average: player.averageSum / player.tournaments }))
    .sort((a, b) => b.points - a.points || b.average - a.average)
    .map((player, index) => ({ ...player, rank: index + 1 }))
}

const previousRanks = new Map(buildStandings(editions.slice(0, -1)).map((player) => [player.key, player.rank]))

export const standings = buildStandings(editions).map((player, index, all) => {
  const previous = previousRanks.get(player.key)
  return {
    ...player,
    previousRank: previous ?? null,
    movement: previous == null ? null : previous - player.rank,
    gap: all[0].points - player.points,
  }
})

export const standingOf = (name) => standings.find((player) => player.key === keyOf(name))

const isRealPlayer = (player) => Boolean(player?.id && player?.name)
export const isPlayedMatch = (match) => isRealPlayer(match.player1) && isRealPlayer(match.player2)

export const bracketsOf = (edition) => ({
  winners: edition.brackets?.winners ?? edition.brackets?.winners_bracket ?? [],
  losers: edition.brackets?.losers ?? edition.brackets?.losers_bracket ?? [],
})

export const playerMatches = (name) => {
  const key = keyOf(name)
  return editions.flatMap((edition) => {
    const { winners, losers } = bracketsOf(edition)
    return [...winners.map((m) => ({ ...m, side: 'W' })), ...losers.map((m) => ({ ...m, side: 'L' }))]
      .filter(isPlayedMatch)
      .filter((match) => keyOf(match.player1.name) === key || keyOf(match.player2.name) === key)
      .map((match) => {
        const own = keyOf(match.player1.name) === key ? match.player1 : match.player2
        const opponent = own === match.player1 ? match.player2 : match.player1
        return { edition, ...match, own, opponent, won: own.is_winner === true }
      })
  })
}

export const seasonStats = (() => {
  const all = editions.flatMap((edition) => edition.results.map((result) => ({ ...result, edition })))
  const bestAverage = all.reduce((best, result) => (result.three_darts_average > best.three_darts_average ? result : best))
  const bestFinish = all.reduce((best, result) => (result.high_finish > best.high_finish ? result : best))
  return {
    players: standings.length,
    oneEighties: all.reduce((sum, result) => sum + result.score_180s, 0),
    bestAverage,
    bestFinish,
  }
})()

export const formatNumber = (value, digits = 1) =>
  new Intl.NumberFormat('ro-RO', { minimumFractionDigits: digits, maximumFractionDigits: digits }).format(value)

export const formatDate = (date) =>
  new Intl.DateTimeFormat('ro-RO', { day: 'numeric', month: 'long', year: 'numeric' }).format(new Date(`${date}T12:00:00`))

export const formatShortDate = (date) =>
  new Intl.DateTimeFormat('ro-RO', { day: 'numeric', month: 'short' }).format(new Date(`${date}T12:00:00`))
