import type { AuditAdministrationMetrics } from '@/library/models/audit'

const firstRecordedDate = '2026-09-08'
const endDate = '2026-12-01'

const dayMilliseconds = 86_400_000
const start = Date.parse(firstRecordedDate)
const days = (Date.parse(endDate) - start) / dayMilliseconds + 1

const counts: Readonly<Record<string, number>> = Object.fromEntries(
  Array.from({ length: days }, (_, index) => {
    const date = new Date(start + index * dayMilliseconds).toISOString().slice(0, 10)
    const activity = (index * 11 + (index % 47) ** 2) % 29
    const count = activity < 12 ? 0 : activity - 11

    return [date, count]
  }),
)

const dailyCounts = Object.values(counts)

export const mockAuditMetrics: AuditAdministrationMetrics = {
  startDate: '2025-11-30',
  endDate,
  counts,
  totals: {
    lastYear: dailyCounts.reduce((sum, count) => sum + count, 0),
    last7Days: dailyCounts.slice(-7).reduce((sum, count) => sum + count, 0),
    last30Days: dailyCounts.slice(-30).reduce((sum, count) => sum + count, 0),
  },
}
