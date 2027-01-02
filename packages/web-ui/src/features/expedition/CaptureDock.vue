<script setup lang="ts">
import SeerButton from '@/components/SeerButton.vue'
import { computed, provide, ref, watch } from 'vue'
import { battleTooltipsDisabledKey } from '@/symbol/battleTooltip'
import { joiningMember, openingMember, type ExpeditionContent } from '@arcadia-eternity/expedition'
import ExpeditionMemberHeader from './ExpeditionMemberHeader.vue'
import ExpeditionBag from './ExpeditionBag.vue'
import ExpeditionSelection from './ExpeditionSelection.vue'
import BagSlots from './BagSlots.vue'
import { skillName } from './labels'
import ItemTray from './ItemTray.vue'
import { capsuleChoices, type Capsule, type Run } from '@arcadia-eternity/expedition'
import PetIcon from '@/components/PetIcon.vue'
import { useGameDataStore } from '@/stores/gameData'
// The result overlay blocks the battlefield's hints, not the capture controls inside it.
provide(battleTooltipsDisabledKey, ref(false))
const data = useGameDataStore()
const props = defineProps<{ run: Run; portrait?: boolean; busy: boolean; content: ExpeditionContent }>()
const emit = defineEmits<{ throw: [key: Capsule]; pass: []; recruit: [choice: string] }>()
const hasVacancy = computed(() => props.run.team.length < 6)
const decision = ref<HTMLDialogElement>()
watch(decision, dialog => dialog?.showModal(), { flush: 'post' })
const selecting = ref(false)
const selected = ref('')
const outgoing = computed(() => props.run.team.find(m => m.id === selected.value))
const incoming = computed(() =>
  props.run.phase.kind === 'recruit' ? joiningMember(props.content, props.run.phase.target) : undefined,
)
const nextLead = computed(() => {
  if (!incoming.value || !selected.value) return
  const { run } = props
  const team = run.team.map(m => (m.id === selected.value ? incoming.value! : m))
  return openingMember({ ...run, team, lead: team[0].id })
})
function join() {
  if (props.busy) return
  if (hasVacancy.value) {
    emit('recruit', 'append')
    return
  }
  selecting.value = true
}
function confirm() {
  if (!outgoing.value || props.busy) return
  emit('recruit', selected.value)
  selecting.value = false
  selected.value = ''
}
const supplies = computed(() =>
  capsuleChoices
    .map(({ key, name, detail }) => ({
      key,
      name,
      detail,
      quantity: props.run.capsules[key],
      enabled: !props.busy,
    }))
    .filter(i => i.quantity > 0),
)
</script>
<template>
  <template v-if="run.phase.kind === 'capture'">
    <ItemTray :portrait="portrait" :items="supplies" @use="emit('throw', $event)" />
    <div class="capture-exit">
      <span v-if="run.story === 'stargazer' && run.wins === 60"
        >「吾曾以为，星辰的轨迹皆有定数。下一段路，容吾同行，可好？」</span
      >
      <span v-if="run.phase.hidden">隐技 · {{ skillName(run.phase.hidden) }}</span>
      <SeerButton variant="reflect" class="seer-btn--danger" :disabled="busy" @click="emit('pass')">
        放弃捕捉
      </SeerButton>
    </div>
  </template>
  <template v-else-if="run.phase.kind === 'recruit' && incoming">
    <ExpeditionSelection
      v-if="selecting"
      title="招募入队"
      @close="
        () => {
          selecting = false
          selected = ''
        }
      "
    >
      <ExpeditionBag :run="run" :member="incoming" :selected="selected" status="入队" @select="selected = $event">
        <template #profile
          ><strong>当前队伍 {{ run.team.length }}/6</strong></template
        >
        <div class="comparison">
          <section v-for="m in outgoing ? [incoming, outgoing] : [incoming]" :key="m.id">
            <ExpeditionMemberHeader :member="m" :status="m.id === incoming.id ? '入队' : '离队'" />
            <BagSlots :member="m" :content="content" compact />
          </section>
        </div>
      </ExpeditionBag>
      <template #actions>
        <span v-if="nextLead && nextLead.id !== openingMember(run)?.id">新首发 {{ nextLead.name }}</span>
        <SeerButton variant="reflect" tone="gold" :disabled="!outgoing || busy" @click="confirm">
          {{ outgoing ? '换下 ' + outgoing.name + '，招募 ' + incoming.name : '确认招募 ' + incoming.name }}
        </SeerButton>
      </template>
    </ExpeditionSelection>
    <dialog
      v-else
      ref="decision"
      class="expedition-capture exp-dock seer-window seer-window--metal seer-scan seer-scan--soft seer-scroll"
      aria-labelledby="recruit-title"
      @cancel.prevent
    >
      <header>
        <h2 id="recruit-title">
          <span class="seer-pet-icon" aria-hidden="true"></span>
          {{ run.phase.gift ? '新伙伴' : run.phase.attempt === 0 ? '邀战胜利' : '捕捉成功' }}
        </h2>
        <strong class="seer-counter">{{ hasVacancy ? '当前队伍' : '队伍已满' }} · {{ run.team.length }}/6</strong>
      </header>
      <div class="target">
        <div class="seer-avatar-frame">
          <PetIcon class="size-full" :species="data.getSpecies(incoming.species)" />
        </div>
        <div>
          <b>{{ incoming.name }}</b>
          <small>Lv.{{ run.phase.target.level }}</small>
          <p v-if="run.phase.hidden">解锁隐技 · {{ skillName(run.phase.hidden) }}</p>
        </div>
      </div>
      <footer>
        <SeerButton variant="reflect" tone="gold" class="exp-action" :disabled="busy" @click="join">
          {{ hasVacancy ? '加入队伍' : '替换队员' }}
        </SeerButton>
        <SeerButton variant="reflect" class="exp-action" :disabled="busy" @click="emit('recruit', 'keep')">
          保留原队伍
        </SeerButton>
      </footer>
    </dialog>
  </template>
