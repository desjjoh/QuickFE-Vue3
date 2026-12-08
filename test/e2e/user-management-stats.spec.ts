import { expect, test } from './fixtures'
import { userFixture, userManagementSummaryFixture } from '@test/support/api-fixtures'

test('renders the Account summary and distinguishes zero MFA adoption from no eligible accounts', async ({
  page,
}) => {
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

  await page.goto('/administration/accounts/users')
  try {
    await expect.poll(() => summaryRequests).toBe(1)
    expect(directoryRequests).toBe(0)
  } finally {
    releaseSummary()
  }
  const heading = page.getByRole('heading', { name: 'Account management', exact: true })
  await expect(heading).toBeVisible()
  expect(directoryRequests).toBe(1)
  const metrics = page.locator('.account-metrics')
  const card = metrics.locator('.account-summary')
  const mfaProgress = card.getByRole('progressbar', { name: 'MFA adoption' })

  await expect(card.getByRole('heading', { name: 'Account summary' })).toBeVisible()
  await expect(card.getByText('Total registered accounts', { exact: true })).toBeVisible()
  await expect(card.getByText('1,284', { exact: true })).toBeVisible()
  await expect(card.getByText('Protected accounts', { exact: true })).toBeVisible()
  await expect(card.getByText('78.4%', { exact: true })).toBeVisible()
  await expect(mfaProgress).toHaveAttribute('aria-valuenow', '1007')
  await expect(mfaProgress).toHaveAttribute('aria-valuemax', '1284')

  const populationChart = metrics.getByRole('group', { name: 'Account population' })
  await expect(populationChart.getByRole('img')).toHaveCount(12)
  await expect(populationChart.getByRole('img', { name: 'January 2026, 0' })).toHaveCount(1)
  await expect(populationChart.getByRole('img', { name: 'December 2026, 1,284' })).toHaveCount(1)

  for (const [width, direction] of [
    [1600, 'row'],
    [900, 'row'],
    [390, 'column'],
  ] as const) {
    await page.setViewportSize({ width, height: 1000 })
    await expect(metrics).toHaveCSS('flex-direction', direction)
  }

  summary = {
    users: {
      total: 10,
      population: userManagementSummaryFixture.users.population.map(({ month }) => ({
        month,
        total: 10,
      })),
    },
    mfa: { enabledUsers: 0, eligibleUsers: 10 },
  }
  await page.reload()
  await expect(card.getByText('0%', { exact: true })).toBeVisible()
  await expect(mfaProgress).toHaveAttribute('aria-valuenow', '0')

  summary = {
    users: {
      total: 0,
      population: userManagementSummaryFixture.users.population.map(({ month }) => ({
        month,
        total: 0,
      })),
    },
    mfa: { enabledUsers: 0, eligibleUsers: 0 },
  }
  await page.reload()
  await expect(card.getByText('—', { exact: true })).toBeVisible()
  await expect(mfaProgress).toHaveCount(0)
})
