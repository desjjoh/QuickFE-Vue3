export const startDate = '2025-12-01'
export const endDate = '2026-11-30'

const dayMilliseconds = 86_400_000
const start = Date.parse(startDate)
const days = (Date.parse(endDate) - start) / dayMilliseconds + 1
const highCounts: Readonly<Record<string, number>> = {
  '2025-12-06': 21,
  '2025-12-19': 29,
  '2026-01-14': 25,
  '2026-02-04': 22,
  '2026-02-25': 34,
  '2026-03-17': 26,
  '2026-04-10': 23,
  '2026-05-06': 28,
  '2026-05-07': 36,
  '2026-06-23': 20,
  '2026-07-04': 33,
  '2026-07-19': 27,
  '2026-08-12': 31,
  '2026-09-03': 22,
  '2026-09-18': 37,
  '2026-10-21': 24,
  '2026-10-22': 32,
  '2026-11-09': 20,
  '2026-11-18': 24,
  '2026-11-28': 30,
}

export const counts: Readonly<Record<string, number>> = Object.fromEntries(
  Array.from({ length: days }, (_, index) => {
    const date = new Date(start + index * dayMilliseconds).toISOString().slice(0, 10)
    const activity = (index * 11 + (index % 47) ** 2) % 29
    const count = activity < 12 ? 0 : activity - 11

    return [date, highCounts[date] ?? count]
  }),
)
