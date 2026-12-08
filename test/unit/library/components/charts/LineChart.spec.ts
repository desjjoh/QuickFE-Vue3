import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import { nextTick } from 'vue'
import LineChart from '@/library/components/charts/LineChart.vue'
import { accountPopulation } from '@/views/playground/data/account-population'
import { mountLibrary } from '@test/support/mount'

describe('LineChart', () => {
  let resize: () => void

  beforeEach(() => {
    vi.stubGlobal(
      'ResizeObserver',
      class {
        constructor(callback: () => void) {
          resize = callback
        }

        observe() {}
        disconnect() {}
      },
    )
  })

  afterEach(() => vi.unstubAllGlobals())

  it('labels all monthly samples and gives each point a month, year, and value', () => {
    const wrapper = mountLibrary(LineChart, {
      props: { label: 'Line chart', points: accountPopulation },
    })

    expect(wrapper.get('[role="group"]').attributes('aria-label')).toBe('Line chart')
    const points = wrapper.findAll('[role="img"]')
    expect(points).toHaveLength(12)
    expect(points[0]?.attributes('aria-label')).toBe('December 2025, 482')
    expect(points.at(-1)?.attributes('aria-label')).toBe('November 2026, 1,284')
    const monthLabels = wrapper.findAll('.line-chart__month').map((tick) => tick.text())
    expect(monthLabels).toHaveLength(12)
    expect(monthLabels[0]).toBe('12/25')
    expect(monthLabels).toContain('09/26')
    expect(monthLabels.at(-1)).toBe('11/26')
    expect(wrapper.findAll('.line-chart__scale span').map((tick) => tick.text())).toEqual([
      '1,600',
      '1,200',
      '800',
      '400',
      '0',
    ])

    const coordinates = wrapper.get('polyline').attributes('points')?.split(' ')
    expect(coordinates).toHaveLength(12)
    expect(coordinates?.[0]).toMatch(/^0,/)
    expect(coordinates?.at(-1)).toMatch(/^100,/)
    expect(coordinates?.[5]?.split(',')[1]).toBe(coordinates?.[6]?.split(',')[1])
    wrapper.unmount()
  })

  it('uses the configured intervals and maximum and expands the scale for higher points', async () => {
    const wrapper = mountLibrary(LineChart, {
      props: { label: 'Line chart', points: accountPopulation, yIntervals: 3, yMax: 1500 },
    })
    const tickLabels = () => wrapper.findAll('.line-chart__scale span').map((tick) => tick.text())

    expect(tickLabels()).toEqual(['1,500', '1,000', '500', '0'])
    expect(wrapper.findAll('svg line')).toHaveLength(4)
    const chart = wrapper.get<HTMLElement>('[role="group"]').element
    expect(chart.style.getPropertyValue('--line-chart-y-intervals')).toBe('3')

    await wrapper.setProps({ yIntervals: 2 })
    expect(chart.style.getPropertyValue('--line-chart-y-intervals')).toBe('2')
    expect(tickLabels()).toEqual(['1,500', '750', '0'])

    await wrapper.setProps({
      yIntervals: 3,
      points: [...accountPopulation, { date: '2026-12-31', value: 1600 }],
    })
    expect(tickLabels()).toEqual(['1,800', '1,200', '600', '0'])
    wrapper.unmount()
  })

  it('rounds an odd maximum up to two equal whole-number intervals', () => {
    const wrapper = mountLibrary(LineChart, {
      props: {
        label: 'Line chart',
        points: [{ date: '2026-12-01', value: 5 }],
        yIntervals: 2,
      },
    })

    expect(wrapper.findAll('.line-chart__scale span').map((tick) => tick.text())).toEqual([
      '6',
      '3',
      '0',
    ])
    wrapper.unmount()
  })

  it('hides X and Y labels independently while keeping the plot and grid lines', async () => {
    const wrapper = mountLibrary(LineChart, {
      props: { label: 'Line chart', points: accountPopulation, showXLabels: false },
    })

    expect(wrapper.find('.line-chart__months').exists()).toBe(false)
    expect(wrapper.find('.line-chart__scale').exists()).toBe(true)

    await wrapper.setProps({ showXLabels: true, showYLabels: false })
    expect(wrapper.find('.line-chart__months').exists()).toBe(true)
    expect(wrapper.find('.line-chart__scale').exists()).toBe(false)

    await wrapper.setProps({ showXLabels: false })
    expect(wrapper.find('.line-chart__months').exists()).toBe(false)
    expect(wrapper.find('.line-chart__scale').exists()).toBe(false)
    expect(wrapper.find('polyline').exists()).toBe(true)
    expect(wrapper.findAll('svg line')).toHaveLength(5)
    wrapper.unmount()
  })

  it('scrolls to the latest month when the plot overflows its container', async () => {
    const wrapper = mountLibrary(LineChart, {
      props: { label: 'Line chart', points: accountPopulation },
    })
    const scroller = wrapper.get<HTMLElement>('.line-chart__scroll').element
    Object.defineProperties(scroller, {
      scrollWidth: { value: 548 },
      clientWidth: { value: 300 },
    })

    await nextTick()
    expect(scroller.scrollLeft).toBe(248)
    scroller.scrollLeft = 0
    resize()

    expect(scroller.scrollLeft).toBe(248)
    expect(scroller.querySelectorAll('.line-chart__month')).toHaveLength(12)
    expect(scroller.querySelector('.line-chart__scale')).toBeNull()
    wrapper.unmount()
  })

  it('reserves space from the rendered label sizes', async () => {
    const wrapper = mountLibrary(LineChart, {
      props: { label: 'Line chart', points: accountPopulation },
    })
    const chart = wrapper.get<HTMLElement>('.line-chart').element
    const track = wrapper.get<HTMLElement>('.line-chart__track').element
    const months = wrapper.findAll('.line-chart__month')
    vi.spyOn(wrapper.get('.line-chart__marker').element, 'getBoundingClientRect').mockReturnValue(
      new DOMRect(0, 0, 20, 20),
    )
    vi.spyOn(
      wrapper.get('.line-chart__scale span').element,
      'getBoundingClientRect',
    ).mockReturnValue(new DOMRect(0, 0, 37, 26))
    vi.spyOn(months[0]!.element, 'getBoundingClientRect').mockReturnValue(new DOMRect(0, 0, 36, 16))
    vi.spyOn(months[11]!.element, 'getBoundingClientRect').mockReturnValue(
      new DOMRect(0, 0, 48, 16),
    )

    await nextTick()

    expect(chart.style.getPropertyValue('--line-chart-block-inset')).toBe('13px')
    expect(track.style.getPropertyValue('--line-chart-start-inset')).toBe('18px')
    expect(track.style.getPropertyValue('--line-chart-end-inset')).toBe('24px')
    expect(track.style.getPropertyValue('--line-chart-tick-width')).toBe('48px')
    wrapper.unmount()
  })

  it('plots a zero value and shows the empty state when no valid points remain', async () => {
    const wrapper = mountLibrary(LineChart, {
      props: { label: 'Line chart', points: [{ date: '2026-01-31', value: 0 }] },
    })

    expect(wrapper.get('polyline').attributes('points')).toBe('50,100')
    expect(wrapper.find('polygon').exists()).toBe(false)
    await wrapper.setProps({ points: [{ date: '2026-02-30', value: 1 }] })
    expect(wrapper.text()).toBe('No data to display.')
    wrapper.unmount()
  })
})
