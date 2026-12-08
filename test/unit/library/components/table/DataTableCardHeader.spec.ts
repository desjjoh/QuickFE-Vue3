import { afterEach, describe, expect, it, vi } from 'vitest'
import { nextTick } from 'vue'
import { mountLibrary } from '@test/support/mount'
import { setTestViewport } from '@test/support/browser'
import DataTableCardHeader from '@/library/components/table/DataTableCardHeader.vue'

afterEach(() => vi.unstubAllGlobals())

describe('DataTableCardHeader', () => {
  it('moves the controls below the title on tablet and stacks them on mobile', async () => {
    setTestViewport(1600)
    const wrapper = mountLibrary(DataTableCardHeader, {
      props: { title: 'Events', description: 'Review recorded events.' },
    })
    const controls = wrapper.get<HTMLElement>('.table-card-header__controls')
    const search = wrapper.get('.table-card-header__search')
    const layout = controls.element.parentElement!

    expect(wrapper.get('h5').text()).toBe('Events')
    expect(wrapper.get('p').text()).toBe('Review recorded events.')
    expect(search.find('input[role="searchbox"]').exists()).toBe(true)
    const moreActions = wrapper.get('button[aria-label="More actions"]')
    const actions = moreActions.element.parentElement!

    expect(moreActions.attributes('disabled')).toBeDefined()
    expect(layout.style.flexDirection).toBe('row')
    expect(controls.element.style.flexDirection).toBe('row')
    expect(search.classes()).toContain('is-desktop')
    expect(actions.style.alignItems).toBe('center')

    setTestViewport(900)
    await nextTick()
    expect(layout.style.flexDirection).toBe('column')
    expect(controls.element.style.flexDirection).toBe('row')
    expect(search.classes()).not.toContain('is-desktop')

    setTestViewport(390)
    await nextTick()
    expect(layout.style.flexDirection).toBe('column')
    expect(controls.element.style.flexDirection).toBe('column')
    expect(actions.style.flexDirection).toBe('column')
    expect(actions.style.alignItems).toBe('stretch')
    wrapper.unmount()
  })

  it('renders custom actions without a search field when search is disabled', () => {
    const wrapper = mountLibrary(DataTableCardHeader, {
      props: { title: 'Events', searchDisabled: true },
      slots: { actions: '<button type="button">Export</button>' },
    })

    expect(wrapper.find('.table-card-header__search').exists()).toBe(false)
    expect(wrapper.find('input[role="searchbox"]').exists()).toBe(false)
    expect(wrapper.get('button').text()).toBe('Export')
    wrapper.unmount()
  })

  it('emits the value from the header search field', async () => {
    vi.useFakeTimers()
    const wrapper = mountLibrary(DataTableCardHeader, {
      props: { title: 'Accounts', searchValue: 'Jane' },
    })

    try {
      const search = wrapper.get<HTMLInputElement>('input[role="searchbox"]')

      expect(search.element.value).toBe('Jane')
      await search.setValue('John')
      await vi.runAllTimersAsync()
      expect(wrapper.emitted('search')).toEqual([['John']])
    } finally {
      wrapper.unmount()
      vi.useRealTimers()
    }
  })
})
