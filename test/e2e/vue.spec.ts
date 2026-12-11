import type { Page } from '@playwright/test'
import { test, expect } from './fixtures'
import {
  userFixture,
  auditFixture,
  auditMetricsFixture,
  userManagementSummaryFixture,
} from '@test/support/api-fixtures'

test.use({ viewport: { width: 1600, height: 1000 } })

async function verifyStickyPrimaryColumn(page: Page, selectable: boolean, testWidth = '520px') {
  const result = await page.locator('.data-table__scroll').evaluate(async (element, width) => {
    const scroller = element as HTMLElement
    const header = scroller.querySelector<HTMLElement>('thead .data-table__primary-column')!
    const cell = scroller.querySelector<HTMLElement>('tbody .data-table__primary-column')!
    const other = cell.nextElementSibling as HTMLElement
    const originalWidth = scroller.style.width
    scroller.style.width = width
    // Allow resize observation and its scheduled shadow update to complete.
    await new Promise<void>((resolve) =>
      requestAnimationFrame(() => requestAnimationFrame(() => resolve())),
    )
    const initialScroll = scroller.scrollLeft
    scroller.scrollLeft = 0
    const before = {
      header: header.offsetLeft,
      cell: cell.getBoundingClientRect().left,
      other: other.getBoundingClientRect().left,
    }
    const maximum = scroller.scrollWidth - scroller.clientWidth
    scroller.scrollLeft = maximum
    scroller.dispatchEvent(new Event('scroll'))
    await new Promise<void>((resolve) => requestAnimationFrame(() => resolve()))
    const after = {
      header: header.getBoundingClientRect().left,
      cell: cell.getBoundingClientRect().left,
      other: other.getBoundingClientRect().left,
    }
    const bounds = scroller.getBoundingClientRect()
    const index = Array.from(cell.parentElement!.children).indexOf(cell)
    const opaque = getComputedStyle(cell).backgroundColor !== 'rgba(0, 0, 0, 0)'
    const divider = getComputedStyle(cell).boxShadow
    const shadow = getComputedStyle(scroller.querySelector('.data-table__edges')!, '::before')
    const shadowLeft = Number.parseFloat(shadow.left)
    const shadowOpacity = Number.parseFloat(shadow.opacity)
    const viewportShadowHeight = Number.parseFloat(
      getComputedStyle(scroller.querySelector('.data-table__edges')!, '::after').height,
    )
    const tableHeight = scroller.querySelector('table')!.getBoundingClientRect().height
    const cellWidth = cell.getBoundingClientRect().width
    scroller.style.width = `${scroller.scrollWidth + 1}px`
    scroller.dispatchEvent(new Event('scroll'))
    await new Promise<void>((resolve) => requestAnimationFrame(() => resolve()))
    const fitsDivider = getComputedStyle(cell).boxShadow
    scroller.scrollLeft = 0
    scroller.style.width = originalWidth
    return {
      before,
      after,
      initialScroll,
      maximum,
      left: bounds.left,
      index,
      opaque,
      divider,
      shadowLeft,
      shadowOpacity,
      cellWidth,
      fitsDivider,
      viewportShadowHeight,
      tableHeight,
      shadowMask: shadow.maskImage,
      edgeLeft: scroller.querySelector('.data-table__edges')!.getBoundingClientRect().left,
    }
  }, testWidth)
  expect(result.maximum).toBeGreaterThan(0)
  expect(result.initialScroll).toBeCloseTo(result.maximum, 0)
  expect(result.index).toBe(selectable ? 1 : 0)
  expect(result.after.header).toBeCloseTo(result.left, 0)
  expect(result.after.cell).toBeCloseTo(result.left, 0)
  expect(result.after.other).toBeLessThan(result.before.other)
  expect(result.opaque).toBe(true)
  expect(result.divider).toBe('none')
  expect(result.shadowLeft).toBeCloseTo(result.cellWidth, 0)
  expect(result.shadowOpacity).toBeGreaterThan(0)
  expect(result.fitsDivider).toBe('none')
  expect(result.viewportShadowHeight).toBeCloseTo(result.tableHeight, 0)
  expect(result.shadowMask).toBe('none')
  expect(result.edgeLeft).toBeCloseTo(result.left, 0)

  await page.setViewportSize({ width: 390, height: 844 })
  await expect(page.locator('tbody .data-table__primary-column').first()).toHaveCSS(
    'position',
    'static',
  )
  const mobile = await page.locator('.data-table__scroll').evaluate(async (element) => {
    await new Promise<void>((resolve) =>
      requestAnimationFrame(() => requestAnimationFrame(() => resolve())),
    )
    const scroller = element as HTMLElement
    const cell = scroller.querySelector<HTMLElement>('tbody .data-table__primary-column')!
    scroller.scrollLeft = 0
    const before = cell.getBoundingClientRect().left
    scroller.scrollLeft = Math.min(160, scroller.scrollWidth - scroller.clientWidth)
    scroller.dispatchEvent(new Event('scroll'))
    await new Promise<void>((resolve) =>
      requestAnimationFrame(() => requestAnimationFrame(() => resolve())),
    )
    const edges = scroller.querySelector('.data-table__edges')!
    const shadow = getComputedStyle(edges, '::before')
    return {
      before,
      after: cell.getBoundingClientRect().left,
      shadowDisplay: shadow.display,
      shadowOpacity: Number.parseFloat(shadow.opacity),
      stickyShadowContent: getComputedStyle(cell, '::after').content,
      shadowHeight: Number.parseFloat(shadow.height),
      tableHeight: scroller.querySelector('table')!.getBoundingClientRect().height,
      edgeLeft: edges.getBoundingClientRect().left,
      viewportLeft: scroller.getBoundingClientRect().left,
    }
  })
  expect(mobile.after).toBeLessThan(mobile.before)
  expect(mobile.shadowDisplay).toBe('block')
  expect(mobile.shadowOpacity).toBeGreaterThan(0)
  expect(mobile.stickyShadowContent).toBe('none')
  expect(mobile.shadowHeight).toBeCloseTo(mobile.tableHeight, 0)
  expect(mobile.edgeLeft).toBeCloseTo(mobile.viewportLeft, 0)
  await expect(page.locator('.table-pagination__pages')).toHaveCSS('justify-content', 'center')
  await page.setViewportSize({ width: 900, height: 1000 })
  const filterBar = page.getByRole('group', {
    name: selectable ? 'User directory filters' : 'Audit log filters',
    exact: true,
  })
  await expect(filterBar).toHaveCSS('flex-direction', 'row')
  await page.setViewportSize({ width: 1600, height: 1000 })
}

