<template>
  <div
    v-if="plotPoints.length"
    ref="chart"
    class="line-chart"
    :style="{ '--line-chart-y-intervals': intervalCount }"
    role="group"
    :aria-label="label"
  >
    <GridBox class="line-chart__axes" :class="{ 'has-y-labels': showYLabels }" :gap="0" :gap-x="2">
      <GridBox
        v-if="showYLabels"
        class="line-chart__scale"
        :gap="0"
        align-items="center"
        justify-items="end"
        aria-hidden="true"
      >
        <InlineText
          v-for="tick in ticks"
          :key="tick.value"
          size="sm"
          tone="primary"
          weight="semibold"
        >
          {{ n(tick.value) }}
        </InlineText>
      </GridBox>

      <div ref="scrollArea" class="line-chart__scroll">
        <div ref="track" class="line-chart__track">
          <div class="line-chart__plot">
            <svg viewBox="0 0 100 100" preserveAspectRatio="none" aria-hidden="true">
              <line
                v-for="tick in ticks"
                :key="tick.value"
                class="line-chart__gridline"
                x1="0"
                x2="100"
                :y1="tick.position"
                :y2="tick.position"
                vector-effect="non-scaling-stroke"
              />
              <polygon v-if="plotPoints.length > 1" class="line-chart__area" :points="area" />
              <polyline
                class="line-chart__line"
                :points="line"
                vector-effect="non-scaling-stroke"
              />
            </svg>

            <div
              v-for="point in plotPoints"
              :key="point.date"
              class="line-chart__point"
              :style="{ left: `${point.x}%`, top: `${point.y}%` }"
            >
              <BaseTooltip>
                <template #trigger="{ triggerAttrs }">
                  <span
                    v-bind="triggerAttrs"
                    class="line-chart__marker"
                    tabindex="0"
                    role="img"
                    :aria-label="point.label"
                  ></span>
                </template>
                {{ point.label }}
              </BaseTooltip>
            </div>
          </div>

          <GridBox v-if="showXLabels" :gap="0" class="line-chart__months" aria-hidden="true">
            <FlexBox
              v-for="tick in plotPoints"
              :key="tick.date"
              class="line-chart__month-anchor"
              :style="{ insetInlineStart: `${tick.x}%`, width: '0' }"
              justify-content="center"
            >
              <InlineText class="line-chart__month" size="sm" tone="primary" weight="semibold">
                {{ tick.month }}
              </InlineText>
            </FlexBox>
          </GridBox>
        </div>
      </div>
    </GridBox>
  </div>

  <BlockText v-else size="sm" tone="secondary">{{ t('library.lineChart.empty') }}</BlockText>
</template>

<script setup lang="ts">
import { computed, ref, watch } from 'vue'
import { useI18n } from 'vue-i18n'
import FlexBox from '@/library/components/flex/FlexBox.vue'
import GridBox from '@/library/components/grid/GridBox.vue'
import BlockText from '@/library/components/text/BlockText.vue'
import InlineText from '@/library/components/text/InlineText.vue'
import BaseTooltip from '@/library/components/tooltips/BaseTooltip.vue'
import { isValidIsoDate, normalizeDateTimeLocale } from '@/shared/helpers/date'

const {
  label,
  points,
  yIntervals,
  yMax,
  showXLabels = true,
  showYLabels = true,
} = defineProps<{
  label: string
  points: ReadonlyArray<{ date: string; value: number }>
  yIntervals?: number
  yMax?: number
  showXLabels?: boolean
  showYLabels?: boolean
}>()

const { t, n, locale } = useI18n()
const intervalCount = computed(() =>
  yIntervals !== undefined && Number.isSafeInteger(yIntervals) && yIntervals > 0 ? yIntervals : 4,
)
const chart = ref<HTMLElement | null>(null)
const scrollArea = ref<HTMLElement | null>(null)
const track = ref<HTMLElement | null>(null)

const series = computed(() =>
  points
    .filter(({ date, value }) => isValidIsoDate(date) && Number.isFinite(value) && value >= 0)
    .map((point) => ({ ...point, timestamp: Date.parse(point.date) }))
    .sort((first, second) => first.timestamp - second.timestamp),
)

const axisMax = computed(() => {
  const max = series.value.reduce((highest, point) => Math.max(highest, point.value), 0)

  if (yMax !== undefined && Number.isFinite(yMax) && yMax > 0 && yMax >= max) return yMax

  const interval = Math.max(1, max / intervalCount.value)
  const magnitude = 10 ** Math.floor(Math.log10(interval))

  return Math.ceil(interval / magnitude) * magnitude * intervalCount.value
})

const ticks = computed(() =>
  Array.from({ length: intervalCount.value + 1 }, (_, index) => ({
    value: ((intervalCount.value - index) / intervalCount.value) * axisMax.value,
    position: (index / intervalCount.value) * 100,
  })),
)

const dateFormatter = computed(
  () =>
    new Intl.DateTimeFormat(normalizeDateTimeLocale(locale.value), {
      month: 'long',
      year: 'numeric',
      timeZone: 'UTC',
    }),
)

