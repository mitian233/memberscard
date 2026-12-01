<script setup lang="ts">
import { computed, useId } from "vue";

const props = defineProps<{
  busy: boolean;
  isExporting: boolean;
  canExport: boolean;
  canCopy: boolean;
  statusMessage: string;
  copyUnavailableReason?: string;
}>();

const emit = defineEmits<{
  copy: [];
  export: [];
}>();

const idPrefix = `export-actions-${useId()}`;
const headingId = `${idPrefix}-title`;
const copyHelpId = `${idPrefix}-copy-help`;

const copyLabel = computed(() =>
  props.busy && !props.isExporting ? "正在复制…" : "复制图片",
);
const exportLabel = computed(() =>
  props.busy && props.isExporting ? "正在导出…" : "保存 PNG",
);
const copyDisabled = computed(() => props.busy || !props.canCopy);
const exportDisabled = computed(() => props.busy || !props.canExport);

function requestCopy() {
  if (copyDisabled.value) return;
  emit("copy");
}

function requestExport() {
  if (exportDisabled.value) return;
  emit("export");
}
</script>

<template>
  <section
    class="ui-panel export-actions"
    :aria-labelledby="headingId"
  >
    <div class="export-body flex flex-col">
      <div class="export-heading">
        <h2 :id="headingId" class="export-title font-semibold">导出图片</h2>
        <span class="ui-chip">PNG · 4×</span>
      </div>

      <div class="export-controls">
        <button
          class="ui-button ui-button-secondary export-action"
          :aria-busy="props.busy && !props.isExporting ? 'true' : undefined"
          type="button"
          data-action="copy"
          :disabled="copyDisabled"
          :aria-describedby="
            props.copyUnavailableReason ? copyHelpId : undefined
          "
          @click="requestCopy"
        >
          <span
            v-if="props.busy && !props.isExporting"
            class="ui-spinner size-4"
            aria-hidden="true"
          />
          {{ copyLabel }}
        </button>
        <button
          class="ui-button ui-button-accent export-action"
          :aria-busy="props.busy && props.isExporting ? 'true' : undefined"
          type="button"
          data-action="export"
          :disabled="exportDisabled"
          @click="requestExport"
        >
          <span
            v-if="props.busy && props.isExporting"
            class="ui-spinner size-4"
            aria-hidden="true"
          />
          {{ exportLabel }}
        </button>
      </div>

      <p
        v-if="props.copyUnavailableReason"
        :id="copyHelpId"
        class="copy-help rounded-lg bg-amber-50 text-amber-900"
        data-copy-help
      >
        {{ props.copyUnavailableReason }}
      </p>

      <p
        class="export-status text-muted"
        role="status"
        aria-live="polite"
        aria-atomic="true"
      >
        {{ props.statusMessage }}
      </p>
    </div>
  </section>
</template>

<style scoped>
.export-actions {
  border-radius: 1rem;
}

.export-body {
  gap: 0.875rem;
  padding: 1rem;
}

.export-heading {
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 0.75rem;
}

.export-title,
.copy-help,
.export-status {
  margin: 0;
}

.export-title {
  font-size: 1rem;
  line-height: 1.4;
}

.export-controls {
  display: flex;
  flex-wrap: wrap;
  gap: 0.5rem;
}

.export-action {
  box-sizing: border-box;
  flex: 1 1 9rem;
  min-height: 44px;
}

.export-action:disabled {
  cursor: not-allowed;
  opacity: 0.6;
}

.export-action:focus-visible {
  outline: 3px solid theme('colors.accent');
  outline-offset: 2px;
}

.copy-help,
.export-status {
  font-size: 0.875rem;
  line-height: 1.5;
}

.copy-help {
  padding: 0.75rem;
}

.export-status {
  min-height: 1.5em;
}
</style>
