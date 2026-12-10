<template>
  <code class="decimal-value">{{ value }}</code>
</template>

<script setup lang="ts">
import { computed } from 'vue'

const props = defineProps<{
  decimalValue: number[]
}>()

const value = computed(() => props.decimalValue.join(' '))
</script>
