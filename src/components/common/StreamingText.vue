<script setup lang="ts">
defineProps<{
  content: string
  isStreaming: boolean
}>()
</script>

<template>
  <span class="streaming-text">
    {{ content }}
    <span v-if="isStreaming" class="streaming-text__cursor" aria-hidden="true">|</span>
  </span>
</template>

<style scoped>
.streaming-text__cursor {
  animation: blink 1s step-end infinite;
  color: var(--color-primary);
}

@keyframes blink {
  50% {
    opacity: 0;
  }
}
</style>
