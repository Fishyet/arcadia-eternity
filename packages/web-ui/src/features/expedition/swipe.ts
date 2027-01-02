import type { ObjectDirective } from 'vue'

// 横向翻阅保留原生纵滚；只有收起栏接管上下滑动。
export const vSwipe: ObjectDirective<HTMLElement, ((step: number) => void) | undefined> = {
  mounted(el, { value: turn, modifiers }) {
    if (!turn) return
    const vertical = modifiers.vertical
    el.style.touchAction = vertical ? 'pan-x pinch-zoom' : 'pan-y pinch-zoom'
    let start: PointerEvent | undefined
    let dragged = false

    el.addEventListener('pointerdown', event => {
      dragged = false
      const control = (event.target as Element).closest('input, textarea, select')
      start = event.isPrimary && event.pointerType === 'touch' && !control ? event : undefined
    })
    el.addEventListener('pointercancel', () => {
      start = undefined
    })
    el.addEventListener('pointerup', event => {
      if (!start || start.pointerId !== event.pointerId) return
      const dx = start.clientX - event.clientX
      const dy = start.clientY - event.clientY
      start = undefined
      dragged = Math.hypot(dx, dy) > 10
      const distance = vertical ? dy : dx
      const drift = vertical ? dx : dy
      if (Math.abs(distance) >= 36 && Math.abs(distance) > 1.5 * Math.abs(drift)) turn(Math.sign(distance))
    })
    el.addEventListener(
      'click',
      event => {
        if (dragged && event.detail) {
          event.preventDefault()
          event.stopPropagation()
        }
      },
      true,
    )
  },
}
