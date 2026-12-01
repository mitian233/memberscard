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
const copying = computed(() => props.busy && !props.isExporting);
const exporting = computed(() => props.busy && props.isExporting);
const copyDisabled = computed(() => props.busy || !props.canCopy);
const exportDisabled = computed(() => props.busy || !props.canExport);

function requestCopy() {
  if (!copyDisabled.value) emit("copy");
}

function requestExport() {
  if (!exportDisabled.value) emit("export");
}
</script>

<template>
  <section class="export-actions" :aria-labelledby="headingId">
    <h2 :id="headingId" class="sr-only">导出图片</h2>
    <div class="export-controls">
      <button
        class="ui-button ui-button-secondary export-action"
        :aria-busy="copying ? 'true' : undefined"
        type="button"
        data-action="copy"
        :disabled="copyDisabled"
        :aria-describedby="props.copyUnavailableReason ? copyHelpId : undefined"
        @click="requestCopy"
      >
        <span v-if="copying" class="ui-spinner size-3.5" aria-hidden="true" />
        <svg
          v-else
          aria-hidden="true"
          width="14"
          height="14"
          viewBox="0 0 24 24"
          fill="none"
          stroke="currentColor"
          stroke-width="2"
          stroke-linecap="round"
          stroke-linejoin="round"
        >
          <rect x="8" y="8" width="12" height="12" rx="2" />
          <path d="M16 8V6a2 2 0 0 0-2-2H6a2 2 0 0 0-2 2v8a2 2 0 0 0 2 2h2" />
        </svg>
        {{ copying ? "正在复制…" : "复制图片" }}
      </button>
      <button
        class="ui-button ui-button-accent export-action export-primary"
        :aria-busy="exporting ? 'true' : undefined"
        type="button"
        data-action="export"
        :disabled="exportDisabled"
        @click="requestExport"
      >
        <span v-if="exporting" class="ui-spinner size-3.5" aria-hidden="true" />
        <svg
          v-else
          aria-hidden="true"
          width="14"
          height="14"
          viewBox="0 0 24 24"
          fill="none"
          stroke="currentColor"
          stroke-width="2"
          stroke-linecap="round"
          stroke-linejoin="round"
        >
          <path d="M12 3v12m-5-5 5 5 5-5M4 16v4h16v-4" />
        </svg>
        {{ exporting ? "正在导出…" : "保存 PNG · 4×" }}
      </button>
    </div>
    <p
      v-if="props.copyUnavailableReason"
      :id="copyHelpId"
      class="studio-notice copy-help"
      data-copy-help
      role="status"
      aria-live="polite"
    >
      {{ props.copyUnavailableReason }}
    </p>
    <p
      class="studio-notice export-status"
      role="status"
      aria-live="polite"
      aria-atomic="true"
    >
      {{ props.statusMessage }}
    </p>
  </section>
</template>

<style scoped>
.export-actions {
  min-width: 0;
  max-width: 100%;
  margin-left: auto;
}

.export-actions:has(.studio-notice:not(:empty)) {
  display: grid;
  justify-items: end;
  gap: 4px;
  max-width: min(100%, 28rem);
}

.export-controls {
  display: flex;
  flex-wrap: wrap;
  justify-content: flex-end;
  gap: 8px;
}

.export-action {
  min-height: 32px;
  gap: 6px;
  padding: 0 13px;
  border: 1px solid rgba(15, 23, 42, 0.1);
  border-radius: 999px;
  box-shadow: 0 1px 2px rgba(15, 23, 42, 0.04);
  font-size: 12.5px;
  white-space: nowrap;
}

.export-primary {
  border-color: rgba(255, 255, 255, 0.14);
  background: linear-gradient(180deg, #686d76, #525760);
  box-shadow:
    0 2px 6px rgba(15, 23, 42, 0.18),
    inset 0 1px 0 rgba(255, 255, 255, 0.22);
}

.export-primary:enabled:hover {
  background: linear-gradient(180deg, #5d626b, #454a53);
}

.export-action:focus-visible {
  outline: 2px solid theme("colors.accent");
  outline-offset: 2px;
}

.copy-help {
  background: #fffbeb;
  color: #78350f;
}

@media (max-width: 64rem), (pointer: coarse) {
  .export-controls {
    gap: 4px;
  }
  .export-action {
    min-height: 44px;
    padding-inline: 9px;
    font-size: 12px;
  }
}

@media (max-width: 26rem) {
  .export-action svg {
    display: none;
  }
}
</style>
