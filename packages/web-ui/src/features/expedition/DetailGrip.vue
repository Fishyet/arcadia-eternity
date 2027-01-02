<script setup lang="ts">
import { nextTick, onBeforeUnmount } from 'vue'

const collapsed = defineModel<boolean>({ required: true })
let drag:
  | {
      grid: HTMLElement
      start: number
      height: number
      max: number
      size: number
      last: number
      time: number
      speed: number
      previous: string
    }
  | undefined
let moved = false

function begin(e: PointerEvent) {
  if (!e.isPrimary || e.button !== 0) return
  const handle = e.currentTarget as HTMLButtonElement
  const panel = handle.parentElement!
  const grid = panel.closest<HTMLElement>('[data-detail-split]')!
  const rect = panel.getBoundingClientRect()
  // 留出上方筛选栏，面板只占用其下方可分配的高度。
  const list = panel.previousElementSibling!
  const top = list.getBoundingClientRect().top
  handle.setPointerCapture(e.pointerId)
  moved = false
  drag = {
    grid,
    start: e.clientY,
    height: rect.height,
    size: rect.height,
    max: Math.max(rect.height, rect.bottom - top - 144),
    last: e.clientY,
    time: e.timeStamp,
    speed: 0,
    previous: grid.style.getPropertyValue('--detail-size'),
  }
}
function move(e: PointerEvent) {
  if (!drag || !e.isPrimary) return
  const dy = e.clientY - drag.start
  if (!moved && Math.abs(dy) < 7) return
  moved = true
  const dt = Math.max(1, e.timeStamp - drag.time)
  drag.speed = (e.clientY - drag.last) / dt
  drag.time = e.timeStamp
  drag.last = e.clientY
  drag.grid.dataset.sliding = ''
  drag.size = Math.max(44, Math.min(drag.max, drag.height - dy))
  drag.grid.style.setProperty('--detail-size', drag.size + 'px')
}
function end(e: PointerEvent) {
  if (!drag || !e.isPrimary) return
  const state = drag
  drag = undefined
  if (!moved) return
  const { grid } = state
  const flick = e.timeStamp - state.time < 85 && state.speed > 1.05
  const close = state.size <= 100 || flick
  if (e.type === 'pointerup') collapsed.value = close
  // 先让 Vue 应用收起状态，再恢复用户上次停留的高度，避免退场时跳回原位。
  nextTick(() => {
    delete grid.dataset.sliding
    if (e.type === 'pointercancel' || close) grid.style.setProperty('--detail-size', state.previous)
  })
}
onBeforeUnmount(() => {
  if (drag) delete drag.grid.dataset.sliding
})
</script>

<template>
  <button
    type="button"
    class="detail-grip"
    :aria-label="collapsed ? '展开详情' : '收起详情'"
    :aria-expanded="!collapsed"
    @pointerdown="begin"
    @pointermove="move"
    @pointerup="end"
    @pointercancel="end"
    @click="(!moved || !$event.detail) && (collapsed = !collapsed)"
  >
    <span class="rim seer-window seer-window--metal" aria-hidden="true">
      <span class="seer-hex seer-hex--frame"></span>
    </span>
    <span v-if="collapsed" class="summary"><slot /></span>
  </button>
</template>

<style scoped>
button.detail-grip {
  position: static;
  align-items: center;
  justify-content: center;
  height: 44px;
  width: 100%;
  padding: 0;
  color: var(--seer-cyan);
  font: 15px/1.2 var(--seer-title);
  background: transparent;
  border: none;
  cursor: ns-resize;
  touch-action: none;
  user-select: none;
}
.detail-grip::before {
  content: '';
  position: absolute;
  top: 13px;
  width: 44px;
  height: 4px;
  border-radius: 4px;
  background: #b5edff;
}
.detail-grip[aria-expanded='false']::before {
  top: 6px;
}
.detail-grip:active::before {
  background: #70ffff;
}
.rim {
  position: absolute;
  inset: 0 0 -10px;
  --seer-wash: var(--seer-metal-top);
  --seer-surface: var(--seer-deep);
  pointer-events: none;
  z-index: -1;
}
.rim .seer-hex {
  height: 84px;
  mask-image: linear-gradient(#000a 12px, transparent 72px);
}
.summary {
  display: inline-flex;
  align-items: center;
  gap: 3px;
  padding-top: 10px;
  white-space: nowrap;
}
</style>
