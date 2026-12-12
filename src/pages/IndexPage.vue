<template>
  <q-page class="stage" :style="{ '--current': currentHex }">
    <main class="panel">
      <header class="panel__head">
        <div class="brand">
          <span class="brand__mark" aria-hidden="true"><i /><i /><i /></span>
          <h1 class="brand__name">Color Generator</h1>
          <span class="status" :class="{ 'status--live': inProgress }" role="status">
            {{ inProgress ? 'Live' : 'Paused' }}
          </span>
        </div>
        <div class="toggle" role="group" aria-label="Generation">
          <button
            type="button"
            class="toggle__btn"
            :class="{ 'is-active': inProgress }"
            :aria-pressed="inProgress"
            @click="startGeneration"
          >
            <span aria-hidden="true">▶</span> Start
          </button>
          <button
            type="button"
            class="toggle__btn"
            :class="{ 'is-active': !inProgress }"
            :aria-pressed="!inProgress"
            @click="stopGeneration"
          >
            <span aria-hidden="true">■</span> Stop
          </button>
        </div>
      </header>

      <div class="panel__body">
        <ModelStudio class="panel__wide" :primary="currentHex" :accent="accentHex" />

        <section class="current" aria-labelledby="current-title">
          <h2 id="current-title" class="label">Current generated color</h2>
          <p class="current__hex">{{ currentHex }}</p>
          <p class="current__rgb">RGB <DecimalValueLayout :decimal-value="current" /></p>

          <div class="current__visual">
            <ul class="bars" aria-label="RGB channels">
              <li v-for="channel in channels" :key="channel.name" class="bar">
                <span class="bar__value" aria-hidden="true"
                  >{{ channel.short }}: {{ channel.value }}</span
                >
                <span class="bar__track">
                  <span
                    class="bar__fill"
                    :style="{
                      height: `${(channel.value / 255) * 100}%`,
                      background: channel.color,
                    }"
                  />
                </span>
                <span class="bar__name" aria-hidden="true">{{ channel.name }}</span>
                <span class="bar__range"
                  ><span class="visually-hidden">{{ channel.name }} </span>{{ channel.value }} /
                  255</span
                >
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
          <ColorDetails :rgb="current" @copy="copy" />
        </section>

        <aside class="side">
          <section aria-labelledby="timeline-title">
            <h2 id="timeline-title" class="label">Timeline · last {{ TIMELINE_SIZE }} colors</h2>
            <p v-if="!ticks.length" class="timeline__hint">
              Press Start (or the space bar): a new color every second. Click a color to copy it.
            </p>
            <ol class="timeline">
              <li
                v-for="slot in timelineSlots"
                :key="slot.key"
                class="timeline__item"
                :aria-hidden="slot.hex ? undefined : 'true'"
              >
                <button
                  v-if="slot.hex"
                  type="button"
                  class="timeline__chip"
                  :style="{ background: slot.hex }"
                  :aria-label="`Copy ${slot.hex}`"
                  @click="copy(slot.hex)"
                />
                <span v-else class="timeline__chip is-empty" />
                <span class="timeline__hex">{{ slot.hex ?? '—' }}</span>
              </li>
            </ol>
          </section>

          <h2 class="label">Counters</h2>
          <CustomCard title="Live counter" hint="Colors generated so far">
            <CounterLayout :count="liveCount" @reset="resetLive" />
          </CustomCard>
          <CustomCard title="Delayed counter" hint="Same count, three seconds behind">
            <CounterLayout :count="delayedCount" @reset="resetDelayed" />
          </CustomCard>

          <CustomCard
            title="Custom view"
            hint="Render one of the views above, optionally three seconds behind"
          >
            <div class="controls">
              <label class="select">
                <span class="visually-hidden">View</span>
                <select v-model="selectModel">
                  <option v-for="option in selectOptions" :key="option.value" :value="option.value">
                    {{ option.label }}
                  </option>
                </select>
              </label>
              <label class="checkbox">
                <input v-model="isDelayed" type="checkbox" />
                Delayed
              </label>
            </div>
            <div class="custom-view">
              <template v-if="selectModel === 'counter'">
                <CounterLayout
                  :count="isDelayed ? delayedCount : liveCount"
                  @reset="isDelayed ? resetDelayed() : resetLive()"
                />
              </template>
              <p v-else-if="!customColor" class="custom-view__empty">
                Waiting for a color from three seconds ago…
              </p>
              <DecimalValueLayout
                v-else-if="selectModel === 'decimal'"
                :decimal-value="customColor"
              />
              <HexValueLayout v-else :decimal-value="customColor" />
            </div>
          </CustomCard>
        </aside>
      </div>
      <footer class="panel__foot">
        <span>Vue 3 · Quasar · TypeScript · Three.js</span>
        <a href="https://github.com/SvyatKlimenko/vue-color-generator" rel="noopener"
          >Source on GitHub</a
        >
        <a href="https://sviatdev.com/projects/" rel="noopener">More projects</a>
      </footer>
    </main>
    <p class="toast" :class="{ 'is-visible': toast }" role="status" aria-live="polite">
      {{ toast }}
    </p>
  </q-page>
</template>

