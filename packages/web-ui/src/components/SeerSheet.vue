<script setup lang="ts">
import { nextTick, onMounted, ref, useTemplateRef, watch } from 'vue'
const props = defineProps<{ title: string; step?: number; nested?: boolean; fixed?: boolean }>()
const emit = defineEmits<{ close: []; back: [] }>()
const sheet = useTemplateRef('sheet')
const expanded = ref(false)
watch([() => props.step, () => props.title, expanded], async () => {
  const el = sheet.value!
  const from = el.offsetHeight
  await nextTick()
  el.getAnimations()
    .find(a => a.id === 'resize')
    ?.cancel()
  const to = el.offsetHeight
  if (from !== to && !matchMedia('(prefers-reduced-motion: reduce)').matches)
    el.animate([{ height: from + 'px' }, { height: to + 'px' }], { id: 'resize', duration: 210, easing: 'ease-out' })
})

function back() {
  if (props.nested) emit('back')
  else emit('close')
}

// 手势起点决定归属：已经滚动的内容只交给浏览器，横向手势留给分页。
let drag: { x: number; y: number; time: number; last: number; height: number; speed: number; grip: boolean } | undefined
let suppressClick = false
const dragging = ref(false)
const offset = ref(0)
function begin(e: Touch | PointerEvent, time: number) {
  suppressClick = false
  const target = e.target as HTMLElement
  for (let el = target; el !== sheet.value; el = el.parentElement!) {
    if (el.scrollTop > 0 || el.matches('input, textarea, select')) return
  }
  drag = {
    x: e.clientX,
    y: e.clientY,
    last: e.clientY,
    time,
    speed: 0,
    height: sheet.value!.getBoundingClientRect().height,
    grip: !!target.closest('.grip'),
  }
}
function move(e: Touch | PointerEvent, event: Event) {
  if (!drag) return
  const dx = e.clientX - drag.x
  const dy = e.clientY - drag.y
  if (!dragging.value) {
    if (Math.max(Math.abs(dx), Math.abs(dy)) < 7) return
    if (!event.cancelable || Math.abs(dx) >= Math.abs(dy) || (!drag.grip && dy < 0)) {
      drag = undefined
      return
    }
    suppressClick = true
    dragging.value = true
  }
  event.preventDefault()
  const dt = Math.max(1, event.timeStamp - drag.time)
  drag.speed = (e.clientY - drag.last) / dt
  drag.last = e.clientY
  drag.time = event.timeStamp
  offset.value = Math.max(0, dy / drag.height)
}
function finish(event: Event, cancelled = false) {
  const current = drag
  drag = undefined
  if (!current || !dragging.value) return
  dragging.value = false
  const velocity = event.timeStamp - current.time < 90 ? current.speed : 0
  const close = offset.value > 0.32 || (offset.value > 0.055 && velocity > 0.55)
  if (!cancelled && close) {
    emit('close')
    return
  }
  offset.value = 0
  if (!cancelled && !props.fixed && current.grip && current.last < current.y - 20) expanded.value = true
}
function mouseDown(e: PointerEvent) {
  if (e.pointerType === 'touch' || e.button !== 0) return
  ;(e.currentTarget as HTMLElement).setPointerCapture(e.pointerId)
  begin(e, e.timeStamp)
}
function touchMove(e: TouchEvent) {
  if (e.touches.length !== 1) finish(e, true)
  else move(e.touches[0], e)
}
function gripClick(e: MouseEvent) {
  if (e.detail && suppressClick) return
  emit('close')
}
onMounted(() => sheet.value!.focus({ preventScroll: true }))
</script>

