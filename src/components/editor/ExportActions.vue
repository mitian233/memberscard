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
const statusTone = computed(() => {
  const msg = props.statusMessage;
  if (!msg) return "idle";
  if (props.busy || msg.startsWith("正在")) return "working";
  if (msg.includes("失败") || msg.includes("无法") || msg.includes("不支持")) {
    return "error";
  }
  return "success";
});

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
    <div class="export-notices">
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
        :data-tone="statusTone"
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
  position: relative;
  display: flex;
  align-items: center;
  justify-content: flex-end;
  gap: 8px;
  min-width: 0;
  max-width: 100%;
  margin-left: auto;
}

.export-notices {
  order: -1;
  display: flex;
  flex-wrap: wrap;
  align-items: center;
  justify-content: flex-end;
  gap: 6px;
}

.export-controls {
  display: flex;
  flex-wrap: wrap;
  justify-content: flex-end;
  gap: 8px;
  flex-shrink: 0;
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
  outline: 2px solid rgb(var(--color-accent));
  outline-offset: 2px;
}

.export-status:not(:empty) {
  display: inline-flex;
  align-items: center;
  gap: 6px;
  min-height: 32px;
  padding: 0 12px;
  white-space: nowrap;
}

.export-status:not(:empty)::before {
  content: "";
  width: 6px;
  height: 6px;
  border-radius: 999px;
  flex-shrink: 0;
  background: #10b981;
}

.export-status[data-tone="working"]:not(:empty)::before {
  background: #3b82f6;
}

.export-status[data-tone="error"]:not(:empty) {
  border-color: rgba(185, 28, 28, 0.18);
  background: rgba(254, 242, 242, 0.94);
  color: #991b1b;
}

.export-status[data-tone="error"]:not(:empty)::before {
  background: #ef4444;
}

.copy-help {
  background: rgba(255, 251, 235, 0.94);
  border-color: rgba(180, 83, 9, 0.18);
  color: #78350f;
}

@media (max-width: 64rem) {
  .export-notices {
    position: absolute;
    top: calc(100% + 8px);
    right: 0;
    z-index: 25;
    max-width: min(calc(100vw - 24px), 22rem);
    pointer-events: none;
  }

  .export-notices > * {
    pointer-events: auto;
  }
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

@media (prefers-color-scheme: dark) {
  .export-action {
    border-color: rgba(255, 255, 255, 0.12);
    box-shadow: 0 1px 2px rgba(0, 0, 0, 0.28);
  }

  .export-primary {
    border-color: rgba(255, 255, 255, 0.16);
    background: linear-gradient(180deg, #4b5260, #3a404c);
    box-shadow:
      0 2px 8px rgba(0, 0, 0, 0.35),
      inset 0 1px 0 rgba(255, 255, 255, 0.16);
  }

  .export-primary:enabled:hover {
    background: linear-gradient(180deg, #565e6d, #444b59);
  }

  .export-status[data-tone="error"]:not(:empty) {
    border-color: rgba(248, 113, 113, 0.28);
    background: rgba(69, 10, 10, 0.88);
    color: #fecaca;
  }

  .copy-help {
    border-color: rgba(251, 191, 36, 0.28);
    background: rgba(69, 26, 3, 0.88);
    color: #fde68a;
  }
}
</style>