<script setup lang="ts">
import { computed, onBeforeUnmount, onMounted, ref } from 'vue'
import CustomCard from '@/components/CustomCard.vue'
import DecimalValueLayout from '@/components/DecimalValueLayout.vue'
import HexValueLayout from '@/components/HexValueLayout.vue'
import CounterLayout from '@/components/CounterLayout.vue'
import ModelStudio from '@/components/ModelStudio.vue'
import ColorDetails from '@/components/ColorDetails.vue'
import { rgbToHex, type Rgb } from '@/utils/color'

const TIMELINE_SIZE = 12
const TICK_MS = 1000
const DELAY_MS = 3000

type View = 'decimal' | 'hex' | 'counter'

interface Tick {
  id: number
  rgb: Rgb
  hex: string
  at: number
}

// Every generated color is stored with its time. The live values read the newest tick,
// the delayed values read the newest tick that is at least three seconds old, so the
// two can never drift apart, whatever the user does with Start and Stop.
const ticks = ref<Tick[]>([])
const total = ref(0)
const now = ref(Date.now())
const inProgress = ref(false)
const liveBase = ref(0)
const delayedBase = ref(0)

const initialColor: Rgb = [91, 141, 184]
const current = computed<Rgb>(() => ticks.value[0]?.rgb ?? initialColor)
const currentHex = computed(() => rgbToHex(current.value))
// The accent of the 3D model is the color generated before the current one.
const accentHex = computed(() => ticks.value[1]?.hex ?? '#e0745b')

const recentCount = computed(() => ticks.value.filter((t) => t.at > now.value - DELAY_MS).length)
const delayedTotal = computed(() => total.value - recentCount.value)
const liveCount = computed(() => total.value - liveBase.value)
const delayedCount = computed(() => Math.max(0, delayedTotal.value - delayedBase.value))
const delayedColor = computed<Rgb | null>(
  () => ticks.value.find((t) => t.at <= now.value - DELAY_MS)?.rgb ?? null,
)

const channels = computed(() => [
  { name: 'Red', short: 'R', value: current.value[0], color: '#c75a41' },
  { name: 'Green', short: 'G', value: current.value[1], color: '#6f9a78' },
  { name: 'Blue', short: 'B', value: current.value[2], color: '#2f55b8' },
])

const timelineSlots = computed(() =>
  Array.from({ length: TIMELINE_SIZE }, (_, i) => {
    const tick = ticks.value[i]
    return { key: tick ? tick.id : `empty-${i}`, hex: tick?.hex }
  }),
)

const selectModel = ref<View>('counter')
const isDelayed = ref(false)
const selectOptions: { label: string; value: View }[] = [
  { label: 'Decimal value', value: 'decimal' },
  { label: 'Hex colored', value: 'hex' },
  { label: 'Counter', value: 'counter' },
]
const customColor = computed<Rgb | null>(() =>
  isDelayed.value ? delayedColor.value : current.value,
)

const resetLive = (): void => {
  liveBase.value = total.value
}
const resetDelayed = (): void => {
  delayedBase.value = delayedTotal.value
}

// Inclusive range, so 255 can be generated too.
const getRandomNumber = (min = 0, max = 255): number =>
  Math.floor(Math.random() * (max - min + 1)) + min

const generate = (): void => {
  const rgb: Rgb = [getRandomNumber(), getRandomNumber(), getRandomNumber()]
  total.value++
  ticks.value.unshift({ id: total.value, rgb, hex: rgbToHex(rgb), at: Date.now() })
  // Keep enough ticks for the timeline and the three-second window.
  if (ticks.value.length > TIMELINE_SIZE + 4) ticks.value.pop()
}

let generator: ReturnType<typeof setInterval> | null = null
let clock: ReturnType<typeof setInterval> | null = null

const startGeneration = (): void => {
  if (generator) return
  inProgress.value = true
  generator = setInterval(generate, TICK_MS)
}

const stopGeneration = (): void => {
  if (generator) clearInterval(generator)
  generator = null
  inProgress.value = false
}

// Copy a value and confirm it in a small toast that screen readers announce too.
const toast = ref('')
let toastTimer: ReturnType<typeof setTimeout> | null = null
const copy = async (value: string): Promise<void> => {
  try {
    await navigator.clipboard.writeText(value)
    toast.value = `Copied ${value}`
  } catch {
    toast.value = `Copy failed: select ${value} by hand`
  }
  if (toastTimer) clearTimeout(toastTimer)
  toastTimer = setTimeout(() => (toast.value = ''), 1800)
}

// Space toggles Start / Stop, except while typing or using a form control.
const onKey = (event: KeyboardEvent): void => {
  if (event.code !== 'Space' || event.repeat) return
  const target = event.target as HTMLElement | null
  if (target?.closest('input, select, textarea, button, a, [contenteditable]')) return
  event.preventDefault()
  if (inProgress.value) stopGeneration()
  else startGeneration()
}

onMounted(() => {
  clock = setInterval(() => {
    now.value = Date.now()
  }, 200)
  window.addEventListener('keydown', onKey)
})

onBeforeUnmount(() => {
  stopGeneration()
  if (clock) clearInterval(clock)
  if (toastTimer) clearTimeout(toastTimer)
  window.removeEventListener('keydown', onKey)
})
</script>
