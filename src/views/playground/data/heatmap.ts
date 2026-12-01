export const startDate = '2025-12-01'
export const endDate = '2026-11-30'

const dayMilliseconds = 86_400_000
const start = Date.parse(startDate)
const days = (Date.parse(endDate) - start) / dayMilliseconds + 1

export const counts: Readonly<Record<string, number>> = Object.fromEntries(
  Array.from({ length: days }, (_, index) => {
    const date = new Date(start + index * dayMilliseconds).toISOString().slice(0, 10)
    const activity = (index * 11 + (index % 47) ** 2) % 29
    const count = activity < 12 ? 0 : activity - 11

    return [date, count]
  }),
)
