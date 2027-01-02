<script setup lang="ts">
import { computed, ref } from 'vue'
import { useMediaQuery } from '@vueuse/core'
import {
  expeditionTeam,
  openingMember,
  type ExpeditionContent,
  type Journey,
  type roadWindow,
} from '@arcadia-eternity/expedition'
import SeerPager from '@/components/SeerPager.vue'
import ExpeditionBag from './ExpeditionBag.vue'
import JourneyMember from './JourneyMember.vue'

type Road = ReturnType<typeof roadWindow>
const props = defineProps<{
  content: ExpeditionContent
  current: Journey
  road: Road
  doubles?: boolean
  initialMember?: string
  initialMove?: string
}>()
type RoadAction = Parameters<Road['actions']['execute']>[0]
const emit = defineEmits<{ act: [action: RoadAction]; close: [] }>()
const run = computed(() => props.current.run)
const team = computed(() => expeditionTeam(props.content, run.value))
const inspected = ref(props.initialMember ?? openingMember(run.value)?.id ?? run.value.lead)
const index = computed(() =>
  Math.max(
    0,
    team.value.findIndex(m => m.id === inspected.value),
  ),
)
const member = computed(() => team.value[index.value])
const touch = useMediaQuery('(any-pointer: coarse)')
const pages = computed(() => (touch.value ? team.value : [member.value]))
const view = ref<'stats' | 'items' | 'sort'>('stats')

function select(id: string) {
  inspected.value = id
  if (view.value === 'sort') view.value = 'stats'
}
</script>

<template>
  <JourneyMember
    v-if="initialMove"
    :content="content"
    :current="current"
    :road="road"
    :initial-move="initialMove"
    :doubles="doubles"
    v-model:view="view"
    :team="team"
    :page="run.team.find(m => m.id === inspected)!"
    selected
    @act="emit('act', $event)"
    @close="emit('close')"
  />
  <ExpeditionBag v-else :run="run" :team="team" :member="member" :doubles="doubles" @select="select">
    <template #pages>
      <SeerPager
        class="team-pages"
        :model-value="touch ? index : 0"
        :count="pages.length"
        @update:model-value="$event !== index && select(team[$event].id)"
      >
        <JourneyMember
          v-for="page in pages"
          :key="touch ? page.id : 'current'"
          v-model:view="view"
          :content="content"
          :current="current"
          :road="road"
          :team="team"
          :page="page"
          :selected="page.id === member.id"
          :inert="page.id !== member.id"
          @select="select"
          @act="emit('act', $event)"
        />
      </SeerPager>
    </template>
  </ExpeditionBag>
</template>

<style scoped>
.team-pages {
  --page-peek: 0px;
}
.team-pages :deep(.seer-scroll) {
  touch-action: pan-y pinch-zoom;
}
@media (width < 730px) {
  .team-pages :deep(.bag-member) {
    overflow-y: auto;
    touch-action: pan-y pinch-zoom;
    overscroll-behavior: contain;
    scrollbar-width: none;
  }
}
</style>
