<template>
  <div class="counter">
    <code class="counter__value">{{ String(count).padStart(4, '0') }}</code>
    <button type="button" class="link-button" @click="emit('reset')">Reset</button>
  </div>
</template>

<script setup lang="ts">
defineProps<{ count: number }>()
const emit = defineEmits<{ reset: [] }>()
</script>
