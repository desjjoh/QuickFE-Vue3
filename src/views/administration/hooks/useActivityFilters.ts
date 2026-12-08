import { computed, onBeforeUnmount, ref } from 'vue'
import { useRoute, useRouter } from 'vue-router'
import { useI18n } from 'vue-i18n'
import type { DataTableFilter } from '@/library/components/table/DataTableFilterBar.vue'
import { formatIsoDate, normalizeDateTimeLocale } from '@/shared/helpers/date'
import { useAuditPresentation } from '@/shared/hooks/useAuditPresentation'
import { getUpdatedRouteQuery } from '@/shared/hooks/usePaginatedQuery'
import { useReferenceTranslations } from '@/shared/hooks/useReferenceTranslations'
import { useOffcanvas } from '@/shared/stores/offcanvas'
import { useAuthStore } from '@/shared/stores/auth'
import { createOverlayWorkflow } from '@/shared/helpers/overlay-workflow'
import ActivityFiltersPanel from '../pages/audit-log/components/ActivityFiltersPanel.vue'
import {
  activityFilterDraft,
  activityFilterKeys,
  activityFilterQuery,
  auditActorTypes,
  type ActivityFilterDraft,
} from '../helpers/activity-filters'
import { ADMINISTRATION_ACTIVITY_DEFAULT_TAKE } from '../stores/activity'

type ActivityFilterKey = keyof ActivityFilterDraft

const namespace = 'administration.overview.activity.filters'
const filterFields = {
  domain: 'domain',
  event: 'event',
  actorType: 'actorType',
  actorId: 'actorId',
  occurredFrom: 'dateFrom',
  occurredTo: 'dateTo',
} as const

export function useActivityFilters() {
  const route = useRoute()
  const router = useRouter()
  const offcanvas = useOffcanvas()
  const auth = useAuthStore()
  const { t, locale } = useI18n()
  const { eventLabel } = useAuditPresentation()
  const { activityDomainLabel } = useReferenceTranslations()
  const updatingFilters = ref(false)
  let ownedKey: string | undefined

  const appliedFilters = computed<DataTableFilter<ActivityFilterKey>[]>(() => {
    const draft = activityFilterDraft(route.query)
    const language = normalizeDateTimeLocale(locale.value)
    const values = {
      domain: draft.domain && activityDomainLabel(draft.domain),
      event: draft.event && eventLabel(draft.event),
      actorType: (auditActorTypes as readonly string[]).includes(draft.actorType)
        ? t(`${namespace}.actorTypes.${draft.actorType}`)
        : '',
      actorId: draft.actorId,
      occurredFrom: draft.occurredFrom && formatIsoDate(draft.occurredFrom, language),
      occurredTo: draft.occurredTo && formatIsoDate(draft.occurredTo, language),
    }

    return activityFilterKeys.flatMap((key) =>
      values[key]
        ? [{ key, field: t(`${namespace}.${filterFields[key]}`), value: values[key] }]
        : [],
    )
  })

  async function updateInlineFilters(key?: ActivityFilterKey): Promise<void> {
    if (route.name !== 'administration-activity' || updatingFilters.value) return

    const query = key
      ? getUpdatedRouteQuery(route.query, {}, true, 1, ADMINISTRATION_ACTIVITY_DEFAULT_TAKE)
      : activityFilterQuery(route.query)

    if (key) delete query[key]
    if (key === 'actorId') delete query.search

    updatingFilters.value = true

    try {
      await router.replace({ query })
    } finally {
      updatingFilters.value = false
    }
  }

  function openActivityFilters() {
    ownedKey = crypto.randomUUID()
    const key = ownedKey

    async function update(draft?: ActivityFilterDraft) {
      if (
        route.name !== 'administration-activity' ||
        offcanvas.$options.key !== key ||
        !workflow.isCurrent()
      )
        return

      await workflow.request(() =>
        router.replace({ query: activityFilterQuery(route.query, draft) }),
      )

      workflow.complete()
    }

    offcanvas.open({
      view: ActivityFiltersPanel,
      side: 'right',
      size: 'sm',
      key,
      props: {
        initialFilters: activityFilterDraft(route.query),
        onApply: (draft: ActivityFilterDraft) => update(draft),
        onClear: () => update(),
      },
    })
    const workflow = createOverlayWorkflow(auth, offcanvas)
  }

  onBeforeUnmount(() => {
    if (ownedKey && offcanvas.$options.key === ownedKey) offcanvas.close()
  })

  return {
    appliedFilters,
    updatingFilters,
    openActivityFilters,
    removeActivityFilter: (key: ActivityFilterKey) => updateInlineFilters(key),
    clearActivityFilters: () => updateInlineFilters(),
  }
}
