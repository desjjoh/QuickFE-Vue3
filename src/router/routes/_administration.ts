import type { RouteRecordRaw } from 'vue-router'
import {
  useAdministrationActivityStore,
  ADMINISTRATION_ACTIVITY_DEFAULT_TAKE,
  normalizeAdministrationActivityQuery,
  toAdministrationAuditQuery,
} from '@/views/administration/stores/activity'
import {
  ADMINISTRATION_PERMISSIONS,
  ADMINISTRATION_ROLES,
  AuditPermissions,
  UserAdministrationPermissions,
} from '@/config/permissions'
import { normalizePaginatedQuery } from '@/shared/hooks/usePaginatedQuery'
import { toAdministrationUsersQuery } from '@/shared/helpers/api-queries'
import {
  useAdministrationUsersStore,
  ADMINISTRATION_USERS_DEFAULT_TAKE,
} from '@/views/administration/stores/users'

const route: RouteRecordRaw = {
  path: 'administration',
  name: 'administration',
  redirect: { name: 'administration-overview' },
  component: () => import('@/views/administration/AdministrationView.vue'),
  meta: {
    contentKey: 'administration',
    pageTitle: 'app.routes.administration',
    requiresAuth: true,
    requiredRoles: ADMINISTRATION_ROLES,
    requiredPermissions: ADMINISTRATION_PERMISSIONS,
  },
  children: [
    {
      path: 'overview',
      name: 'administration-overview',
      component: () => import('@/views/administration/pages/dashboard/OverviewDashboard.vue'),
    },
    {
      path: 'audit-log',
      name: 'administration-audit-log',
      redirect: { name: 'administration-activity' },
      component: () => import('@/views/administration/pages/audit-log/AdministrationAuditLog.vue'),
      meta: {
        requiredPermissions: [AuditPermissions.SEARCH_AUDIT],
        pageTitle: 'administration.navigation.items.auditLog',
        dataLoader: {
          load: () => useAdministrationActivityStore().loadMetrics(),
          clear: () => useAdministrationActivityStore().clearMetrics(),
          error: () => useAdministrationActivityStore().metricsRead.error,
        },
      },
      children: [
        {
          path: 'events',
          name: 'administration-activity',
          component: () => import('@/views/administration/pages/audit-log/pages/AllEvents.vue'),
          meta: {
            dataLoader: {
              load: async (to) => {
                const query = normalizeAdministrationActivityQuery(to.query, {
                  page: 1,
                  take: ADMINISTRATION_ACTIVITY_DEFAULT_TAKE,
                })

                await useAdministrationActivityStore().loadActivity(
                  toAdministrationAuditQuery(query),
                )
              },
              clear: () => useAdministrationActivityStore().clear(),
              error: () => useAdministrationActivityStore().error,
            },
          },
        },
      ],
    },
    {
      path: 'accounts',
      name: 'administration-accounts',
      redirect: { name: 'administration-user-management' },
      component: () => import('@/views/administration/pages/users/AdministrationUsers.vue'),
      meta: {
        requiredPermissions: [UserAdministrationPermissions.READ_USERS],
        dataLoader: {
          load: () => useAdministrationUsersStore().loadMetrics(),
          clear: () => useAdministrationUsersStore().clearMetrics(),
          error: () => useAdministrationUsersStore().metricsRead.error,
        },
      },
      children: [
        {
          path: 'users',
          name: 'administration-user-management',
          component: () => import('@/views/administration/pages/users/pages/UserManagement.vue'),
          meta: {
            pageTitle: 'administration.identity.layout.title',
            dataLoader: {
              load: (to) =>
                useAdministrationUsersStore().loadUsers(
                  toAdministrationUsersQuery(
                    normalizePaginatedQuery(to.query, {
                      page: 1,
                      take: ADMINISTRATION_USERS_DEFAULT_TAKE,
                    }),
                  ),
                ),
              clear: () => useAdministrationUsersStore().clear(),
              error: () => useAdministrationUsersStore().error,
            },
          },
        },
      ],
    },
    {
      path: 'settings',
      name: 'administration-settings',
      component: () => import('@/views/administration/pages/settings/AdministrationSettings.vue'),
      meta: { pageTitle: 'app.routes.settings' },
    },
    {
      path: 'content/blog',
      name: 'administration-blog',
      component: () => import('@/views/administration/pages/blog/AdministrationBlog.vue'),
      meta: { pageTitle: 'app.routes.blog' },
    },
  ],
}

export default route
