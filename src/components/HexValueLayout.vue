<template>
  <div class="hex-value">
    <span class="hex-value__chip" :style="{ background: value }" aria-hidden="true" />
    <code class="hex-value__code">{{ value }}</code>
  </div>
</template>

<script setup lang="ts">
import { computed } from 'vue'
import { rgbToHex, type Rgb } from 'src/utils/color'

const props = defineProps<{
  decimalValue: Rgb
}>()

const value = computed(() => rgbToHex(props.decimalValue))
</script>