test('loads the public app shell', async ({ page, checkAccessibility }) => {
  const errors: string[] = []
  page.on('pageerror', (error) => errors.push(error.message))
  await page.goto('/')
  await expect(page.getByRole('link', { name: /QuickFE/ })).toBeVisible()
  expect(errors).toEqual([])
  await checkAccessibility('public-shell')
})

test('opens the sign-in form with its accessible input fields', async ({
  page,
  checkAccessibility,
}) => {
  await page.goto('/')
  await page.getByRole('button', { name: 'Sign in', exact: true }).click()
  const dialog = page.getByRole('dialog')
  await expect(dialog).toBeVisible()
  await expect(dialog.getByLabel('Email address', { exact: true })).toBeVisible()
  await expect(dialog.getByLabel('Password', { exact: true })).toBeVisible()
  await checkAccessibility('sign-in', '[role="dialog"]')
})

test('blocks guest access to account sessions without fetching protected data', async ({
  page,
}) => {
  const protectedRequests: string[] = []
  page.on('request', (request) => {
    if (request.url().includes('/api/v1/account/sessions')) protectedRequests.push(request.url())
  })
  await page.goto('/settings/sessions')
  await expect(page.getByRole('alert')).toContainText('You need to be signed in')
  expect(protectedRequests).toEqual([])
})

test('redirects the old settings activity bookmark to profile while preserving table query state', async ({
  page,
}) => {
  await page.goto('/settings/activity?page=2&take=25')
  await expect(page).toHaveURL(/\/profile\/activity\?page=2&take=25$/)
  await expect(page.getByRole('alert')).toContainText('You need to be signed in')
})

