<template>
  <section class="card" :aria-labelledby="id">
    <header class="card__head">
      <h2 :id="id" class="card__title">{{ title }}</h2>
      <slot name="action" />
    </header>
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
