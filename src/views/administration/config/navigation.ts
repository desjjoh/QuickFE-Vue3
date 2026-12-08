import { LayoutDashboard, Newspaper, Notebook, Users } from '@lucide/vue'
import type { Component } from 'vue'
import type { RouteLocationRaw } from 'vue-router'
import {
  AuditPermissions,
  UserAdministrationPermissions,
  type PermissionKey,
} from '@/config/permissions'

export type AdministrationNavigationItem = {
  icon: Component
  label: string
  to: RouteLocationRaw
  permissions?: readonly PermissionKey[]
}

export type AdministrationNavigationSection = {
  items: AdministrationNavigationItem[]
  label: string
}

export const administrationNavigation: AdministrationNavigationSection[] = [
  {
    label: 'administration.navigation.sections.overview',
    items: [
      {
        icon: LayoutDashboard,
        label: 'administration.navigation.items.overview',
        to: { name: 'administration-overview' },
      },
      {
        icon: Notebook,
        label: 'administration.navigation.items.auditLog',
        to: { name: 'administration-activity' },
        permissions: [AuditPermissions.SEARCH_AUDIT],
      },
    ],
  },
  {
    label: 'app.routes.administration',
    items: [
      {
        icon: Users,
        label: 'administration.navigation.items.users',
        to: { name: 'administration-accounts' },
        permissions: [UserAdministrationPermissions.READ_USERS],
      },
    ],
  },
  {
    label: 'administration.navigation.sections.content',
    items: [
      {
        icon: Newspaper,
        label: 'app.routes.blog',
        to: { name: 'administration-blog' },
      },
    ],
  },
]
