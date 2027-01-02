import { mount } from '@vue/test-utils'
import { expect, it } from 'vitest'
import { capacity, createHatchery, newProfile, type ExpeditionContent } from '@arcadia-eternity/expedition'
import EggHall from '../EggHall.vue'

const dilan = { id: 'dilan', starter: 'pet_dilan', egg: { tier: 'rare' } }
const content = {
  families: [dilan, ...['common', 'epic', 'legendary', 'special'].map(tier => ({ egg: { tier } }))],
  find: (key: string) => (key === dilan.id ? dilan : undefined),
  world: { name: () => '迪兰' },
} as unknown as ExpeditionContent

it('shows suspended and available eggs together when a target is unavailable or changes tier', () => {
  const profile = newProfile('saved-eggs')
  profile.serial = 3
  profile.eggs = [
    { serial: 0, tier: 'rare', source: 'candy', target: 'absent', remaining: 1 },
    { serial: 1, tier: 'common', source: 'trainer', target: 'dilan', remaining: 2 },
    { serial: 2, tier: 'rare', source: 'candy', target: 'dilan', remaining: 3 },
  ]
  const view = mount(EggHall, {
    props: { content, profile, busy: false },
    global: { stubs: { GameSettings: true, ItemIcon: true, ExpeditionImage: true } },
  })
  try {
    const rows = view.findAll('li')
    expect(rows[0].text()).toContain('#1 暂停孵化')
    expect(rows[1].text()).toContain('#2 暂停孵化')
    expect(rows[2].text()).toContain('迪兰精元蛋')
    expect(rows[2].text()).toContain('还需 3 胜')
  } finally {
    view.unmount()
  }
})

it.each([
  [17, 99, 17],
  [42, 99, 25],
  [42, 3, 3],
  [1, 99, 0],
  [42, 1, 0],
  [42, 0, 0],
])('batches %i regular tickets with %i slots into one save (%i pulls)', async (tickets, free, count) => {
  const profile = newProfile('batch')
  profile.tickets.regular = tickets
  profile.serial = capacity - free
  profile.eggs = Array.from({ length: profile.serial }, (_, serial) => ({
    serial,
    tier: 'common',
    source: 'moves',
    remaining: 1,
  }))
  const view = mount(EggHall, {
    props: { content, profile, busy: false },
    global: { stubs: { GameSettings: true, ItemIcon: true, ExpeditionImage: true, EggReveal: true } },
  })
  try {
    const selector = '.hint button'
    expect(view.get('.tickets button').attributes('disabled') !== undefined).toBe(!free)
    if (!count) {
      expect(view.find(selector).exists()).toBe(false)
      return
    }
    expect(view.get(selector).text()).toContain('普通券 ×' + count)
    await view.setProps({ busy: true })
    expect(view.get(selector).attributes('disabled')).toBeDefined()
    await view.setProps({ busy: false })
    await view.get(selector).trigger('click')
    let expected = profile
    const { draw } = createHatchery(content)
    for (let i = 0; i < count; i++) {
      expected = draw.execute(expected, ['moves', 'regular', Math.floor(Date.now() / 86400000)])
    }
    expect(view.emitted('profile')).toEqual([[expected]])
    await view.setProps({ profile: expected })
    expect(view.getComponent({ name: 'EggReveal' }).props('results')).toHaveLength(count)
  } finally {
    view.unmount()
  }
})
