import { expect, test } from './fixtures'
import { userFixture } from '@test/support/api-fixtures'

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
  await page.route('**/api/v1/administration/users?*', (route) =>
    route.fulfill({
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
    }),
  )

  await page.goto('/administration/identity/users')
  const heading = page.getByRole('heading', { name: 'User management', exact: true })
  await expect(heading).toBeVisible()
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
})
