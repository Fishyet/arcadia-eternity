<script setup lang="ts">
import { ref, useTemplateRef, watch } from 'vue'

const props = defineProps<{ modelValue: number; count: number }>()
const emit = defineEmits<{ 'update:modelValue': [index: number] }>()
const rail = useTemplateRef('rail')
const position = ref<number>()
let start: { x: number; y: number; width: number; pos: number; time: number } | undefined
let dragged = false

function down(e: PointerEvent) {
  if (!e.isPrimary || e.button || props.count < 2) return
  dragged = false
  const track = rail.value!
  const { width, left } = track.getBoundingClientRect()
  const parent = track.parentElement!.getBoundingClientRect()
  // 接住尚未结束的过渡，按实际屏幕坐标拖动，不依赖战斗画布的缩放倍数。
  start = {
    x: e.clientX,
    y: e.clientY,
    width,
    pos: (parent.left + (parent.width - width) / 2 - left) / width,
    time: e.timeStamp,
  }
}
function move(e: PointerEvent) {
  if (!start || !e.isPrimary) return
  const x = e.clientX - start.x
  const y = e.clientY - start.y
  if (!dragged) {
    if (Math.max(Math.abs(x), Math.abs(y)) < 7) return
    if (Math.abs(x) <= Math.abs(y)) {
      start = undefined
      return
    }
    dragged = true
    rail.value!.setPointerCapture(e.pointerId)
  }
  const raw = start.pos - x / start.width
  const bounded = Math.max(0, Math.min(props.count - 1, raw))
  position.value = bounded + (raw - bounded) * 0.15
}
function finish(e: PointerEvent) {
  if (!start || !e.isPrimary) return
  const travel = (start.x - e.clientX) / start.width
  const flick = e.timeStamp - start.time < 200 && Math.abs(travel) > 0.055
  const target = Math.abs(travel) > 0.2 || flick ? props.modelValue + Math.sign(travel) : props.modelValue
  position.value = start = undefined
  if (dragged && e.type === 'pointerup') emit('update:modelValue', Math.min(props.count - 1, Math.max(0, target)))
}
function click(e: MouseEvent) {
  if (dragged && e.detail) {
    e.stopPropagation()
    e.preventDefault()
  }
}
watch(
  () => props.count,
  () => {
    position.value = start = undefined
  },
)
</script>
<template>
  <div
    class="seer-page-track"
    :class="{ single: count < 2 }"
    @pointerdown="down"
    @pointermove="move"
    @pointerup="finish"
    @pointercancel="finish"
    @click.capture="click"
    @dragstart.prevent
  >
    <div
      class="strip"
      ref="rail"
      :class="{ dragging: position !== undefined }"
      :style="{ transform: 'translate3d(' + -100 * (position ?? modelValue) + '%,0,0)' }"
    >
      <slot />
    </div>
  </div>
</template>
<style scoped>
.seer-page-track {
  justify-content: center;
  display: flex;
  min-height: 0;
  overflow: clip;
  user-select: none;
}
.seer-page-track:not(.single) {
  clip-path: inset(0 min(4px, var(--page-peek, 16px)));
}
/* 浏览器只向上查找到最近的滚动容器，内嵌的纵滚区也要声明方向。 */
.seer-page-track,
.strip :deep(.seer-scroll-compact) {
  touch-action: pan-y pinch-zoom;
}
.strip {
  display: flex;
  width: calc(100% - 2 * var(--page-peek, 16px));
  transition: transform 0.225s cubic-bezier(0.2, 0.72, 0.22, 1);
}
.single .strip {
  width: 100%;
}
.strip > :slotted(*) {
  flex: 0 0 100%;
  min-width: 0;
}
.dragging {
  transition: none;
}
@media (prefers-reduced-motion: reduce) {
  .strip {
    transition: none;
  }
}
</style>
