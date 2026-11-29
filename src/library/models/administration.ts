import type { SortOrder } from './pagination'

export const administrationReasonCodes = [
  'security_response',
  'policy_enforcement',
  'access_review',
  'user_request',
  'data_correction',
] as const
export type AdministrationReasonCode = (typeof administrationReasonCodes)[number]

export type AdministrationSortOrder = SortOrder
