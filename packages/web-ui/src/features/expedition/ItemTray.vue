<script setup lang="ts">
import { vSwipe } from './swipe'
import { computed, ref, watch } from 'vue'
import type { Capsule } from '@arcadia-eternity/expedition'
import SeerTooltip from '@/components/SeerTooltip.vue'
import CapsuleArt from './CapsuleArt.vue'
const props = defineProps<{
  portrait?: boolean
  items: readonly { key: Capsule; name: string; detail: string; quantity: number; enabled: boolean }[]
}>()
const emit = defineEmits<{ use: [key: Capsule] }>()
const size = 9
function turn(step: number) {
  page.value = Math.max(0, Math.min(last.value, page.value + step))
}
const page = ref(0)
const last = computed(() => Math.max(0, Math.ceil(props.items.length / size) - 1))
watch(last, n => {
  page.value = Math.min(n, page.value)
})
const slots = computed(() => Array.from({ length: size }, (_, i) => props.items[page.value * size + i]))
</script>
<template>
  <div v-if="portrait" class="pocket seer-scroll">
    <button
      v-for="item in items"
      :key="item.key"
      class="seer-slot"
      type="button"
      :disabled="!item.enabled"
      @click="emit('use', item.key)"
    >
      <CapsuleArt :item="item.key" />
      <b>×{{ item.quantity }}</b>
      <strong>{{ item.name }}</strong>
      <small>{{ item.detail }}</small>
    </button>
  </div>
  <div v-else class="tray" v-swipe="turn">
    <button class="arrow" aria-label="上一页胶囊" :disabled="page === 0" @click="turn(-1)"></button>
    <div v-for="(item, i) of slots" :key="i" class="cell">
      <SeerTooltip v-if="item" :key="item.key" portal position="top" class="capsule-hint">
        <template #trigger>
          <button
            type="button"
            :aria-label="item.name + ' × ' + item.quantity"
            :aria-description="item.detail"
            :aria-disabled="!item.enabled"
            @click="item.enabled && emit('use', item.key)"
          >
            <CapsuleArt :item="item.key" />
            <b v-if="item.quantity > 1">{{ item.quantity }}</b>
          </button>
        </template>
        <strong class="capsule-name">{{ item.name }}</strong>
        {{ item.detail }}
      </SeerTooltip>
      <span v-else aria-hidden="true">?</span>
    </div>
    <button class="arrow next" aria-label="下一页胶囊" :disabled="page === last" @click="turn(1)"></button>
  </div>
</template>
<style scoped>
.pocket {
  display: flex;
  flex-wrap: wrap;
  justify-content: center;
  align-content: safe center;
  gap: 8px;
  max-height: 100%;
  overflow-y: auto;
  font-size: 14px;
}
.pocket button {
  flex: 1 0 104px;
  max-width: min(12.2em, 186px);
  position: relative;
  padding: 6px 3px 8px;
  gap: 3px;
  font: 1em/1.25 var(--battle-body);
}
.pocket:has(> :nth-child(5)) button {
  max-width: min(calc((100% - 16px) / 3), 186px);
}
.pocket .capsule-art {
  width: 44px;
  height: 44px;
}
.pocket b {
  position: absolute;
  top: 5px;
  right: 6px;
  font: 1em var(--seer-number);
  color: var(--seer-gold);
}
.pocket small {
  color: var(--seer-light);
  font-size: 0.88em;
}
.capsule-name {
  display: block;
  color: var(--battle-gold);
}
/* FramePlayer ItemPanel: 60px slots, 73px pitch, second row 20px lower. */
.tray {
  max-width: 928px;
  margin: auto;
  display: grid;
  grid-template-columns: 15fr repeat(9, 60fr) 11fr;
  column-gap: calc(100% * 13 / 696);
  aspect-ratio: 696 / 70;
  align-items: start;
  isolation: isolate;
}
.cell {
  position: relative;
  aspect-ratio: 1;
  border-radius: 16.67%;
  background: #0e1525;
  box-shadow: inset 0 0 0 1.3px #3ee;
  display: grid;
  place-items: center;
}
.cell::before {
  content: '';
  position: absolute;
  inset: 1px;
  border-radius: inherit;
  background: linear-gradient(135deg, #ccffff4d 0%, transparent 48%);
  mask: radial-gradient(ellipse 92% 115% at 108% 105%, transparent 99%, #000);
}
.cell:nth-child(odd) {
  transform: translateY(33.333%);
}
.cell > span {
  color: #66e9f799;
  font: 900 57px/1 sans-serif;
  transform: rotate(-10deg);
}
.cell .capsule-hint {
  position: absolute;
  inset: 0;
  border-radius: inherit;
}
.cell button {
  position: absolute;
  inset: 0;
  border-radius: inherit;
  cursor: pointer;
}
.cell .capsule-art {
  width: 100%;
  height: 100%;
}
.cell b {
  position: absolute;
  bottom: 0;
  right: 1px;
  font: 21px/1 var(--battle-number);
  color: white;
  paint-order: stroke fill;
  -webkit-text-stroke: 3px #041020;
}
.cell [aria-disabled='true'] {
  cursor: default;
}
[aria-disabled='true'] .capsule-art {
  filter: grayscale(0.8);
  opacity: 0.65;
}
.arrow {
  display: grid;
  place-items: center;
  align-self: stretch;
  cursor: pointer;
  transform: translateY(26%);
}
.arrow::before {
  content: '';
  width: 18px;
  aspect-ratio: 13 / 27;
  clip-path: polygon(100% 0, 100% 30%, 59% 50%, 100% 70%, 100% 100%, 0 50%);
  background: #52e5f9;
}
.next {
  transform: translateY(7%) scaleX(-1);
}
.arrow:enabled:hover::before {
  background: #9ef1fa;
  scale: 1.1;
}
.arrow:disabled {
  cursor: default;
}
</style>