const plotPoints = computed(() => {
  const samples = series.value
  const start = samples[0]?.timestamp ?? 0
  const end = samples[samples.length - 1]?.timestamp ?? start
  const max = axisMax.value

  return samples.map(({ date, timestamp, value }) => ({
    date,
    x: end === start ? 50 : ((timestamp - start) / (end - start)) * 100,
    y: 100 - (value / max) * 100,
    month: `${date.slice(5, 7)}/${date.slice(2, 4)}`,
    label: t('library.lineChart.point', {
      date: dateFormatter.value.format(timestamp),
      value: n(value),
    }),
  }))
})

const line = computed(() => plotPoints.value.map(({ x, y }) => `${x},${y}`).join(' '))
const area = computed(() => `${line.value} 100,100 0,100`)

watch(
  [chart, scrollArea, track, plotPoints, ticks, () => showXLabels, () => showYLabels],
  ([root, element, content, samples], _previous, onCleanup) => {
    if (!root || !element || !content) return

    const months = Array.from(content.querySelectorAll<HTMLElement>('.line-chart__month'))
    const scale = Array.from(root.querySelectorAll<HTMLElement>('.line-chart__scale span'))
    const marker = content.querySelector<HTMLElement>('.line-chart__marker')
    const shortestStep = samples.reduce((shortest, { x }, index) => {
      const previous = samples[index - 1]
      const step = (x - (previous?.x ?? x)) / 100

      return step > 0 ? Math.min(shortest, step) : shortest
    }, 1)

    const measureAndScroll = () => {
      const markerSize = marker?.getBoundingClientRect()
      const markerWidth = markerSize?.width ?? 0
      const labelWidths = months.map((month) => month.getBoundingClientRect().width)
      const scaleHeights = scale.map((label) => label.getBoundingClientRect().height)
      const blockInset = Math.max(markerSize?.height ?? 0, ...scaleHeights) / 2
      const startInset = Math.max(markerWidth, labelWidths[0] ?? 0) / 2
      const endInset = Math.max(markerWidth, labelWidths[labelWidths.length - 1] ?? 0) / 2

      root.style.setProperty('--line-chart-block-inset', `${blockInset}px`)
      content.style.setProperty('--line-chart-start-inset', `${startInset}px`)
      content.style.setProperty('--line-chart-end-inset', `${endInset}px`)
      content.style.setProperty(
        '--line-chart-tick-width',
        `${Math.max(markerWidth, ...labelWidths)}px`,
      )
      element.scrollLeft = element.scrollWidth - element.clientWidth
    }

    content.style.setProperty('--line-chart-step-count', String(1 / shortestStep))
    measureAndScroll()

    const observer = new ResizeObserver(measureAndScroll)

    observer.observe(element)
    observer.observe(content)
    for (const label of [...months, ...scale]) observer.observe(label)
    if (marker) observer.observe(marker)
    onCleanup(() => observer.disconnect())
  },
  { flush: 'post' },
)
</script>

<style scoped lang="scss">
.line-chart {
  --line-chart-interval-height: #{space(11)};
  --line-chart-plot-height: calc(var(--line-chart-y-intervals) * var(--line-chart-interval-height));
  --line-chart-block-inset: 0px;

  min-inline-size: 0;
}

.line-chart__axes.has-y-labels {
  grid-template-columns: max-content minmax(0, 1fr);
}

.line-chart .line-chart__scale {
  grid-auto-rows: 0;
  row-gap: var(--line-chart-interval-height);
  align-self: start;
  margin-block-start: var(--line-chart-block-inset);
}

.line-chart__scroll {
  overflow-x: auto;
  scrollbar-width: thin;
}

.line-chart__track {
  min-inline-size: calc(
    (var(--line-chart-tick-width, 0px) + #{space(2)}) * var(--line-chart-step-count, 1) +
      var(--line-chart-start-inset, 0px) + var(--line-chart-end-inset, 0px)
  );
  padding-block-start: var(--line-chart-block-inset);
  padding-inline: var(--line-chart-start-inset, 0px) var(--line-chart-end-inset, 0px);
}

.line-chart__plot {
  position: relative;
  block-size: var(--line-chart-plot-height);
  margin-block-end: var(--line-chart-block-inset);

  svg {
    position: absolute;
    inset: 0;
    inline-size: 100%;
    block-size: 100%;
    overflow: visible;
  }
}

.line-chart__gridline {
  stroke: color(border, subtle);
  stroke-dasharray: 3 3;
}

.line-chart__area {
  fill: color(theme, primary, theme-alpha, 3);
}

.line-chart__line {
  fill: none;
  stroke: color(theme, primary, theme, 9);
  stroke-width: 2;
  stroke-linecap: round;
  stroke-linejoin: round;
}

.line-chart__point {
  position: absolute;
  display: flex;
  transform: translate(-50%, -50%);

  &:hover,
  &:focus-within {
    z-index: 1;
  }
}

.line-chart__marker {
  display: grid;
  place-items: center;
  inline-size: space(5);
  block-size: space(5);
  border-radius: border-radius(pill);

  &::after {
    content: '';
    inline-size: space(1.5);
    block-size: space(1.5);
    border-radius: inherit;
    background: color(theme, primary, theme, 9);
  }

  &:focus-visible {
    outline: 2px solid color(theme, primary, theme, 9);
    outline-offset: -2px;
  }
}

.line-chart__month-anchor {
  grid-area: 1 / 1;
  position: relative;
}

.line-chart__month {
  flex: none;
  white-space: nowrap;
}
</style>
