import { afterEach, describe, expect, it, vi } from 'vitest'
import { h, nextTick, ref } from 'vue'
import { mountLibrary } from '@test/support/mount'
import AuditMetricsLayout from '@/views/administration/pages/audit-log/layouts/AuditMetricsLayout.vue'
import ActivityCalendar from '@/views/administration/pages/audit-log/widgets/ActivityCalendar.vue'
import ActivitySummary from '@/views/administration/pages/audit-log/widgets/ActivitySummary.vue'
import type { AuditAdministrationMetrics } from '@/library/models/audit'

describe('Audit log activity calendar', () => {
  afterEach(() => vi.unstubAllGlobals())

  it('shows rolling totals alongside the activity in the selected calendar days', async () => {
    vi.stubGlobal(
      'ResizeObserver',
      class {
        observe() {}
        disconnect() {}
      },
    )
    const metrics = {
      startDate: '2026-12-01',
      endDate: '2026-12-03',
      counts: { '2026-12-02': 5, '2026-12-03': 15 },
      totals: { lastYear: 20, last7Days: 5, last30Days: 20 },
    }
    const activity = ref<AuditAdministrationMetrics>(metrics)
    const wrapper = mountLibrary(AuditMetricsLayout, {
      slots: {
        summary: () => h(ActivitySummary, { totals: activity.value.totals }),
        calendar: () => h(ActivityCalendar, { metrics: activity.value }),
      },
    })

    expect(wrapper.get('h2').text()).toBe('20')
    expect(wrapper.text()).toContain('Recent activity')
    expect(wrapper.text()).toContain('2 days with activity')
    const bar = wrapper.get('[role="progressbar"]')
    expect(bar.classes()).toContain('tone-primary')
    expect(bar.classes()).toContain('activity-summary__distribution')
    expect(bar.attributes('aria-valuenow')).toBe('5')
    expect(bar.attributes('aria-valuemax')).toBe('20')
    const tiles = wrapper.findAll('[role="img"]')
    expect(tiles).toHaveLength(366)
    expect(tiles.slice(-3).map((tile) => tile.attributes('data-level'))).toEqual(['0', '2', '4'])

    activity.value = {
      ...metrics,
      counts: { '2026-10-02': 20 },
      totals: { lastYear: 20, last7Days: 0, last30Days: 0 },
    }
    await nextTick()
    expect(bar.classes()).toContain('tone-neutral')
    expect(bar.classes()).not.toContain('activity-summary__distribution')

    activity.value = {
      ...metrics,
      counts: {},
      totals: { lastYear: 0, last7Days: 0, last30Days: 0 },
    }
    await nextTick()
    expect(wrapper.text()).toContain('No days with activity')
    wrapper.unmount()
  })
})
