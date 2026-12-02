<template>
  <FlexBox direction="column" :gap="2" class="heatmap">
    <div class="heatmap__body" v-if="calendar.days.length">
      <div class="heatmap__weekdays" aria-hidden="true">
        <InlineText
          v-for="day in weekdayLabels"
          :key="day.row"
          size="sm"
          tone="primary"
          weight="semibold"
          :style="{ gridRow: day.row }"
        >
          {{ day.label }}
        </InlineText>
      </div>

      <div ref="scrollArea" class="heatmap__scroll">
        <div
          ref="weeks"
          class="heatmap__weeks"
          role="group"
          :aria-label="t('library.heatmap.label')"
          :style="{ '--heatmap-weeks': calendar.weeks }"
        >
          <InlineText
            v-for="month in calendar.months"
            :key="month.column"
            class="heatmap__month"
            size="sm"
            tone="primary"
            weight="semibold"
            :style="{ gridColumnStart: month.column }"
          >
            {{ month.label }}
          </InlineText>

          <div
            v-for="(day, index) in calendar.days"
            :key="day.date"
            class="heatmap__day"
            :style="{ gridColumn: day.column, gridRow: day.row }"
          >
            <BaseTooltip :disabled="activeTooltipDay !== index">
              <template #trigger="{ triggerAttrs }">
                <span
                  class="heatmap__tile"
                  :data-level="day.level"
                  role="img"
                  :aria-label="day.label"
                  :aria-describedby="triggerAttrs['aria-describedby']"
                  @pointerenter="openDayTooltip(index, triggerAttrs.onPointerenter)"
                  @pointerleave="triggerAttrs.onPointerleave"
                  @pointerdown="triggerAttrs.onPointerdown"
                ></span>
              </template>
              {{ day.label }}
            </BaseTooltip>
          </div>
        </div>
      </div>
    </div>

    <FlexBox
      v-if="calendar.days.length"
      :gap-x="4"
      :gap-y="2"
      align-items="center"
      justify-content="space-between"
      wrap="wrap"
    >
      <InlineText size="sm" tone="secondary">
        {{ t('library.heatmap.activeDays', { count: n(activeDays) }, activeDays) }}
      </InlineText>

      <FlexBox
        v-if="showLegend"
        :gap="1"
        :shrink="false"
        align-items="center"
        class="heatmap__legend"
      >
        <InlineText size="sm" tone="primary" weight="semibold">
          {{ t('library.heatmap.less') }}
        </InlineText>
        <span
          v-for="level in levels"
          :key="level"
          class="heatmap__tile"
          :data-level="level"
          aria-hidden="true"
        ></span>
        <InlineText size="sm" tone="primary" weight="semibold">
          {{ t('library.heatmap.more') }}
        </InlineText>
      </FlexBox>
    </FlexBox>
  </FlexBox>
</template>

<script setup lang="ts">
import { computed, nextTick, ref, watch } from 'vue'
import { useI18n } from 'vue-i18n'
import FlexBox from '@/library/components/flex/FlexBox.vue'
import InlineText from '@/library/components/text/InlineText.vue'
import BaseTooltip from '@/library/components/tooltips/BaseTooltip.vue'
import { isValidIsoDate, normalizeDateTimeLocale } from '@/shared/helpers/date'

defineOptions({ name: 'CalendarHeatmap' })

const props = withDefaults(
  defineProps<{
    startDate: string
    endDate: string
    counts: Readonly<Record<string, number>>
    /** Minimum counts for levels 1 to 4, in ascending order. */
    thresholds?: readonly [number, number, number, number]
    showLegend?: boolean
  }>(),
  { showLegend: true },
)

const dayMilliseconds = 86_400_000
const daysPerWeek = 7
const levels = [0, 1, 2, 3, 4]

const { t, n, locale } = useI18n()

const englishOrdinals = new Intl.PluralRules('en-GB', { type: 'ordinal' })
const englishOrdinalSuffix: Partial<Record<Intl.LDMLPluralRule, string>> = {
  one: 'st',
  two: 'nd',
  few: 'rd',
}
const scrollArea = ref<HTMLElement | null>(null)
const weeks = ref<HTMLElement | null>(null)
const activeTooltipDay = ref<number | null>(null)

const formatters = computed(() => {
  const language = normalizeDateTimeLocale(locale.value)

  return {
    month: new Intl.DateTimeFormat(language, { month: 'short', timeZone: 'UTC' }),
    fullMonth: new Intl.DateTimeFormat(language, { month: 'long', timeZone: 'UTC' }),
    weekday: new Intl.DateTimeFormat(language, { weekday: 'short', timeZone: 'UTC' }),
    date: new Intl.DateTimeFormat(language, { day: 'numeric', month: 'long', timeZone: 'UTC' }),
  }
})

const weekdayLabels = computed(() =>
  [1, 3, 5].map((weekday) => ({
    row: weekday + 2,
    label: formatters.value.weekday.format(Date.UTC(2000, 0, 2 + weekday)),
  })),
)

