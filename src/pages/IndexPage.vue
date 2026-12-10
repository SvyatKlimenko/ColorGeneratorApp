<template>
  <q-page class="stage" :style="{ '--current': currentHex }">
    <main class="panel">
      <header class="panel__head">
        <div class="brand">
          <span class="brand__mark" aria-hidden="true"><i /><i /><i /></span>
          <h1 class="brand__name">Color Generator</h1>
          <span class="status" :class="{ 'status--live': state.inProgress }" role="status">
            {{ state.inProgress ? 'Live' : 'Paused' }}
          </span>
        </div>
        <div class="toggle" role="group" aria-label="Generation">
          <button
            type="button"
            class="toggle__btn"
            :class="{ 'is-active': state.inProgress }"
            :disabled="state.inProgress"
            @click="startGeneration"
          >
            <span aria-hidden="true">▶</span> Start
          </button>
          <button
            type="button"
            class="toggle__btn"
            :class="{ 'is-active': !state.inProgress }"
            :disabled="!state.inProgress"
            @click="stopGeneration"
          >
            <span aria-hidden="true">■</span> Stop
          </button>
        </div>
      </header>

      <div class="panel__body">
        <section class="current" aria-labelledby="current-title">
          <p id="current-title" class="label">Current generated color</p>
          <p class="current__hex" aria-live="polite">{{ currentHex }}</p>
          <p class="current__rgb">RGB <DecimalValueLayout :decimal-value="state.decimal" /></p>

          <div class="current__visual">
            <ul class="bars" aria-label="RGB channels">
              <li v-for="channel in channels" :key="channel.name" class="bar">
                <span class="bar__value">{{ channel.short }}: {{ channel.value }}</span>
                <span class="bar__track">
                  <span
                    class="bar__fill"
                    :style="{
                      height: `${(channel.value / 255) * 100}%`,
                      background: channel.color,
                    }"
                  />
                </span>
                <span class="bar__name">{{ channel.name }}</span>
                <span class="bar__range">{{ channel.value }} / 255</span>
              </li>
            </ul>
            <figure class="swatch">
              <span class="swatch__color" aria-hidden="true" />
              <figcaption>
                <strong>{{ currentHex }}</strong>
                <span>Live swatch</span>
              </figcaption>
            </figure>
          </div>
        </section>

        <aside class="side">
          <section aria-labelledby="timeline-title">
            <p id="timeline-title" class="label">Timeline · last {{ TIMELINE_SIZE }} colors</p>
            <ol class="timeline">
              <li v-for="(color, i) in timelineSlots" :key="i" class="timeline__item">
                <span
                  class="timeline__chip"
                  :class="{ 'is-empty': !color }"
                  :style="color ? { background: color } : undefined"
                />
                <span class="timeline__hex">{{ color ?? '—' }}</span>
              </li>
            </ol>
          </section>

          <p class="label">Counters</p>
          <CustomCard title="Live counter" hint="Colors generated so far">
            <CounterLayout v-model="state.count" />
          </CustomCard>
          <CustomCard title="Delayed counter" hint="Same count, three seconds behind">
            <CounterLayout v-model="state.delayedCount" />
          </CustomCard>

          <CustomCard
            title="Custom view"
            hint="Render one of the views above, optionally three seconds behind"
          >
            <div class="controls">
              <label class="select">
                <span class="visually-hidden">View</span>
                <select v-model="selectModel" @change="renderSelectedOptions">
                  <option v-for="option in selectOptions" :key="option.value" :value="option.value">
                    {{ option.label }}
                  </option>
                </select>
              </label>
              <label class="checkbox">
                <input v-model="state.isDelayed" type="checkbox" @change="renderSelectedOptions" />
                Delayed
              </label>
            </div>
            <div class="custom-view">
              <DecimalValueLayout
                v-if="selectModel === 'decimal'"
                :decimal-value="optionalModel as number[]"
              />
              <HexValueLayout
                v-if="selectModel === 'hex'"
                :decimal-value="optionalModel as number[]"
              />
              <CounterLayout v-if="selectModel === 'counter'" v-model="optionalModel as number" />
            </div>
          </CustomCard>
        </aside>
      </div>
    </main>
  </q-page>
</template>

