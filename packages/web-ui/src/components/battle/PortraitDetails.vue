<script setup lang="ts">
import { computed, ref, useTemplateRef, watchPostEffect } from 'vue'
import type { PetMessage, SkillMessage } from '@arcadia-eternity/const'
import { useGameDataStore } from '@/stores/gameData'
import ContentDescription from '@/components/ContentDescription'
import { SkillMarkRelationService } from '@/services/skillMarkRelationService'
import { skillName, skillType, knownSkills, skillStat, skillDescription } from './commandDock'
import ElementIcon from './ElementIcon.vue'
import BattlePetDetails from './BattlePetDetails.vue'
import PortraitPet from './PortraitPet.vue'
import SeerPager from '@/components/SeerPager.vue'
import BattleMarkInfo from './BattleMarkInfo.vue'
import SeerSheet from '@/components/SeerSheet.vue'

const props = defineProps<{
  start: number
  team?: PetMessage[]
  side?: string
  foe?: PetMessage
  skills: SkillMessage[]
  actor?: string
}>()
const emit = defineEmits<{ close: [] }>()
const selectedPet = ref(props.team ? props.start : 0)
const selectedSkill = ref<number | undefined>(props.team ? undefined : props.start)
const inspecting = computed(() => selectedSkill.value !== undefined)
const pet = computed(() => props.team?.[selectedPet.value])
const moves = computed(() => (pet.value ? knownSkills(pet.value) : props.skills))
const index = computed(() => selectedSkill.value ?? selectedPet.value)
const choices = computed(() => (inspecting.value ? moves.value : props.team!))
const quick = useTemplateRef('quick')
watchPostEffect(() => {
  const nav = quick.value!
  const item = nav.children[index.value] as HTMLElement
  nav.scrollLeft = item.offsetLeft - (nav.clientWidth - item.offsetWidth) / 2
})
const data = useGameDataStore()
const relations = computed(() => {
  const service = new SkillMarkRelationService(data.skills.byId, data.marks.byId, data.effectMarkRelations)
  return moves.value.map(skill => service.analyzeSkillMarkRelations(skill.baseId).relatedMarks.slice(0, 3))
})
function select(i: number) {
  if (inspecting.value) selectedSkill.value = i
  else selectedPet.value = i
}
</script>
<template>
  <SeerSheet
    :title="inspecting ? '技能详情' : '精灵详情'"
    :step="index"
    :nested="!!team && inspecting"
    @back="selectedSkill = undefined"
    @close="emit('close')"
    v-slot="{ expanded }"
  >
    <SeerPager :key="Number(inspecting)" :model-value="index" :count="choices.length" @update:model-value="select">
      <template v-if="!inspecting">
        <BattlePetDetails
          v-for="(p, i) in team"
          :key="p.id"
          class="slide"
          :inert="index !== i"
          :pet="p"
          :foe="foe"
          :side="side"
          :expanded="expanded"
          interactive
          @skill="selectedSkill = $event"
        />
      </template>
      <template v-else>
        <section class="slide single" v-for="(s, i) in moves" :key="s.id" :inert="index !== i">
          <header>
            <ElementIcon :element="s.element" :size="35" />
            <div>
              <h3>
                {{ skillName(s) }} <small>{{ skillType(s) }}</small>
              </h3>
              {{ pet?.name ?? actor }}
            </div>
          </header>
          <div class="read seer-effects seer-scroll-compact">
            <div class="stats">
              <span
                >威力 <b>{{ skillStat(s, 'power') }}</b></span
              ><span
                >怒气 <b>{{ skillStat(s, 'rage') }}</b></span
              ><span
                >命中 <b>{{ skillStat(s, 'accuracy') }}</b></span
              >
            </div>
            <ContentDescription
              class="effect"
              namespace="skill"
              :content-id="s.baseId"
              :context="{ skill: s }"
              :fallback="skillDescription(s)"
            />
            <BattleMarkInfo
              v-for="r in relations[i]"
              :key="r.markId + r.relationType"
              :mark-id="r.markId"
              :relation="r"
              show-description
            />
            <div v-if="expanded" class="other">
              <button v-for="(other, j) in moves" :key="other.id" @click="select(j)">
                {{ skillName(other) }}　威力 {{ skillStat(other, 'power') }}　怒气 {{ skillStat(other, 'rage') }}
              </button>
            </div>
          </div>
        </section>
      </template>
    </SeerPager>
    <nav ref="quick" class="quick" aria-label="切换详情">
      <button
        class="seer-slot"
        v-for="(item, i) in choices"
        :key="item.id"
        :aria-pressed="index === i"
        @click="select(i)"
      >
        <PortraitPet v-if="'speciesID' in item" :pet="item" compact />
        <template v-else>{{ skillName(item) }}</template>
      </button>
    </nav>
  </SeerSheet>
</template>
<style scoped>
.slide {
  padding: 0 5px;
  display: flex;
  flex-direction: column;
}
.slide[inert] {
  contain: size;
}
header {
  display: flex;
  align-items: center;
  gap: 11px;
  flex: none;
  margin: 0 6px 6px;
  padding-bottom: 6px;
  border-bottom: 1px solid #20546b;
}
.read {
  min-height: 0;
  overflow: auto;
  overscroll-behavior: contain;
}
h3 small {
  font: 12px var(--battle-body);
  color: #aac5d5;
}
.stats {
  display: flex;
  gap: 8px;
  margin-top: auto;
  color: #afc7d8;
  font-size: 12px;
  flex-wrap: wrap;
}
.stats b {
  color: #ebfbff;
}
.single {
  color: #a9cede;
}
.single h3 {
  color: #ffe471;
  font: 20px/1.4 var(--battle-title);
  margin: 0;
}
.single .stats {
  justify-content: space-around;
  padding: 6px 0;
  background: #0b263b;
  font-size: 14px;
}
.single .stats b {
  color: #ffe87a;
  font-size: 16px;
}
.effect {
  font-size: 15px;
  line-height: 1.65;
  margin: 14px 4px;
  color: white;
}
.other button {
  display: block;
  width: 100%;
  padding: 8px;
  border-top: 1px solid #17334d;
  text-align: left;
}
.quick {
  position: relative;
  overflow-x: auto;
  scrollbar-width: none;
  overscroll-behavior-x: contain;
  flex: none;
  display: flex;
  gap: 5px;
  padding-top: 6px;
  margin: 6px 12px 0;
  border-top: 1px solid #20546b;
  --portrait-size: 32px;
}
.quick button {
  min-width: 0;
  flex: 1 0 48px;
  min-height: 42px;
  color: #97cdde;
  font: 13px/1.15 var(--battle-title);
  padding: 2px 4px;
  overflow-wrap: anywhere;
}
.quick button[aria-pressed='true'] {
  color: var(--seer-light);
}
</style>