const calendar = computed(() => {
  if (!isValidIsoDate(props.startDate) || !isValidIsoDate(props.endDate)) {
    return { days: [], months: [], weeks: 0 }
  }

  const dataStart = Date.parse(props.startDate)
  const end = Date.parse(props.endDate)

  if (end < dataStart) return { days: [], months: [], weeks: 0 }

  const anniversary = new Date(end)
  const endMonth = anniversary.getUTCMonth()

  anniversary.setUTCFullYear(anniversary.getUTCFullYear() - 1)

  // Clamp a leap-day anniversary to the last day of February.
  if (anniversary.getUTCMonth() !== endMonth) anniversary.setUTCDate(0)

  const start = anniversary.getTime() + dayMilliseconds

  const firstWeekday = new Date(start).getUTCDay()
  const days = Array.from({ length: (end - start) / dayMilliseconds + 1 }, (_, index) => {
    const time = start + index * dayMilliseconds
    const date = new Date(time)
    const key = date.toISOString().slice(0, 10)
    const count = time >= dataStart ? (props.counts[key] ?? 0) : 0
    const cell = firstWeekday + index

    return {
      date: key,
      monthStart: date.getUTCDate() === 1,
      count,
      column: Math.floor(cell / daysPerWeek) + 1,
      row: (cell % daysPerWeek) + 2,
    }
  })

  const thresholds = props.thresholds
  const positiveCounts = thresholds
    ? []
    : days
        .map((day) => day.count)
        .filter((count) => count > 0)
        .sort((a, b) => a - b)

  const quartiles = [0.25, 0.5, 0.75].map(
    (fraction) => positiveCounts[Math.ceil(positiveCounts.length * fraction) - 1] ?? 0,
  )

  function levelForCount(count: number): number {
    if (!(count > 0)) return 0

    if (thresholds) return thresholds.filter((minimum) => count >= minimum).length

    return 1 + quartiles.filter((cutoff) => count > cutoff).length
  }

  return {
    days: days.map((day) => ({
      ...day,
      level: levelForCount(day.count),
      label: t(
        'library.heatmap.day',
        {
          count: n(day.count),
          date: formatTooltipDate(day.date),
        },
        day.count,
      ),
    })),
    months: days
      .filter((day) => day.monthStart)
      .map((day) => ({
        column: day.column,
        label: formatters.value.month.format(Date.parse(day.date)),
      })),
    weeks: Math.ceil((firstWeekday + days.length) / daysPerWeek),
  }
})

const activeDays = computed(() => calendar.value.days.filter((day) => day.count > 0).length)

watch(
  [scrollArea, () => props.startDate, () => props.endDate],
  ([element], _previous, onCleanup) => {
    if (!element) return

    activeTooltipDay.value = null

    const scrollToLatest = () => {
      element.scrollLeft = element.scrollWidth - element.clientWidth
    }

    scrollToLatest()

    const observer = new ResizeObserver(scrollToLatest)

    observer.observe(element)
    if (weeks.value) observer.observe(weeks.value)
    onCleanup(() => observer.disconnect())
  },
  { flush: 'post' },
)

function formatTooltipDate(date: string): string {
  const time = Date.parse(date)

  if (locale.value !== 'en') return formatters.value.date.format(time)

  const day = new Date(time).getUTCDate()
  const suffix = englishOrdinalSuffix[englishOrdinals.select(day)] ?? 'th'

  return `${formatters.value.fullMonth.format(time)} ${day}${suffix}`
}

async function openDayTooltip(index: number, open: () => void): Promise<void> {
  activeTooltipDay.value = index
  await nextTick()
  if (activeTooltipDay.value === index) open()
}
</script>

<style scoped lang="scss">
.heatmap {
  --heatmap-tile-size: #{space(2.5)};
  --heatmap-gap: #{space(0.75)};
  --heatmap-label-height: #{space(5)};

  min-inline-size: 0;
}

.heatmap__body {
  display: grid;
  grid-template-columns: max-content minmax(0, 1fr);
  column-gap: space(2);
}

.heatmap__scroll {
  overflow-x: auto;
  scrollbar-width: thin;
}

.heatmap__weekdays,
.heatmap__weeks {
  display: grid;
  grid-template-rows: var(--heatmap-label-height) repeat(7, var(--heatmap-tile-size));
  gap: var(--heatmap-gap);
  align-items: center;
}

.heatmap__weeks {
  grid-template-columns:
    repeat(calc(var(--heatmap-weeks) - 1), var(--heatmap-tile-size))
    minmax(var(--heatmap-tile-size), max-content);
  inline-size: max-content;
  padding: space(0.5);
}

.heatmap__weekdays {
  padding-block-start: space(0.5);
}

.heatmap__month {
  grid-row: 1;
  white-space: nowrap;

  &:last-of-type {
    grid-column-end: -1;
  }
}

.heatmap__day {
  display: flex;
}

.heatmap__tile {
  display: block;
  inline-size: var(--heatmap-tile-size);
  block-size: var(--heatmap-tile-size);
  border-radius: border-radius(xs);
  background-color: color(theme, neutral, theme-alpha, 4);

  @each $level, $step in (1: 4, 2: 7, 3: 10, 4: 12) {
    &[data-level='#{$level}'] {
      background-color: color(theme, primary, theme-alpha, $step);
    }
  }
}
</style>
