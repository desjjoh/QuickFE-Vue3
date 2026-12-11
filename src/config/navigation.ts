import { LayoutDashboard, Newspaper, Notebook, Settings, Users } from '@lucide/vue'
import type { Component } from 'vue'
import type { RouteLocationRaw } from 'vue-router'
import {
  ADMINISTRATION_ROLES,
  AuditPermissions,
  UserAdministrationPermissions,
  type PermissionKey,
  type RoleKey,
} from '@/config/permissions'

export type NavigationItem = {
  to: RouteLocationRaw
  label: string
  permissions?: readonly PermissionKey[]
  roles?: readonly RoleKey[]
}

export type AdministrationNavigationItem = NavigationItem & {
  icon: Component
}

export const mainNavigation: NavigationItem[] = [
  {
    label: 'app.routes.docs',
    to: { name: 'settings' },
  },
  {
    label: 'app.routes.blog',
    to: { name: 'settings' },
  },
]

export const moreNavigation: NavigationItem[] = [
  {
    label: 'app.routes.about',
    to: { name: 'settings' },
  },
  {
    label: 'app.routes.contactUs',
    to: { name: 'settings' },
  },
  {
    label: 'app.routes.partners',
    to: { name: 'settings' },
  },
  {
    label: 'app.routes.playground',
    to: { name: 'playground' },
  },
  {
    label: 'app.routes.privacy',
    to: { name: 'settings' },
  },
  {
    label: 'app.routes.template',
    to: { name: 'template' },
  },
  {
    label: 'app.routes.terms',
    to: { name: 'settings' },
  },
]

export const userNavigation: NavigationItem[] = [
  {
    label: 'app.routes.profile',
    to: { name: 'profile' },
  },
  {
    label: 'app.routes.settings',
    to: { name: 'settings' },
  },
  {
    label: 'app.routes.administration',
    to: { name: 'administration' },
    roles: ADMINISTRATION_ROLES,
  },
]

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
      {
        icon: Settings,
        label: 'app.routes.settings',
        to: { name: 'administration-settings' },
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
