import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import { createPinia, setActivePinia } from 'pinia'
import { reactive } from 'vue'
import { createMemoryHistory, createRouter, type Router } from 'vue-router'
import { installRouteDataLifecycle } from '@/router/data-lifecycle'
import { useRouteDataStore } from '@/shared/stores/route-data'
import type { RouteDataLoader } from '@/router/route-data'
import { deferred } from '@test/support/async'
import administrationRoute from '@/router/routes/_administration'
import { useAdministrationActivityStore } from '@/views/administration/stores/activity'
import { useAdministrationUsersStore } from '@/views/administration/stores/users'
import { AuditAdministrationMetricsDto } from '@/library/models/audit'
import { UserAdministrationMetricsDto } from '@/library/models/user'
import { instance } from '@/shared/api/useLocalhostAPI'
import { userManagementSummaryFixture } from '@test/support/api-fixtures'

const auth = reactive({
  $sessionKey: 'session-one',
  isAuthenticated: true,
  user: { id: 'one' } as { id: string } | null,
  hasRequiredRole: vi.fn(() => true),
  canActivate: vi.fn(() => true),
  getValidAccessToken: vi.fn(async () => 'access'),
})
vi.mock('@/shared/stores/auth', () => ({ useAuthStore: () => auth }))
vi.mock('@/views/administration/AdministrationView.vue', () => ({ default: {} }))
vi.mock('@/views/administration/pages/audit-log/AdministrationAuditLog.vue', () => ({
  default: {},
}))
vi.mock('@/views/administration/pages/audit-log/pages/AllEvents.vue', () => ({ default: {} }))
vi.mock('@/views/administration/pages/users/AdministrationUsers.vue', () => ({ default: {} }))
vi.mock('@/views/administration/pages/users/pages/UserManagement.vue', () => ({ default: {} }))

function dataset(isPublic = false) {
  let value: string | null = null
  let generation = ''
  const loader: RouteDataLoader = {
    public: isPublic,
    load: vi.fn(async () => {
      value = 'loaded'
    }),
    clear: vi.fn(() => {
      generation = crypto.randomUUID()
      value = null
    }),
    error: vi.fn(() => null),
  }
  return {
    loader,
    value: () => value,
    delay: (wait: Promise<void>) => {
      vi.mocked(loader.load).mockImplementationOnce(async () => {
        const request = generation
        await wait
        if (request === generation) value = 'late'
      })
    },
  }
}
let router: Router
const routers: Router[] = []
function setup() {
  const reference = dataset(true)
  const first = dataset()
  const second = dataset()
  router = createRouter({
    history: createMemoryHistory(),
    routes: [
      {
        path: '/',
        component: { template: '<router-view />' },
        meta: { dataLoader: reference.loader },
        children: [
          { path: 'first', component: {}, meta: { requiresAuth: true, dataLoader: first.loader } },
          {
            path: 'second',
            component: {},
            meta: { requiresAuth: true, dataLoader: second.loader },
          },
          { path: 'empty', component: {} },
        ],
      },
      { path: '/outside', component: {} },
    ],
  })
  routers.push(router)
  installRouteDataLifecycle(router)
  return { reference, first, second, data: useRouteDataStore() }
}

beforeEach(() => {
  setActivePinia(createPinia())
  auth.$sessionKey = 'session-one'
  auth.isAuthenticated = true
  auth.user = { id: 'one' }
})
afterEach(() => {
  for (const instance of routers.splice(0)) instance.options.history.destroy()
})

