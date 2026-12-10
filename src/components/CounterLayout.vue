<template>
  <div class="counter">
    <code class="counter__value">{{ String(count ?? 0).padStart(4, '0') }}</code>
    <button type="button" class="link-button" @click="count = 0">Reset</button>
  </div>
</template>

<script setup lang="ts">
const count = defineModel<number>()
</script>