</template>
<style scoped>
.capture-exit {
  display: flex;
  gap: 12px;
  align-items: center;
  justify-content: center;
  color: var(--seer-light);
}
.battle-portrait .capture-exit {
  flex: 1 0 auto;
  padding-block: 8px;
}
.capture-exit button {
  min-height: 40px;
}
.battle-shell:not(.battle-portrait) .capture-exit {
  position: absolute;
  bottom: calc(100% + 12px);
  left: 50%;
  translate: -50% 0;
}
.battle-shell:not(.battle-portrait) .capture-exit button {
  font-size: 21px;
  min-height: 48px;
}
@media (pointer: coarse) {
  .battle-shell:not(.battle-portrait) .capture-exit button {
    min-height: 72px;
    padding-inline: 24px;
    font-size: 26px;
  }
}

.comparison {
  display: grid;
  grid-template-columns: repeat(auto-fit, minmax(min(18rem, 100%), 1fr));
  gap: 1rem;
}
.comparison section {
  min-width: 0;
  --tone: var(--seer-green);
}
.comparison section + section {
  --tone: #ff8c76;
}
.comparison section :deep(.status) {
  color: var(--tone);
  border: 1px solid;
  padding: 2px 6px;
  transform: skew(-10deg);
}
.comparison :deep(.member-header) {
  padding-top: 0;
}
.comparison :deep(.portrait) {
  height: 2.6rem;
  width: 2.6rem;
}

dialog.expedition-capture {
  width: min(26rem, 94vw);
  max-width: none;
  max-height: 94dvh;
  margin: auto;
  color: var(--battle-text);
  font: 16px/1.4 var(--battle-body);
}
.expedition-capture::backdrop {
  background: #010718b8;
}
.expedition-capture h2 {
  display: flex;
  align-items: center;
  gap: 0.4em;
}
.seer-pet-icon {
  width: 1.15em;
}
.seer-counter {
  font-size: 14px;
  color: var(--battle-gold);
}
.target {
  display: flex;
  align-items: center;
  justify-content: center;
  gap: 16px;
  padding-block: 12px;
  overflow-wrap: anywhere;
}
.target .seer-avatar-frame {
  flex: none;
  width: 76px;
  padding: 4px;
}
.target b {
  font: 22px/1.4 var(--seer-title);
}
.target small {
  display: block;
  font-size: 16px;
  color: var(--seer-light);
}
.expedition-capture footer {
  border-top: 1px solid var(--seer-rule);
  padding-top: 10px;
  gap: 12px;
}
.expedition-capture .exp-action {
  flex: 1;
  padding-inline: 4px;
}
</style>