describe('router-owned data lifecycle', () => {
  it('loads before entry and clears on exit without needing mounted components', async () => {
    const { reference, first, second } = setup()
    const wait = deferred<void>()
    first.delay(wait.promise)
    const entering = router.push('/first')
    await vi.waitFor(() => expect(first.loader.load).toHaveBeenCalledOnce())
    expect(router.currentRoute.value.path).toBe('/')
    wait.resolve()
    await entering
    expect(first.value()).toBe('late')
    await router.push('/second')
    expect(first.value()).toBeNull()
    expect(first.loader.clear).toHaveBeenCalledOnce()
    expect(second.value()).toBe('loaded')
    expect(second.loader.clear).not.toHaveBeenCalled()
    expect(reference.loader.load).toHaveBeenCalledOnce()
    expect(reference.loader.clear).not.toHaveBeenCalled()
    await router.push('/first')
    expect(first.loader.load).toHaveBeenCalledTimes(2)
    expect(second.value()).toBeNull()
    await router.push('/outside')
    expect(first.value()).toBeNull()
    expect(reference.value()).toBeNull()
  })

  it('leaves query/hash changes and duplicate navigation to the mounted page', async () => {
    const { first } = setup()
    await router.push('/first')
    await router.push('/first?page=2')
    await router.push('/first?page=2#details')
    await router.push('/first?page=2#details')
    expect(first.loader.load).toHaveBeenCalledOnce()
    expect(first.loader.clear).not.toHaveBeenCalled()
    expect(first.value()).toBe('loaded')
  })

  it('retains current data and discards prepared data when a later guard aborts', async () => {
    const { first, second } = setup()
    await router.push('/first')
    router.beforeResolve((to) => (to.path === '/second' ? false : undefined))
    await router.push('/second')
    expect(router.currentRoute.value.path).toBe('/first')
    expect(first.value()).toBe('loaded')
    expect(first.loader.clear).not.toHaveBeenCalled()
    expect(second.loader.load).toHaveBeenCalledOnce()
    expect(second.value()).toBeNull()
    await router.push('/first?page=2')
    expect(first.loader.clear).not.toHaveBeenCalled()
  })

  it('retains source data when navigation throws, and permits recovery', async () => {
    const { first, second } = setup()
    await router.push('/first')
    const remove = router.beforeResolve(() => {
      throw new Error('navigation rejected')
    })
    await expect(router.push('/second')).rejects.toThrow('navigation rejected')
    expect(first.value()).toBe('loaded')
    expect(second.value()).toBeNull()
    remove()
    await router.push('/second')
    expect(second.loader.load).toHaveBeenCalledTimes(2)
    expect(first.value()).toBeNull()
  })

  it('invalidates canceled candidate requests while preserving the current route', async () => {
    const { first, second } = setup()
    await router.push('/first')
    const wait = deferred<void>()
    second.delay(wait.promise)
    const canceled = router.push('/second')
    await vi.waitFor(() => expect(second.loader.load).toHaveBeenCalledOnce())
    await router.push('/first?page=2')
    expect(first.value()).toBe('loaded')
    expect(second.loader.clear).toHaveBeenCalledOnce()
    wait.resolve()
    await canceled
    expect(second.value()).toBeNull()
    expect(first.loader.clear).not.toHaveBeenCalled()
  })

  it('does not let cancellation of an older route clear a newer candidate using its loader', async () => {
    const { first, second } = setup()
    await router.push('/first')
    const wait = deferred<void>()
    second.delay(wait.promise)
    const old = router.push('/second?old=1')
    await vi.waitFor(() => expect(second.loader.load).toHaveBeenCalledOnce())
    await router.push('/second?new=1')
    expect(second.value()).toBe('loaded')
    const clears = vi.mocked(second.loader.clear).mock.calls.length
    wait.resolve()
    await old
    expect(second.value()).toBe('loaded')
    expect(second.loader.clear).toHaveBeenCalledTimes(clears)
    expect(first.value()).toBeNull()
  })

  it('retains a newer prepared candidate while its final navigation guard is pending', async () => {
    const { second } = setup()
    await router.push('/first')
    const oldResponse = deferred<void>()
    const finalGuard = deferred<void>()
    second.delay(oldResponse.promise)
    router.beforeResolve(async (to) => {
      if (to.query.new) await finalGuard.promise
    })
    const old = router.push('/second?old=1')
    await vi.waitFor(() => expect(second.loader.load).toHaveBeenCalledOnce())
    const newer = router.push('/second?new=1')
    await vi.waitFor(() => expect(second.value()).toBe('loaded'))
    oldResponse.resolve()
    await old
    expect(second.value()).toBe('loaded')
    finalGuard.resolve()
    await newer
    expect(second.value()).toBe('loaded')
  })

  it('keeps public reference data through account changes and reloads private data before recovery', async () => {
    const { reference, first, data } = setup()
    await router.push('/first')
    auth.isAuthenticated = false
    auth.user = null
    expect(first.value()).toBeNull()
    expect(reference.value()).toBe('loaded')
    auth.user = { id: 'two' }
    auth.isAuthenticated = true
    await data.prepare(router.currentRoute.value)
    expect(first.value()).toBe('loaded')
    expect(first.loader.load).toHaveBeenCalledTimes(2)
    await router.push('/empty')
    expect(first.value()).toBeNull()
  })

  it('retains private parent datasets between child pages and clears them on section exit', async () => {
    setup()
    const parent = dataset()
    router.addRoute({
      path: '/section',
      component: {},
      meta: { requiresAuth: true, dataLoader: parent.loader },
      children: [
        { path: 'one', component: {} },
        { path: 'two', component: {} },
      ],
    })
    await router.push('/section/one')
    await router.push('/section/two')
    expect(parent.loader.load).toHaveBeenCalledOnce()
    expect(parent.loader.clear).not.toHaveBeenCalled()
    await router.push('/outside')
    expect(parent.value()).toBeNull()
    expect(parent.loader.clear).toHaveBeenCalledOnce()
  })

  it('populates Account management metrics before the directory loader starts', async () => {
    const { data } = setup()
    router.addRoute({ ...administrationRoute, path: '/administration' })
    const store = useAdministrationUsersStore()
    const loadUsers = vi.spyOn(store, 'loadUsers').mockImplementation(async () => {
      expect(store.metrics).toBeInstanceOf(UserAdministrationMetricsDto)
      expect(store.metrics?.users.total).toBe(1284)
    })

    const original = instance.defaults.adapter
    const release = deferred<void>()
    const summaryRequest = vi.fn(async (config) => {
      await release.promise

      return {
        data: userManagementSummaryFixture,
        status: 200,
        statusText: 'OK',
        headers: {},
        config,
      }
    })
    instance.defaults.adapter = summaryRequest

    try {
      const entering = router.push('/administration/accounts/users')
      await vi.waitFor(() => expect(summaryRequest).toHaveBeenCalledOnce())
      expect(summaryRequest).toHaveBeenCalledWith(
        expect.objectContaining({ method: 'get', url: 'administration/metrics/users' }),
      )
      expect(loadUsers).not.toHaveBeenCalled()
      release.resolve()
      await entering
      expect(loadUsers).toHaveBeenCalledOnce()
      expect(data.isPrepared(router.currentRoute.value)).toBe(true)

      const metrics = store.metrics
      store.clear()
      await router.push('/administration/accounts/users?page=2')
      expect(summaryRequest).toHaveBeenCalledOnce()
      expect(store.metrics).toBe(metrics)

      await router.push('/outside')
      expect(store.metrics).toBeNull()

      await router.push('/administration/accounts/users')
      expect(summaryRequest).toHaveBeenCalledTimes(2)
      expect(loadUsers).toHaveBeenCalledTimes(2)
      expect(store.metrics).toBeInstanceOf(UserAdministrationMetricsDto)
      expect(store.metrics).not.toBe(metrics)
    } finally {
      release.resolve()
      instance.defaults.adapter = original
    }
  })

  it('owns Audit log metrics separately from the event table', async () => {
    const { data } = setup()
    router.addRoute({ ...administrationRoute, path: '/administration' })
    const store = useAdministrationActivityStore()
    const loadMetrics = vi.spyOn(store, 'loadMetrics')
    const loadActivity = vi.spyOn(store, 'loadActivity').mockImplementation(async () => {
      expect(store.metrics).toBeInstanceOf(AuditAdministrationMetricsDto)
    })

    const original = instance.defaults.adapter
    const metricsRequest = vi.fn(async (config) => ({
      data: {
        startDate: '2025-12-02',
        endDate: '2026-12-02',
        counts: { '2026-12-02': 2 },
        totals: { lastYear: 2, last7Days: 2, last30Days: 2 },
      },
      status: 200,
      statusText: 'OK',
      headers: {},
      config,
    }))
    instance.defaults.adapter = metricsRequest

    try {
      await router.push('/administration/audit-log/events')
      expect(loadMetrics).toHaveBeenCalledOnce()
      expect(metricsRequest).toHaveBeenCalledWith(
        expect.objectContaining({ method: 'get', url: 'administration/metrics/audits' }),
      )
      expect(loadActivity).toHaveBeenCalledOnce()
      expect(data.isPrepared(router.currentRoute.value)).toBe(true)
      const metrics = store.metrics

      store.clear()
      await router.push('/administration/audit-log/events?page=2&sort=occurredAt')
      expect(metricsRequest).toHaveBeenCalledOnce()
      expect(store.metrics).toBe(metrics)

      await router.push('/outside')
      expect(store.metrics).toBeNull()

      await router.push('/administration/audit-log/events')
      expect(metricsRequest).toHaveBeenCalledTimes(2)
      expect(loadActivity).toHaveBeenCalledTimes(2)
      expect(store.metrics).not.toBe(metrics)
    } finally {
      instance.defaults.adapter = original
    }
  })

  it('retries a failed parent loader on the next child entry instead of retaining failed data', async () => {
    const { reference, first, second, data } = setup()
    vi.mocked(reference.loader.load).mockRejectedValueOnce(new Error('references offline'))
    await router.push('/first')
    expect(first.loader.load).not.toHaveBeenCalled()
    expect(data.error?.message).toBe('references offline')
    await router.push('/second')
    expect(reference.loader.load).toHaveBeenCalledTimes(2)
    expect(second.value()).toBe('loaded')
    expect(data.isPrepared(router.currentRoute.value)).toBe(true)
  })

  it('reloads an entered record when its path parameters change', async () => {
    const { first } = setup()
    router.addRoute({ path: '/item/:id', component: {}, meta: { dataLoader: first.loader } })
    await router.push('/item/one')
    await router.push('/item/two')
    expect(first.loader.load).toHaveBeenCalledTimes(2)
    expect(first.value()).toBe('loaded')
    expect(first.loader.clear).not.toHaveBeenCalled()
  })

  it('preserves public parent data while a same-account session replacement clears private owners', async () => {
    const { reference, first, data } = setup()
    await router.push('/first')
    const publicLoads = vi.mocked(reference.loader.load).mock.calls.length
    auth.$sessionKey = 'replacement-session'
    expect(first.value()).toBeNull()
    expect(reference.value()).toBe('loaded')
    expect(reference.loader.clear).not.toHaveBeenCalled()
    await data.prepare(router.currentRoute.value, false, [reference.loader])
    expect(first.value()).toBe('loaded')
    expect(reference.loader.load).toHaveBeenCalledTimes(publicLoads)
  })
  it('loads public parent data for guests without invoking protected child loaders', async () => {
    const { reference, first, data } = setup()
    auth.isAuthenticated = false
    auth.user = null
    await router.push('/first')
    expect(reference.value()).toBe('loaded')
    expect(first.loader.load).not.toHaveBeenCalled()
    expect(data.isPrepared(router.currentRoute.value)).toBe(false)
  })
})