<script setup lang="ts">
import { computed, onBeforeUnmount, reactive, ref, watch, type Ref } from 'vue'
import CustomCard from 'components/CustomCard.vue'
import DecimalValueLayout from 'components/DecimalValueLayout.vue'
import HexValueLayout from 'components/HexValueLayout.vue'
import CounterLayout from 'components/CounterLayout.vue'
import { rgbToHex } from 'src/utils/color'

const TIMELINE_SIZE = 12

interface ComponentState {
  decimal: number[]
  count: number
  delayedCount: number
  inProgress: boolean
  isDelayed: boolean
  colorsHistory: number[][]
  timeline: string[]
}

const state = reactive<ComponentState>({
  decimal: [91, 141, 184],
  count: 0,
  delayedCount: 0,
  inProgress: false,
  isDelayed: false,
  colorsHistory: [],
  timeline: [],
})

const currentHex = computed(() => rgbToHex(state.decimal))

const channels = computed(() => [
  { name: 'Red', short: 'R', value: state.decimal[0] ?? 0, color: '#e0745b' },
  { name: 'Green', short: 'G', value: state.decimal[1] ?? 0, color: '#86b08f' },
  { name: 'Blue', short: 'B', value: state.decimal[2] ?? 0, color: '#2f55b8' },
])

const timelineSlots = computed(() =>
  Array.from({ length: TIMELINE_SIZE }, (_, i) => state.timeline[i]),
)

const selectModel: Ref<'decimal' | 'hex' | 'counter'> = ref('counter')
const selectOptions = [
  { label: 'Decimal value', value: 'decimal' },
  { label: 'Hex colored', value: 'hex' },
  { label: 'Counter', value: 'counter' },
]

const optionalModel: Ref<number | number[]> = ref(0)

type Timer = ReturnType<typeof setInterval>

let interval: Timer | null = null
let delayedInterval: Timer | null = null
let delayedStart: Timer | null = null
let stopTimeout: Timer | null = null

// Inclusive range, so 255 can be generated too.
const getRandomNumber = (min = 0, max = 255): number =>
  Math.floor(Math.random() * (max - min + 1)) + min

const randomizeDecimal = (): void => {
  state.decimal = Array.from({ length: 3 }, () => getRandomNumber())
  state.colorsHistory.push([...state.decimal])
  if (state.colorsHistory.length > 4) state.colorsHistory.shift()
  state.timeline.unshift(rgbToHex(state.decimal))
  if (state.timeline.length > TIMELINE_SIZE) state.timeline.pop()
}

// The value three seconds ago is the oldest of the last four colors.
const delayedColor = (): number[] =>
  state.colorsHistory.length > 3 && state.colorsHistory[0] ? state.colorsHistory[0] : [0, 0, 0]

const getDefaultValue = (): number | number[] => {
  if (selectModel.value !== 'counter') return state.isDelayed ? delayedColor() : state.decimal
  if (state.isDelayed) return state.colorsHistory.length > 3 ? state.delayedCount : 0
  return state.count
}

const toggleSelectedValue = (): number | number[] => {
  if (selectModel.value !== 'counter') return state.isDelayed ? delayedColor() : state.decimal
  if (state.isDelayed) {
    return state.colorsHistory.length > 3 && typeof optionalModel.value === 'number'
      ? optionalModel.value + 1
      : 0
  }
  return (optionalModel.value as number) + 1
}

const renderSelectedOptions = (): void => {
  optionalModel.value = getDefaultValue()
}

const startGeneration = (): void => {
  if (stopTimeout) clearTimeout(stopTimeout)
  if (delayedInterval) clearInterval(delayedInterval)
  state.inProgress = true
  interval = setInterval(() => {
    randomizeDecimal()
    state.count++
  }, 1000)
  delayedStart = setTimeout(() => {
    delayedInterval = setInterval(() => {
      state.delayedCount++
    }, 1000)
  }, 3000)
}

const stopGeneration = (): void => {
  if (interval) clearInterval(interval)
  interval = null
  state.inProgress = false
  stopTimeout = setTimeout(() => {
    if (delayedInterval) clearInterval(delayedInterval)
    delayedInterval = null
  }, 3000)
}

onBeforeUnmount(() => {
  for (const timer of [interval, delayedInterval, delayedStart, stopTimeout]) {
    if (timer) clearTimeout(timer)
  }
})

watch(
  () => state.decimal,
  () => {
    optionalModel.value = toggleSelectedValue()
  },
)
</script>