test('keeps the profile feed and table isolated and leaves settings for account configuration', async ({
  page,
}) => {
  const expires = Math.floor(Date.now() / 1000) + 3600
  await page.addInitScript(
    (expiry) => localStorage.setItem('refresh_expiry', JSON.stringify(expiry)),
    expires,
  )
  await page.route('**/api/v1/security/csrf', (route) =>
    route.fulfill({ json: { token: 'fixture-csrf', iat: expires - 3600, exp: expires } }),
  )
  await page.route('**/api/v1/authentication/refresh', (route) =>
    route.fulfill({
      json: {
        refresh: expires,
        access_token: 'fixture-access',
        iat: expires - 3600,
        exp: expires,
        user: userFixture,
      },
    }),
  )
  const timestamp = new Date().toISOString()
  const activity = {
    ...auditFixture,
    actorId: userFixture.id,
    subjectType: 'user',
    subjectId: userFixture.id,
    occurredAt: timestamp,
    requestId: 'internal-request-example',
    ipAddress: '192.0.2.10',
    ipLocation: {
      ...auditFixture.ipLocation,
      countryName: 'Canada',
      regionCode: 'ON',
      city: 'Toronto',
      resolvedAt: timestamp,
    },
    userAgent: 'Mozilla/5.0 Firefox/132.0',
    browser: 'Firefox',
    browserVersion: '132.0',
    device: 'Desktop',
    os: 'Windows',
    osVersion: '10.0',
    route: '/api/v1/authentication/sign-in',
    before: null,
    after: null,
    changes: null,
    createdAt: timestamp,
    updatedAt: timestamp,
  } as const
  const takes: number[] = []
  let activityQuery = new URLSearchParams()
  await page.route('**/api/v1/account/activity?*', (route) => {
    activityQuery = new URL(route.request().url()).searchParams
    const take = Number(activityQuery.get('take'))
    takes.push(take)
    return route.fulfill({
      json: {
        data: [{ ...activity, id: `activity-${takes.length}` }],
        meta: {
          page: 1,
          take,
          itemCount: 1,
          pageCount: 1,
          hasPreviousPage: false,
          hasNextPage: false,
        },
      },
    })
  })
  let detailCalls = 0
  let releaseDetail!: () => void
  const detailPending = new Promise<void>((resolve) => {
    releaseDetail = resolve
  })
  await page.route('**/api/v1/account/activity/activity-2', async (route) => {
    detailCalls += 1
    const browserVersion = detailCalls === 1 ? '133.0' : '134.0'

    if (detailCalls > 1) await detailPending
    return route.fulfill({ json: { ...activity, id: 'activity-2', browserVersion } })
  })
  await page.route('**/api/v1/account/sessions', (route) => route.fulfill({ json: [] }))
  await page.goto('/profile/account')
  await expect(page.getByRole('link', { name: 'View all activity' })).toHaveAttribute(
    'href',
    '/profile/activity',
  )
  await expect(page.getByRole('tab', { name: 'Activity', exact: true })).toBeVisible()
  await page.getByRole('link', { name: 'View all activity' }).click()
  await expect(page).toHaveURL(/\/profile\/activity$/)
  await expect(page.getByRole('tab', { name: 'Activity', exact: true })).toBeVisible()
  await expect(page.locator('tbody').getByText('Signed in', { exact: true })).toBeVisible()
  const details = page.getByRole('button', { name: 'View event details', exact: true })
  await details.press('Enter')
  const dialog = page.getByRole('dialog', { name: 'Account activity details' })
  await expect(dialog.getByText('Signed in', { exact: true })).toBeVisible()
  const origin = dialog.locator('dl').last()
  await expect(origin.locator('dt')).toHaveText([
    'IP address',
    'Location',
    'Browser',
    'Device',
    'Operating system',
  ])
  await expect(origin.locator('dd')).toHaveText([
    '192.0.2.10',
    'Toronto, ON, Canada',
    'Firefox 133.0',
    'Desktop',
    'Windows 10.0',
  ])
  await expect(dialog.getByText('internal-request-example', { exact: true })).toHaveCount(0)
  await page.keyboard.press('Escape')
  await expect(dialog).toBeHidden()
  await expect(details).toBeFocused()

  const modal = page.getByRole('dialog')
  await details.press('Enter')
  try {
    await expect(modal.getByRole('status')).toHaveText(/Loading/)
    await expect.poll(() => detailCalls).toBe(2)
    await expect(modal.getByText('Firefox 133.0', { exact: true })).toHaveCount(0)
    await expect(modal.locator('dl')).toHaveCount(0)
  } finally {
    releaseDetail()
  }
  await expect(dialog.getByText('Firefox 134.0', { exact: true })).toBeVisible()
  await page.keyboard.press('Escape')
  await expect(dialog).toBeHidden()

  await page.getByRole('tab', { name: 'Overview', exact: true }).click()
  await expect(page).toHaveURL(/\/profile\/account$/)
  await expect(page.getByRole('link', { name: 'View all activity' })).toBeVisible()
  await expect.poll(() => takes).toEqual([5, 10, 5])
  await page.getByRole('tab', { name: 'Activity', exact: true }).click()
  await expect(page).toHaveURL(/\/profile\/activity$/)
  await expect.poll(() => takes).toEqual([5, 10, 5, 10])
  await expect(page.locator('tbody').getByText('Signed in', { exact: true })).toBeVisible()

  const activityFilterBar = page.getByRole('group', { name: 'Activity filters', exact: true })
  const filter = activityFilterBar.getByRole('button', { name: 'Add filter', exact: true })
  const clearActivityFilters = activityFilterBar.getByRole('button', { name: 'Clear filters' })
  const emptyActivityFilters = activityFilterBar.getByText('No filters applied', { exact: true })
  await expect(emptyActivityFilters).toBeVisible()
  await expect(clearActivityFilters).toBeDisabled()
  await filter.press('Enter')
  const filters = page.getByRole('dialog', { name: 'Activity filters' })
  await expect(filters.getByLabel('Actor type', { exact: true })).toHaveCount(0)
  await expect(filters.getByLabel('Domain', { exact: true })).toHaveCount(0)
  await filters.getByLabel('Event', { exact: true }).click()
  await page.getByRole('option', { name: 'Signed in', exact: true }).click()
  await filters.getByLabel('From date', { exact: true }).fill('2026-10-01')
  await filters.getByLabel('To date', { exact: true }).fill('2026-10-13')
  await filters.getByRole('button', { name: 'Apply filters', exact: true }).click()
  await expect(filters).toBeHidden()
  await expect(filter).toBeFocused()
  const [from, to] = await page.evaluate(() => [
    new Date('2026-10-01T00:00:00.000').toISOString(),
    new Date('2026-10-13T23:59:59.999').toISOString(),
  ])
  await expect.poll(() => activityQuery.get('event')).toBe('identity.sign_in.succeeded')
  expect(activityQuery.get('occurredFrom')).toBe(from)
  expect(activityQuery.get('occurredTo')).toBe(to)
  await expect(
    activityFilterBar.getByRole('button', { name: 'Remove filter Event · Signed in' }),
  ).toBeVisible()
  await expect(clearActivityFilters).toBeEnabled()
  await expect(emptyActivityFilters).toHaveCount(0)
  await page.reload()
  await filter.click()
  await expect(filters.getByLabel('Event', { exact: true })).toHaveValue('Signed in')
  await expect(filters.getByLabel('From date', { exact: true })).toHaveValue('2026-10-01')
  await filters.getByRole('button', { name: 'Clear filters', exact: true }).click()
  await expect(filters).toBeHidden()
  await expect.poll(() => activityQuery.get('event')).toBeNull()
  expect(activityQuery.get('occurredFrom')).toBeNull()
  expect(activityQuery.get('occurredTo')).toBeNull()
  await expect(filter).toBeEnabled()
  await expect(clearActivityFilters).toBeDisabled()
  await expect(emptyActivityFilters).toBeVisible()

  await page.goto('/settings/sessions')
  await expect(page.getByRole('tab', { name: 'Activity', exact: true })).toHaveCount(0)
})

