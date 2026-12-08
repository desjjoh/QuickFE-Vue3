import { computed, onBeforeUnmount, ref } from 'vue'
import { useRoute, useRouter, type LocationQueryRaw } from 'vue-router'
import { useI18n } from 'vue-i18n'
import type { DataTableFilter } from '@/library/components/table/DataTableFilterBar.vue'
import { formatIsoDate, normalizeDateTimeLocale } from '@/shared/helpers/date'
import { useAuditPresentation } from '@/shared/hooks/useAuditPresentation'
import { useOffcanvasSubmit } from '@/shared/hooks/useOffcanvasSubmit'
import { getUpdatedRouteQuery } from '@/shared/hooks/usePaginatedQuery'
import { useOffcanvas } from '@/shared/stores/offcanvas'
import ActivityFiltersPanel from '@/views/administration/pages/audit-log/components/ActivityFiltersPanel.vue'
import {
  activityFilterDraft,
  activityFilterQuery,
  type ActivityFilterDraft,
} from '@/views/administration/helpers/activity-filters'
import { profileActivityFilterKeys, profileActivityFilters } from '../helpers/activity-query'
import { PROFILE_ACTIVITY_DEFAULT_TAKE } from '../stores/profile'

type ProfileActivityFilterKey = (typeof profileActivityFilterKeys)[number]

const filterFields = { event: 'event', occurredFrom: 'dateFrom', occurredTo: 'dateTo' } as const
const filterOptions = {
  keys: profileActivityFilterKeys,
  defaultTake: PROFILE_ACTIVITY_DEFAULT_TAKE,
}

export function useProfileActivityFilters() {
  const route = useRoute()
  const router = useRouter()
  const offcanvas = useOffcanvas()
  const { createWorkflow } = useOffcanvasSubmit()
  const { t, locale } = useI18n()
  const { eventLabel } = useAuditPresentation()
  const updatingFilters = ref(false)
  let ownedKey: string | undefined

  const appliedFilters = computed<DataTableFilter<ProfileActivityFilterKey>[]>(() => {
    const draft = activityFilterDraft(profileActivityFilters(route.query))
    const language = normalizeDateTimeLocale(locale.value)

    return profileActivityFilterKeys.flatMap((key) => {
      const value = draft[key]

      if (!value) return []

      const field = t(`administration.overview.activity.filters.${filterFields[key]}`)
      const displayValue = key === 'event' ? eventLabel(value) : formatIsoDate(value, language)

      return [{ key, field, value: displayValue }]
    })
  })

  async function updateInlineFilters(query: LocationQueryRaw): Promise<void> {
    if (route.name !== 'profile-activity' || updatingFilters.value) return

    updatingFilters.value = true

    try {
      await router.replace({ query })
    } finally {
      updatingFilters.value = false
    }
  }

  function removeActivityFilter(key: ProfileActivityFilterKey): Promise<void> {
    const query = getUpdatedRouteQuery(route.query, {}, true, 1, PROFILE_ACTIVITY_DEFAULT_TAKE)

    delete query[key]

    return updateInlineFilters(query)
  }

  function clearActivityFilters(): Promise<void> {
    return updateInlineFilters(activityFilterQuery(route.query, undefined, filterOptions))
  }

  function openActivityFilters(): void {
    const key = crypto.randomUUID()

    ownedKey = key

    async function update(draft?: ActivityFilterDraft): Promise<void> {
      if (route.name !== 'profile-activity' || !workflow.isCurrent()) return

      await workflow.request(() =>
        router.replace({
          query: activityFilterQuery(route.query, draft, filterOptions),
        }),
      )
      workflow.complete()
    }

    offcanvas.open({
      view: ActivityFiltersPanel,
      side: 'right',
      size: 'sm',
      key,
      props: {
        accountOnly: true,
        initialFilters: activityFilterDraft(profileActivityFilters(route.query)),
        onApply: update,
        onClear: () => update(),
      },
    })
    const workflow = createWorkflow()
  }

  onBeforeUnmount(() => {
    if (ownedKey && offcanvas.$options.key === ownedKey) offcanvas.close()
  })

  return {
    appliedFilters,
    updatingFilters,
    openActivityFilters,
    removeActivityFilter,
    clearActivityFilters,
  }
}
