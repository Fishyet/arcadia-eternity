<script setup lang="ts">
import type { FusionOption, Member } from '@arcadia-eternity/expedition'
import { useGameDataStore } from '@/stores/gameData'
import ExpeditionTraits from './ExpeditionTraits.vue'
import PartnerArt from './PartnerArt.vue'
import ExpeditionMemberHeader from './ExpeditionMemberHeader.vue'
import { natureName } from './labels'

defineProps<{ member: Member; fusion?: FusionOption; status?: string }>()
const data = useGameDataStore()
</script>

<template>
  <div class="bag-member">
    <aside class="profile seer-display">
      <div class="dossier seer-scroll">
        <div class="identity">
          <ExpeditionMemberHeader :member="member" :status="status" :fusion="!!fusion" />
          <div class="habitat seer-pedestal">
            <div class="seer-radar" aria-hidden="true"></div>
            <PartnerArt :key="member.species" :species="member.species" />
          </div>
          <span class="nature"
            >性格　<b>{{ natureName(member.nature, data) }}</b></span
          >
          <slot name="profile" />
        </div>
        <ExpeditionTraits
          :fusion="fusion"
          :abilities="member.ability ? [member.ability] : []"
          :emblems="member.emblem ? [member.emblem] : []"
        />
      </div>
    </aside>
    <div class="sheet seer-scroll">
      <slot />
    </div>
  </div>
</template>

<style scoped>
.bag-member {
  display: grid;
  grid-template-columns: minmax(15rem, 30%) minmax(0, 1fr);
  grid-template-rows: minmax(0, 1fr);
  min-height: 0;
  column-gap: clamp(12px, 2vw, 30px);
}
.profile {
  min-height: 0;
  padding: 7px 4px;
}
.dossier,
.sheet {
  min-width: 0;
  height: 100%;
  overflow: auto;
  overscroll-behavior: contain;
  padding-inline: clamp(8px, 1.1vw, 16px);
}
.identity {
  display: grid;
  justify-items: center;
  gap: 8px;
}
.identity :deep(.portrait) {
  display: none;
}
.identity :deep(.member-header) {
  padding: 4px 0;
}
.identity :deep(:is(.facts, .name, .exp)) {
  justify-content: center;
}
.habitat {
  position: relative;
  isolation: isolate;
  width: min(100%, 31vh);
  aspect-ratio: 1;
  display: grid;
  place-items: center;
  color: #27eaffaa;
}
.habitat .seer-radar {
  width: 94%;
  left: 3%;
  position: absolute;
  top: 0;
}
.partner-art {
  position: absolute;
  inset: 7% 9% 10%;
  z-index: 2;
}
.nature {
  color: var(--seer-light);
}
.nature b {
  color: #ffed8a;
  font-weight: normal;
}
.traits {
  overflow-wrap: anywhere;
  margin-top: 10px;
}
@media (width < 730px) {
  .bag-member {
    display: block;
  }
  .dossier,
  .sheet {
    height: auto;
    padding: 0 5px;
    overflow: visible;
  }
  .identity {
    grid-template-columns: 32% 1fr;
    gap: 3px 8px;
  }
  .habitat {
    grid-row: 1/4;
  }
  .identity :deep(.member-header) {
    font-size: 13px;
  }
  .traits {
    margin-top: 6px;
  }
  .sheet {
    margin-block-start: 9px;
  }
}
</style>
