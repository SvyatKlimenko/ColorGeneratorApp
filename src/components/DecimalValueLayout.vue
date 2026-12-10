<template>
  <code class="decimal-value">{{ value }}</code>
</template>

<script setup lang="ts">
import { computed } from 'vue'
import type { Rgb } from 'src/utils/color'

const props = defineProps<{
  decimalValue: Rgb
}>()

const value = computed(() => props.decimalValue.join(' '))
</script>
