import { afterEach, describe, expect, it, vi } from 'vitest'
import { mountLibrary } from '@test/support/mount'
import ActivityCalendar from '@/views/administration/pages/audit-log/widgets/ActivityCalendar.vue'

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
    const wrapper = mountLibrary(ActivityCalendar, { props: { metrics } })

    expect(wrapper.get('h2').text()).toBe('20')
    expect(wrapper.text()).toContain('Recent activity')
    expect(wrapper.text()).toContain('2 days with activity')
    const bar = wrapper.get('[role="progressbar"]')
    expect(bar.attributes('aria-valuenow')).toBe('5')
    expect(bar.attributes('aria-valuemax')).toBe('20')
    const tiles = wrapper.findAll('[role="img"]')
    expect(tiles).toHaveLength(366)
    expect(tiles.slice(-3).map((tile) => tile.attributes('data-level'))).toEqual(['0', '2', '4'])

    await wrapper.setProps({
      metrics: { ...metrics, counts: {}, totals: { lastYear: 0, last7Days: 0, last30Days: 0 } },
    })
    expect(bar.classes()).not.toContain('audit-calendar__distribution')
    expect(wrapper.text()).toContain('No days with activity')
    wrapper.unmount()
  })
})
