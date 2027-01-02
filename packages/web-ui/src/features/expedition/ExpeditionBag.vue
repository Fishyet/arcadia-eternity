<script setup lang="ts">
import type { Member, Run } from '@arcadia-eternity/expedition'
import { provide, toRef } from 'vue'
import { bagRun } from './labels'
import ExpeditionParty from './ExpeditionParty.vue'
import BagMember from './BagMember.vue'

const props = defineProps<{
  run: Run
  team?: Member[]
  member: Member
  doubles?: boolean
  selected?: string
  locked?: boolean
  status?: string
  eligible?: string[]
}>()
provide(bagRun, toRef(props, 'run'))
const emit = defineEmits<{ select: [id: string] }>()
</script>

<template>
  <div class="squad" :class="{ locked, paged: $slots.pages }">
    <slot name="pages">
      <BagMember :member="member" :status="status">
        <template #profile><slot name="profile" /></template>
        <slot />
      </BagMember>
    </slot>
    <ExpeditionParty
      compact
      :run="run"
      :team="team"
      :doubles="doubles"
      :selected="selected ?? member.id"
      :disabled="locked"
      :eligible="eligible"
      @select="emit('select', $event)"
    />
  </div>
</template>
<style scoped>
.squad {
  display: grid;
  grid-template-columns: minmax(0, 1fr);
  grid-template-rows: minmax(0, 1fr) auto;
  height: 100%;
  row-gap: 10px;
}
.squad > .party-strip {
  grid-column: 1/-1;
  border-top: 1px solid #24788d;
  padding: 8px 3px 2px;
}
.squad .party-strip :deep(button) {
  max-width: 14rem;
}
.squad .party-strip :deep(button[aria-pressed='true']) {
  border-color: var(--seer-light);
  box-shadow:
    inset 0 0 15px #18edff6b,
    0 0 4px #20d9eb88;
}
@media (width < 730px) {
  .squad:not(.paged) {
    display: flex;
    flex-direction: column;
    height: auto;
    min-height: 100%;
    gap: 9px;
  }
  .squad:not(.locked) > .party-strip {
    position: sticky;
    bottom: -6px;
    z-index: 3;
    background: #041323;
    padding-bottom: 6px;
  }
}
@media (width >= 980px) and (height >= 620px) {
  .squad > .party-strip:not(:has(button:nth-child(5))) :deep(button) {
    flex-direction: row;
    gap: 12px;
    padding: 8px 12px;
  }
  .squad .party-strip :deep(.party-avatar) {
    width: 52px;
    height: 52px;
  }
}
@media (width < 980px), (height < 620px) {
  .squad > .party-strip {
    gap: 5px;
  }
  .squad .party-strip :deep(button) {
    flex: 1 1 0;
    padding-block: 3px;
    gap: 2px;
  }
  .squad .party-strip :deep(.party-avatar) {
    width: 35px;
    height: 35px;
  }
  .squad .party-strip :deep(small) {
    display: none;
  }
  .squad .party-strip:has(button:nth-child(4)) :deep(b) {
    font-size: 0;
  }
}
</style>
