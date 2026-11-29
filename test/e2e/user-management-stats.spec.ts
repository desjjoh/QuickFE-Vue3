import { expect, test } from './fixtures'
import { userFixture, userManagementSummaryFixture } from '@test/support/api-fixtures'

test('renders User management metrics in four, two, and one columns', async ({ page }) => {
  const now = Math.floor(Date.now() / 1000)
  const exp = now + 3600
  await page.addInitScript(
    (expiry) => localStorage.setItem('refresh_expiry', JSON.stringify(expiry)),
    exp,
  )
  await page.route('**/api/v1/security/csrf', (route) =>
    route.fulfill({ json: { token: 'fixture-csrf', iat: now, exp } }),
  )
  await page.route('**/api/v1/authentication/refresh', (route) =>
    route.fulfill({
      json: {
        access_token: 'fixture-access',
        iat: now,
        exp,
        refresh: exp,
        user: {
          ...userFixture,
          roles: [
            {
              ...userFixture.roles[0],
              key: 'administrator',
              label: 'Administrator',
              permissions: ['has_all_permissions'],
            },
          ],
        },
      },
    }),
  )
  let summary = userManagementSummaryFixture
  let summaryRequests = 0
  let directoryRequests = 0
  let releaseSummary!: () => void
  const waitForSummary = new Promise<void>((resolve) => {
    releaseSummary = resolve
  })
  await page.route('**/api/v1/administration/metrics/users', async (route) => {
    summaryRequests++
    await waitForSummary
    await route.fulfill({ json: summary })
  })
  await page.route('**/api/v1/administration/users?*', (route) => {
    directoryRequests++

    return route.fulfill({
      json: {
        data: [],
        meta: {
          page: 1,
          take: 10,
          itemCount: 0,
          pageCount: 1,
          hasPreviousPage: false,
          hasNextPage: false,
        },
      },
    })
  })

  await page.goto('/administration/identity/users')
  try {
    await expect.poll(() => summaryRequests).toBe(1)
    expect(directoryRequests).toBe(0)
  } finally {
    releaseSummary()
  }
  const heading = page.getByRole('heading', { name: 'User management', exact: true })
  await expect(heading).toBeVisible()
  expect(directoryRequests).toBe(1)
  const metrics = page.locator('.media-grid').filter({
    has: page.getByRole('heading', { name: 'Total users', exact: true }),
  })

  await expect(metrics.locator('h5')).toHaveText([
    'Total users',
    'Active sessions',
    'Account activity',
    'MFA adoption',
  ])
  await expect(metrics.locator('h3')).toHaveText(['1,284', '214', '4,291', '78.4%'])
  const users = metrics.locator('.stat-card').filter({
    has: page.getByRole('heading', { name: 'Total users', exact: true }),
  })
  const activity = metrics.locator('.stat-card').filter({
    has: page.getByRole('heading', { name: 'Account activity', exact: true }),
  })
  await expect(users.locator('.stat-card__footer--success')).toHaveText('+25 vs. last 30 days')
  await expect(activity.locator('.stat-card__footer--success')).toHaveText('+473 vs. last 30 days')
  for (const [width, columns] of [
    [1600, 4],
    [900, 2],
    [390, 1],
  ] as const) {
    await page.setViewportSize({ width, height: 1000 })
    await expect
      .poll(() =>
        metrics.evaluate((grid) => getComputedStyle(grid).gridTemplateColumns.split(' ').length),
      )
      .toBe(columns)
  }

  summary = {
    ...userManagementSummaryFixture,
    users: { ...userManagementSummaryFixture.users, netLast30Days: -1, netPrior30Days: 0 },
    activity: { last30Days: 3, prior30Days: 0 },
  }
  await page.reload()

  await expect(users.locator('.stat-card__footer--danger')).toHaveText('-1 vs. last 30 days')
  await expect(activity.locator('h3')).toHaveText('3')
  await expect(activity.locator('.stat-card__footer--success')).toHaveText('+3 vs. last 30 days')

  summary = {
    ...userManagementSummaryFixture,
    users: { ...userManagementSummaryFixture.users, netLast30Days: 0, netPrior30Days: 0 },
    activity: { last30Days: 3, prior30Days: 3 },
  }
  await page.reload()

  await expect(users.locator('.stat-card__footer--warning')).toHaveText('0 vs. last 30 days')
  await expect(activity.locator('.stat-card__footer--warning')).toHaveText('0 vs. last 30 days')
})