test('navigates administration sections and their nested tabs', async ({
  page,
  checkAccessibility,
}) => {
  let refreshCount = 0
  const expires = Math.floor(Date.now() / 1000) + 3600
  const timestamp = new Date().toISOString()
  const admin = {
    ...userFixture,
    id: 'administrator001',
    roles: [
      {
        id: 'admin-role',
        createdAt: timestamp,
        updatedAt: timestamp,
        key: 'administrator',
        label: 'Administrator',
        description: null,
        permissions: ['has_all_permissions'],
      },
    ],
  }
  await page.addInitScript(
    (expiry) => localStorage.setItem('refresh_expiry', JSON.stringify(expiry)),
    expires,
  )
  await page.route('**/api/v1/security/csrf', (route) =>
    route.fulfill({ json: { token: 'fixture-csrf', iat: expires - 3600, exp: expires } }),
  )
  await page.route('**/api/v1/authentication/refresh', (route) => {
    refreshCount++
    return route.fulfill({
      json: {
        refresh: expires,
        access_token: 'fixture-access',
        iat: expires - 3600,
        exp: expires,
        user: admin,
      },
    })
  })
  const requests: string[] = []
  const deletions: { method: string; key?: string; payload: unknown }[] = []
  let deleted = false
  await page.route('**/api/v1/administration/**', (route) => {
    const path = new URL(route.request().url()).pathname
    requests.push(path)
    if (path === '/api/v1/administration/metrics/users')
      return route.fulfill({ json: userManagementSummaryFixture })
    if (path === '/api/v1/administration/metrics/audits')
      return route.fulfill({ json: auditMetricsFixture })

    const showUser = route.request().url().includes('/administration/users') && !deleted

    return route.fulfill({
      json: {
        data: showUser
          ? [
              {
                ...userFixture,
                version: 1,
                roles: [
                  { ...admin.roles[0], key: 'user', label: 'Untranslated user' },
                  { ...admin.roles[0], label: 'Untranslated administrator' },
                ],
                status: { ...userFixture.status, key: 'locked', label: 'Untranslated locked' },
              },
            ]
          : [],
        meta: {
          page: 1,
          take: 10,
          itemCount: showUser ? 1 : 0,
          pageCount: 1,
          hasPreviousPage: false,
          hasNextPage: false,
        },
      },
    })
  })
  let releaseUserDetail!: () => void
  const userDetailPending = new Promise<void>((resolve) => {
    releaseUserDetail = resolve
  })
  await page.route(`**/api/v1/administration/users/${userFixture.id}`, async (route) => {
    await userDetailPending
    return route.fulfill({
      json: {
        ...userFixture,
        version: 2,
        roles: [admin.roles[0], { ...admin.roles[0], key: 'user', label: 'User' }],
        metadata: { ...userFixture.metadata, lastSignIn: timestamp, mfaEnabled: true },
      },
    })
  })
  await page.route(`**/api/v1/administration/users/${userFixture.id}/delete`, (route) => {
    const request = route.request()

    deletions.push({
      method: request.method(),
      key: request.headers()['idempotency-key'],
      payload: request.postDataJSON(),
    })
    deleted = true
    return route.fulfill({ status: 204 })
  })
  await page.goto('/administration')
  await expect(page).toHaveURL(/\/administration\/overview$/)
  const nav = page.getByRole('navigation', { name: 'Administration navigation' })
  await expect(nav.getByRole('link')).toHaveText([
    'Dashboard',
    'Audit log',
    'Accounts',
    'Settings',
    'Blog',
  ])
  await expect(nav.getByRole('region', { name: 'Overview' }).getByRole('link')).toHaveText([
    'Dashboard',
    'Audit log',
  ])
  await expect(nav.getByRole('region', { name: 'Administration' }).getByRole('link')).toHaveText([
    'Accounts',
    'Settings',
  ])
  const blogLink = nav.getByRole('region', { name: 'Content' }).getByRole('link', { name: 'Blog' })
  await expect(nav.getByRole('link', { name: 'Dashboard' })).toHaveAttribute('aria-current', 'page')
  await expect(page.getByRole('tab')).toHaveCount(0)
  expect(requests).toEqual([])

  const settingsLink = nav.getByRole('link', { name: 'Settings', exact: true })
  await settingsLink.click()
  await expect(page).toHaveURL(/\/administration\/settings$/)
  await expect(settingsLink).toHaveAttribute('aria-current', 'page')

  await blogLink.click()
  await expect(page).toHaveURL(/\/administration\/content\/blog$/)

  await nav.getByRole('link', { name: 'Accounts', exact: true }).click()
  await expect(page).toHaveURL(/\/administration\/accounts\/users$/)
  await expect(page.getByRole('heading', { name: 'Account management', exact: true })).toBeVisible()
  await expect(page.getByRole('tab', { name: 'All users', exact: true })).toBeVisible()
  await expect(
    page.getByRole('heading', { name: 'User directory', exact: true, level: 3 }),
  ).toBeVisible()
  await expect(
    page.locator('tbody .badge').getByText('Administrator', { exact: true }),
  ).toBeVisible()
  await expect(
    page.locator('tbody .badge.tone-warning').getByText('Locked', { exact: true }),
  ).toBeVisible()
  await expect(nav.getByRole('link', { name: 'Users', exact: true })).toHaveClass(/is-active/)
  await checkAccessibility('identity-table', '.data-table')
  const rowSelection = page.getByRole('checkbox', { name: 'Select row 1', exact: true })
  const selectAll = page.getByRole('checkbox', { name: 'Select all rows', exact: true })
  await rowSelection.press('Space')
  await expect(rowSelection).toBeChecked()
  await expect(selectAll).toBeChecked()
  await selectAll.press('Space')
  await expect(rowSelection).not.toBeChecked()
  await verifyStickyPrimaryColumn(page, true)
  const userActions = page
    .locator('tbody')
    .getByRole('button')
    .and(page.locator('[aria-haspopup="menu"]'))
  const viewUser = page.getByRole('menuitem', { name: 'View profile', exact: true })
  const userDialog = page.getByRole('dialog', { name: 'User details', exact: true })
  await userActions.press('Enter')
  await viewUser.press('Enter')
  try {
    const loadingDialog = page.getByRole('dialog')

    await expect(loadingDialog.getByRole('status')).toHaveText(/Loading/)
    await expect(loadingDialog.locator('dl')).toHaveCount(0)
  } finally {
    releaseUserDetail()
  }
  await expect(userDialog.getByText('Test User', { exact: true })).toBeVisible()
  await expect(userDialog.getByText(userFixture.identity.email, { exact: true })).toBeVisible()
  const account = userDialog.locator('dl').first()
  await expect(account.locator('dt')).toHaveText(['User ID', 'Roles', 'Status', 'Account created'])
  const roleList = account.locator('dd').nth(1).locator('.flex-box')
  await expect(roleList).toHaveCSS('flex-direction', 'column')
  await expect(roleList).toHaveCSS('align-items', /^(flex-end|flow-end)$/)
  await page.setViewportSize({ width: 390, height: 844 })
  await expect(roleList).toHaveCSS('align-items', /^(flex-start|flow-start)$/)
  await page.setViewportSize({ width: 1600, height: 1000 })
  await expect(account.locator('dd').nth(2)).toHaveText('Active')
  await expect(userDialog.getByText(userFixture.id, { exact: true })).toBeVisible()
  await expect(userDialog.getByText('Administrator', { exact: true })).toBeVisible()
  await expect(userDialog.getByText('User', { exact: true })).toBeVisible()
  await expect(userDialog.getByText('Account created', { exact: true })).toBeVisible()
  await expect(userDialog.getByText('Last sign-in', { exact: true })).toBeVisible()
  await expect(userDialog.getByText('Two-factor authentication', { exact: true })).toBeVisible()
  await expect(userDialog.getByText('Enabled', { exact: true })).toBeVisible()
  await page.keyboard.press('Escape')
  await expect(userDialog).toBeHidden()
  await expect(userActions).toBeFocused()
  const deleteUser = page.getByRole('menuitem', { name: 'Remove', exact: true })
  const confirmation = page.getByRole('dialog', { name: 'Permanently delete', exact: true })

  await userActions.click()
  await deleteUser.click()
  await expect(confirmation.getByPlaceholder('permanently delete')).toBeVisible()
  await expect(confirmation.getByRole('combobox')).toHaveCount(0)
  await confirmation.getByRole('button', { name: 'Cancel', exact: true }).click()
  await expect(confirmation).toBeHidden()
  expect(deletions).toEqual([])

  await userActions.click()
  await deleteUser.click()
  await confirmation.getByPlaceholder('permanently delete').fill('permanently delete')
  await confirmation.getByRole('button', { name: 'Delete', exact: true }).click()
  await expect(confirmation).toBeHidden()
  await expect(userActions).toHaveCount(0)
  expect(deletions).toEqual([
    {
      method: 'POST',
      key: expect.any(String),
      payload: { expected_version: 1, reason_code: 'policy_enforcement' },
    },
  ])
  await nav.getByRole('link', { name: 'Dashboard', exact: true }).click()
  await expect(page).toHaveURL(/\/administration\/overview$/)
  await nav.getByRole('link', { name: 'Audit log', exact: true }).click()
  await expect(page).toHaveURL(/\/administration\/audit-log\/events$/)
  await expect(page.getByRole('tab', { name: 'All events', exact: true })).toHaveAttribute(
    'aria-selected',
    'true',
  )
  await expect(page.getByText('No audit events found.', { exact: true })).toBeVisible()
  const auditFilterBar = page.getByRole('group', { name: 'Audit log filters', exact: true })
  await expect(
    auditFilterBar.getByRole('button', { name: 'Add filter', exact: true }),
  ).toBeVisible()
  await expect(auditFilterBar.getByText('No filters applied', { exact: true })).toBeVisible()
  expect(refreshCount).toBe(1)
  expect(requests).toEqual([
    '/api/v1/administration/metrics/users',
    '/api/v1/administration/users',
    '/api/v1/administration/users',
    '/api/v1/administration/metrics/audits',
    '/api/v1/administration/audits',
  ])
})

