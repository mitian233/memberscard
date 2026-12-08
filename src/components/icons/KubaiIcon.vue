<script setup lang="ts">
import { computed, useId } from "vue";
import { KUBAI_ICONS, type KubaiIconName } from "./kubaiIcons";

interface Props {
  name: KubaiIconName;
  size?: number | string;
}

const props = withDefaults(defineProps<Props>(), {
  size: 14,
});

const instanceId = useId();
const definition = computed(() => KUBAI_ICONS[props.name]);

function scopedMaskId(maskId: string): string {
  return `${instanceId}-${props.name}-${maskId}`;
}
</script>

<template>
  <svg
    xmlns="http://www.w3.org/2000/svg"
    viewBox="0 0 24 24"
    :width="props.size"
    :height="props.size"
    aria-hidden="true"
  >
    <defs v-if="definition.masks?.length">
      <mask
        v-for="mask in definition.masks"
        :id="scopedMaskId(mask.id)"
        :key="mask.id"
        maskUnits="userSpaceOnUse"
        x="-6"
        y="-6"
        width="36"
        height="36"
      >
        <rect x="-6" y="-6" width="36" height="36" fill="#fff" />
        <path
          v-for="(pathD, pathIndex) in mask.paths"
          :key="pathIndex"
          :d="pathD"
          fill="#000"
          stroke="#000"
          stroke-width="5.5"
          stroke-linejoin="round"
        />
      </mask>
    </defs>

    <g
      v-for="(element, index) in definition.elements"
      :key="index"
      :mask="element.mask ? `url(#${scopedMaskId(element.mask)})` : undefined"
    >
      <path
        :d="element.d"
        :fill="element.solid ? 'currentColor' : 'none'"
        :stroke="element.solid ? undefined : 'currentColor'"
        :stroke-width="element.solid ? undefined : 2"
        :stroke-linecap="element.solid ? undefined : 'round'"
        :stroke-linejoin="element.solid ? undefined : 'round'"
      />
    </g>
  </svg>
</template>
