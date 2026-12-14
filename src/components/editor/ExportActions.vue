<script setup lang="ts">
import { computed, useId } from "vue";
import KubaiIcon from "@/components/icons/KubaiIcon.vue";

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
        <KubaiIcon v-else name="copy" :size="14" />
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
        <KubaiIcon v-else name="download" :size="14" />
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

<style scoped src="./exportActionsLayout.css"></style>