test.describe('administration audit details', () => {
  test.beforeEach(async ({ page }) => {
    const expires = Math.floor(Date.now() / 1000) + 3600
    const timestamp = new Date().toISOString()
    const role = {
      id: 'admin-role',
      createdAt: timestamp,
      updatedAt: timestamp,
      key: 'administrator',
      label: 'Administrator',
      description: null,
      permissions: ['search_audit', 'read_audit_detail'],
    }
    await page.addInitScript(
      (expiry) => localStorage.setItem('refresh_expiry', JSON.stringify(expiry)),
      expires,
    )
    await page.route('**/api/v1/security/csrf', (route) =>
      route.fulfill({ json: { token: 'fixture-csrf', iat: expires - 3600, exp: expires } }),
    )
    await page.route('**/api/v1/authentication/refresh', (route) =>
      route.fulfill({
        json: {
          refresh: expires,
          access_token: 'fixture-access',
          iat: expires - 3600,
          exp: expires,
          user: { ...userFixture, roles: [role] },
        },
      }),
    )
    await page.route('**/api/v1/administration/audits?*', (route) =>
      route.fulfill({
        json: {
          data: [auditFixture],
          meta: {
            page: 1,
            take: 10,
            itemCount: 1,
            pageCount: 1,
            hasPreviousPage: false,
            hasNextPage: false,
          },
        },
      }),
    )
    await page.route('**/api/v1/administration/metrics/audits', (route) =>
      route.fulfill({ json: auditMetricsFixture }),
    )
  })

  test('filter selects and dates work by keyboard without escaping the offcanvas', async ({
    page,
    checkAccessibility,
  }) => {
    await page.goto('/administration/audit-log')
    await expect(page).toHaveURL(/\/administration\/audit-log\/events$/)
    const nav = page.getByRole('navigation', { name: 'Administration navigation' })
    await expect(nav.getByRole('link')).toHaveText(['Dashboard', 'Audit log', 'Settings', 'Blog'])
    await expect(nav.getByRole('link', { name: 'Audit log' })).toHaveAttribute(
      'aria-current',
      'page',
    )
    await expect(page.getByRole('columnheader', { name: 'Subject ID', exact: true })).toHaveCount(0)
    await expect(page.getByRole('columnheader', { name: 'Domain', exact: true })).toHaveCount(0)
    await expect(page.locator('tbody').getByText('Signed in', { exact: true })).toBeVisible()
    const filterBar = page.getByRole('group', { name: 'Audit log filters', exact: true })
    const trigger = filterBar.getByRole('button', { name: 'Add filter', exact: true })
    await trigger.press('Enter')
    const dialog = page.getByRole('dialog')
    const domain = dialog.getByLabel('Domain', { exact: true })
    await domain.press('Space')
    const list = page.getByRole('listbox')
    await expect(list).toBeFocused()
    await checkAccessibility('filter-select-open', '[role="dialog"]')
    await checkAccessibility('filter-listbox', '[role="listbox"]')
    await page.keyboard.press('End')
    await page.keyboard.press('Escape')
    await expect(list).toBeHidden()
    await expect(dialog).toBeVisible()
    await expect(domain).toBeFocused()
    await domain.press('ArrowDown')
    await expect(list).toBeFocused()
    await page.keyboard.press('End')
    await page.keyboard.press('Space')
    await expect(domain).toHaveValue('Identity')
    await expect(domain).toBeFocused()
    await domain.press('Enter')
    await expect(list).toBeFocused()
    await page.keyboard.press('Tab')
    const from = dialog.getByLabel('From date', { exact: true })
    await expect(from).toBeFocused()
    await from.pressSequentially('20261001')
    await expect(from).toHaveValue('2026-10-01')
    await page.keyboard.press('Tab')
    const to = dialog.getByLabel('To date', { exact: true })
    await expect(to).toBeFocused()
    await to.pressSequentially('20261013')
    await expect(to).toHaveValue('2026-10-13')
    await dialog.getByRole('button', { name: 'Apply filters', exact: true }).press('Enter')
    await expect(dialog).toBeHidden()
    await expect(trigger).toBeFocused()
    await expect(page).toHaveURL(/domain=identity/)
    const eventSort = page
      .getByRole('columnheader', { name: 'Event', exact: true })
      .getByRole('button')
    await eventSort.press('Space')
    await expect(page).toHaveURL(/sort=event/)
    await expect(eventSort).toBeFocused()
    await eventSort.press('Enter')
    await expect(page).toHaveURL(/order=DESC/)
  })

  test('applies draft filters from the right panel and preserves them across sorting, pagination and refresh', async ({
    page,
    checkAccessibility,
  }) => {
    const queries: URLSearchParams[] = []
    await page.route('**/api/v1/administration/audits?*', (route) => {
      const query = new URL(route.request().url()).searchParams
      queries.push(query)
      const currentPage = Number(query.get('page') ?? 1)
      return route.fulfill({
        json: {
          data: [auditFixture],
          meta: {
            page: currentPage,
            take: Number(query.get('take') ?? 10),
            itemCount: 75,
            pageCount: 3,
            hasPreviousPage: currentPage > 1,
            hasNextPage: currentPage < 3,
          },
        },
      })
    })
    await page.goto(
      '/administration/audit-log/events?page=3&take=25&sort=event&order=DESC&event=identity.sign_in.succeeded',
    )
    await expect(page).toHaveURL(
      /\/administration\/audit-log\/events\?page=3&take=25&sort=event&order=DESC&event=identity\.sign_in\.succeeded$/,
    )
    await expect(page.locator('tbody').getByText('Signed in', { exact: true })).toBeVisible()
    await checkAccessibility('activity-table', '.data-table')
    await verifyStickyPrimaryColumn(page, false, '320px')
    const filterBar = page.getByRole('group', { name: 'Audit log filters', exact: true })
    const addFilter = filterBar.getByRole('button', { name: 'Add filter', exact: true })
    await expect(
      filterBar.getByRole('button', { name: 'Remove filter Event · Signed in' }),
    ).toBeVisible()
    await addFilter.click()
    const panel = page.getByRole('dialog')
    await expect(panel.locator('.offcanvas__panel--right')).toBeVisible()
    await checkAccessibility('activity-filters', '[role="dialog"]')
    await expect(panel.getByLabel('Event', { exact: true })).toHaveValue('Signed in')
    await panel.getByLabel('Event', { exact: true }).click()
    await page.getByRole('option', { name: 'Signed out', exact: true }).click()
    await page.keyboard.press('Escape')
    await expect(panel).toHaveCount(0)
    expect(queries).toHaveLength(1)
    await addFilter.click()
    await expect(panel.getByLabel('Event', { exact: true })).toHaveValue('Signed in')
    await panel.getByLabel('Domain', { exact: true }).click()
    await page.getByRole('option', { name: 'Identity', exact: true }).click()
    await panel.getByLabel('Actor type', { exact: true }).click()
    await page.getByRole('option', { name: 'User', exact: true }).click()
    await panel.getByLabel('Event', { exact: true }).click()
    await page.getByRole('option', { name: 'Signed out', exact: true }).click()
    await expect(panel.getByLabel('Actor ID', { exact: true })).toHaveAttribute(
      'placeholder',
      /0R0qvHpKKEKuDy5F/,
    )
    await panel.getByLabel('Actor ID', { exact: true }).fill('actor-example')
    await panel.getByLabel('From date', { exact: true }).fill('2026-10-13')
    await panel.getByLabel('To date', { exact: true }).fill('2026-10-01')
    await panel.getByRole('button', { name: 'Apply filters', exact: true }).click()
    await expect(panel.getByRole('alert')).toContainText(
      'The from date must be on or before the to date.',
    )
    await checkAccessibility('activity-filters-invalid', '[role="dialog"]')
    expect(queries).toHaveLength(1)
    await panel.getByLabel('From date', { exact: true }).fill('2026-10-01')
    await panel.getByLabel('To date', { exact: true }).fill('2026-10-13')
    await panel.getByRole('button', { name: 'Apply filters', exact: true }).click()
    await expect(panel).toHaveCount(0)
    await expect.poll(() => queries.length).toBe(2)
    expect(queries[1]?.get('page')).toBe('1')
    expect(new URL(page.url()).searchParams.has('page')).toBe(false)
    expect(queries[1]?.get('domain')).toBe('identity')
    expect(queries[1]?.get('actorType')).toBe('user')
    expect(queries[1]?.get('actorId')).toBe('actor-example')
    expect(queries[1]?.get('sort')).toBe('event')
    expect(queries[1]?.get('take')).toBe('25')
    const bounds = await page.evaluate(() => [
      new Date('2026-10-01T00:00:00.000').toISOString(),
      new Date('2026-10-13T23:59:59.999').toISOString(),
    ])
    expect(queries[1]?.get('occurredFrom')).toBe(bounds[0])
    expect(queries[1]?.get('occurredTo')).toBe(bounds[1])
    await page.getByRole('button', { name: 'Page 2', exact: true }).press('Enter')
    await expect.poll(() => queries.at(-1)?.get('page')).toBe('2')
    expect(queries.at(-1)?.get('domain')).toBe('identity')
    await page
      .getByRole('columnheader', { name: 'Occurred at', exact: true })
      .getByRole('button')
      .click()
    await expect.poll(() => queries.at(-1)?.get('sort')).toBe('occurredAt')
    expect(queries.at(-1)?.get('page')).toBe('1')
    expect(new URL(page.url()).searchParams.has('page')).toBe(false)
    expect(queries.at(-1)?.get('event')).toBe('identity.sign_out.completed')
    await page.reload()
    await addFilter.click()
    await expect(panel.getByLabel('Domain', { exact: true })).toHaveValue('Identity')
    await expect(panel.getByLabel('From date', { exact: true })).toHaveValue('2026-10-01')
    await panel.getByRole('button', { name: 'Clear filters', exact: true }).click()
    await expect(panel).toHaveCount(0)
    await expect.poll(() => queries.at(-1)?.get('domain')).toBeNull()
    expect(queries.at(-1)?.get('actorId')).toBeNull()
    expect(queries.at(-1)?.get('occurredFrom')).toBeNull()
    expect(queries.at(-1)?.get('page')).toBe('1')
    expect(queries.at(-1)?.get('sort')).toBe('occurredAt')
    expect(queries.at(-1)?.get('take')).toBe('25')
    const pageSize = page.getByRole('combobox', { name: 'Rows per page', exact: true })
    await pageSize.press('Shift+Tab')
    await page.keyboard.press('Tab')
    await expect(pageSize).toBeFocused()
    await expect(pageSize).toHaveAttribute('aria-expanded', 'false')

    const pageSizeLabel = page.locator('label').filter({ hasText: /^Rows per page$/ })
    await pageSizeLabel.click()
    await expect(page.getByRole('listbox')).toBeFocused()
    await pageSizeLabel.click()
    await expect(pageSize).toHaveAttribute('aria-expanded', 'false')

    await pageSize.click()
    await expect(page.getByRole('listbox')).toBeFocused()
    await page.keyboard.press('Home')
    await page.keyboard.press('Enter')
    await expect.poll(() => queries.at(-1)?.get('take')).toBe('10')
    expect(new URL(page.url()).searchParams.has('take')).toBe(false)
    await page.reload()
    await expect(page.getByRole('combobox', { name: 'Rows per page', exact: true })).toHaveValue(
      '10',
    )
    expect(queries.at(-1)?.get('take')).toBe('10')
  })

  test('retries details, displays payloads, and closes on page navigation', async ({
    page,
    checkAccessibility,
  }) => {
    let calls = 0
    let release!: () => void
    const loading = new Promise<void>((resolve) => {
      release = resolve
    })
    await page.route('**/api/v1/administration/audits/audit-example', async (route) => {
      calls += 1
      if (calls === 1) await loading
      return calls === 1
        ? route.fulfill({ status: 500, json: { message: 'temporary failure' } })
        : route.fulfill({ json: auditFixture })
    })
    await page.goto('/administration/overview')
    await page
      .getByRole('navigation', { name: 'Administration navigation' })
      .getByRole('link', { name: 'Audit log' })
      .click()
    await page.getByRole('button', { name: 'View event details', exact: true }).click()
    const dialog = page.getByRole('dialog')
    try {
      await expect(dialog.getByRole('status')).toBeVisible()
      await checkAccessibility('audit-detail-loading', '[role="dialog"]')
    } finally {
      release()
    }
    await expect(dialog.getByRole('alert')).toContainText('Unable to load audit details')
    await checkAccessibility('audit-detail-error', '[role="dialog"]')
    await dialog.getByRole('button', { name: 'Retry', exact: true }).click()
    await expect(dialog.getByText('request-example', { exact: true })).toBeVisible()
    await expect(dialog.getByText('operation-example', { exact: true })).toBeVisible()
    await checkAccessibility('audit-detail-loaded', '[role="dialog"]')
    await expect(dialog.locator('code')).toContainText('before: Before')
    await dialog.getByRole('tab', { name: 'Before', exact: true }).click()
    await expect(dialog.locator('code')).toContainText('name: Before')
    await dialog.getByRole('tab', { name: 'After', exact: true }).click()
    await expect(dialog.locator('code')).toContainText('name: After')
    await dialog.getByRole('tab', { name: 'Metadata', exact: true }).click()
    await expect(dialog.getByText('No data recorded.', { exact: true })).toBeVisible()
    await page.goBack()
    await expect(page).toHaveURL(/\/administration\/overview$/)
    await expect(dialog).toHaveCount(0)
    expect(calls).toBe(2)
  })

  test('shows unavailable records and supports closing with Escape', async ({
    page,
    checkAccessibility,
  }) => {
    await page.route('**/api/v1/administration/audits/audit-example', (route) =>
      route.fulfill({ status: 404, json: { message: 'not found' } }),
    )
    await page.goto('/administration/audit-log/events')
    await page.getByRole('button', { name: 'View event details', exact: true }).click()
    await expect(page.getByRole('dialog').getByRole('alert')).toContainText(
      'This audit record is no longer available.',
    )
    await expect(
      page.getByRole('dialog').getByRole('button', { name: 'Retry', exact: true }),
    ).toHaveCount(0)
    await checkAccessibility('audit-detail-unavailable', '[role="dialog"]')
    await page.keyboard.press('Escape')
    await expect(page.getByRole('dialog')).toHaveCount(0)
  })

  test('disables detail actions for administrators with search permission only', async ({
    page,
  }) => {
    const expires = Math.floor(Date.now() / 1000) + 3600
    const timestamp = new Date().toISOString()
    await page.route('**/api/v1/authentication/refresh', (route) =>
      route.fulfill({
        json: {
          refresh: expires,
          access_token: 'fixture-access',
          iat: expires - 3600,
          exp: expires,
          user: {
            ...userFixture,
            roles: [
              {
                id: 'search-role',
                createdAt: timestamp,
                updatedAt: timestamp,
                key: 'administrator',
                label: 'Administrator',
                description: null,
                permissions: ['search_audit'],
              },
            ],
          },
        },
      }),
    )
    await page.goto('/administration/audit-log/events')
    await expect(page.locator('tbody').getByText('Signed in', { exact: true })).toBeVisible()
    await expect(
      page.getByRole('button', { name: 'View event details', exact: true }),
    ).toBeDisabled()
  })
})
