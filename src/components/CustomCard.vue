<template>
  <section class="card" :aria-labelledby="id">
    <h3 :id="id" class="card__title">{{ title }}</h3>
    <p v-if="hint" class="card__hint">{{ hint }}</p>
    <slot />
  </section>
</template>

<script setup lang="ts">
import { useId } from 'vue'

defineProps<{
  title: string
  hint?: string
}>()

const id = useId()
</script>
