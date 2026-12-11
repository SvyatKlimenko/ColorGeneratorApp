<template>
  <section class="details" aria-labelledby="details-title">
    <h2 id="details-title" class="label">Color details</h2>
    <dl class="details__values">
      <div>
        <dt>HEX</dt>
        <dd>
          <button type="button" class="copy" @click="emit('copy', hex)">
            {{ hex }} <span class="copy__hint">Copy</span>
          </button>
        </dd>
      </div>
      <div>
        <dt>RGB</dt>
        <dd>
          <button type="button" class="copy" @click="emit('copy', rgbText)">
            {{ rgbText }} <span class="copy__hint">Copy</span>
          </button>
        </dd>
      </div>
      <div>
        <dt>HSL</dt>
        <dd>
          <button type="button" class="copy" @click="emit('copy', hslText)">
            {{ hslText }} <span class="copy__hint">Copy</span>
          </button>
        </dd>
      </div>
    </dl>

    <h3 class="details__sub">Text contrast (WCAG)</h3>
    <ul class="contrast">
      <li v-for="item in contrast" :key="item.name" class="contrast__item">
        <span class="contrast__sample" :style="{ background: hex, color: item.text }">Aa</span>
        <span class="contrast__text">
          <strong>{{ item.ratio.toFixed(2) }}:1</strong>
          <span>{{ item.name }} text</span>
        </span>
        <span class="contrast__badge" :class="`is-${item.levelClass}`">{{ item.level }}</span>
      </li>
    </ul>

    <h3 class="details__sub">Harmonies</h3>
    <ul class="harmony">
      <li v-for="item in harmonies" :key="item.name">
        <button
          type="button"
          class="harmony__chip"
          :style="{ background: item.hex }"
          :aria-label="`Copy ${item.name} ${item.hex}`"
          @click="emit('copy', item.hex)"
        />
        <span class="harmony__name">{{ item.name }}</span>
        <span class="harmony__hex">{{ item.hex }}</span>
      </li>
    </ul>
  </section>
</template>

<script setup lang="ts">
import { computed } from 'vue'
import { contrastRatio, harmony, rgbToHex, rgbToHsl, wcagLevel, type Rgb } from 'src/utils/color'

const props = defineProps<{ rgb: Rgb }>()
const emit = defineEmits<{ copy: [value: string] }>()

const hex = computed(() => rgbToHex(props.rgb))
const rgbText = computed(() => `rgb(${props.rgb.join(', ')})`)
const hslText = computed(() => {
  const [h, s, l] = rgbToHsl(props.rgb)
  return `hsl(${h} ${s}% ${l}%)`
})

const contrast = computed(() =>
  [
    { name: 'White', text: '#ffffff', rgb: [255, 255, 255] as Rgb },
    { name: 'Black', text: '#111111', rgb: [17, 17, 17] as Rgb },
  ].map((item) => {
    const ratio = contrastRatio(props.rgb, item.rgb)
    const level = wcagLevel(ratio)
    return { ...item, ratio, level, levelClass: level.replace(' ', '-').toLowerCase() }
  }),
)

const harmonies = computed(() => harmony(props.rgb))
</script>
