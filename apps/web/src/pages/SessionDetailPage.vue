<template>
  <div class="page"><h1>Session {{ id }}</h1></div>
</template>

<script setup lang="ts">
defineProps<{
  id: string
}>()
</script>