<template>
  <div class="seer-shade" @click.self="emit('close')">
    <section
      ref="sheet"
      class="seer-sheet"
      :class="{ expanded, dragging }"
      :style="{ '--sheet-offset': offset * 100 + '%' }"
      role="dialog"
      aria-modal="true"
      :aria-label="title"
      tabindex="-1"
      @keydown.esc.stop.prevent="back"
      @touchstart.passive="$event.touches.length === 1 && begin($event.touches[0], $event.timeStamp)"
      @touchmove="touchMove"
      @touchend="finish($event)"
      @touchcancel="finish($event, true)"
    >
      <button
        type="button"
        class="grip"
        aria-label="关闭详情"
        @pointerdown="mouseDown"
        @pointermove="$event.pointerType !== 'touch' && move($event, $event)"
        @pointerup="$event.pointerType !== 'touch' && finish($event)"
        @pointercancel="$event.pointerType !== 'touch' && finish($event, true)"
        @click="gripClick"
      ></button>
      <button v-if="nested" type="button" class="back" aria-label="返回" @click="emit('back')">‹</button>
      <slot :expanded="expanded" />
    </section>
  </div>
</template>

<style scoped>
.seer-drawer-enter-active,
.seer-drawer-leave-active {
  transition: opacity var(--slide-time) ease;
}
.seer-drawer-enter-active {
  --slide-time: 230ms;
}
.seer-drawer-leave-active {
  --slide-time: 210ms;
  transition-timing-function: cubic-bezier(0.8, 0, 1, 1);
}
.seer-drawer-enter-active .seer-sheet {
  transition: transform var(--slide-time) cubic-bezier(0.2, 0.72, 0.22, 1);
}
.seer-drawer-leave-active .seer-sheet {
  transition: transform var(--slide-time) cubic-bezier(0.32, 0, 0.68, 1);
}
.seer-drawer-enter-from,
.seer-drawer-leave-to {
  opacity: 0;
}
.seer-drawer-enter-from .seer-sheet,
.seer-drawer-leave-to .seer-sheet {
  transform: translateY(100%);
}
.seer-shade {
  position: absolute;
  inset: 0;
  z-index: 95;
  display: flex;
  align-items: end;
  justify-content: center;
  background: linear-gradient(transparent 24%, #00091890);
}
.seer-sheet {
  transform: translateY(var(--sheet-offset));
  transition: transform 225ms cubic-bezier(0.2, 0.72, 0.22, 1);
  width: min(100%, 420px);
  display: flex;
  flex-direction: column;
  max-height: calc(100% - 12px);
  position: relative;
  outline: none;
  overflow: hidden;
  padding-bottom: max(8px, env(safe-area-inset-bottom));
  border: 1px solid #54dbea;
  border-bottom: 0;
  border-radius: 18px 18px 0 0;
  background: var(--seer-deep);
  box-shadow:
    0 -4px 11px #0007,
    inset 0 2px #b7f9ff78,
    inset 0 5px #152d45;
  font: 13px/1.55 var(--seer-body);
  color: #e4f6ff;
}
.seer-sheet .grip {
  flex: none;
  width: 100%;
  height: 32px;
  touch-action: none;
  cursor: ns-resize;
}
.seer-sheet .grip:after {
  content: '';
  display: block;
  margin: auto;
  width: 44px;
  height: 4px;
  border-radius: 4px;
  background: #b5edff;
}
/* 松手关闭时 Vue 可能保留 dragging，退场过渡应优先。 */
.seer-sheet:where(.dragging) {
  transition: none;
}
.grip,
.back {
  background: transparent;
  border: none;
  padding: 0;
}
.grip:active::after {
  background: #70ffff;
  width: 52px;
}
.back {
  position: absolute;
  top: 0;
  left: 4px;
  width: 40px;
  height: 40px;
  color: #79eeff;
  font-size: 32px;
  line-height: 1;
}
@media (pointer: coarse) {
  .seer-sheet :deep(.seer-scroll-compact) {
    scrollbar-width: none;
  }
}
@media (prefers-reduced-motion: reduce) {
  .seer-shade,
  .seer-sheet {
    transition: none !important;
  }
}
</style>
