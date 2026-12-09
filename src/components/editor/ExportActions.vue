<script setup lang="ts">
import { computed, inject, onBeforeUnmount, onMounted, useId, useTemplateRef } from "vue";
import KubaiIcon from "@/components/icons/KubaiIcon.vue";
import { albumGestureKey } from "@/xhs/albumGesture";
import { exportProgressKey } from "@/xhs/exportProgress";

const minitool = Boolean(import.meta.env.XHS);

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
const album = minitool ? inject(albumGestureKey, null) : null;
const progress = inject(exportProgressKey, null);
const stageLabels = {
  rendering: "正在生成图片…",
  writing: "正在写入临时文件…",
  opening: "正在打开笔记…",
};
const stageLabel = computed(() => progress?.value ? stageLabels[progress.value.stage] : "");
const slow = computed(() => Boolean(progress?.value?.slow));
const albumReady = computed(() => Boolean(album?.pending.value));
const saveButton = useTemplateRef<HTMLButtonElement>("saveButton");
let detachAlbum: (() => void) | undefined;
if (album) {
  onMounted(() => {
    if (saveButton.value) detachAlbum = album.attach(saveButton.value);
  });
  onBeforeUnmount(() => detachAlbum?.());
}
const exportDisabled = computed(() => !albumReady.value && (props.busy || !props.canExport));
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
  if (!albumReady.value && !exportDisabled.value) emit("export");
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
        {{ copying ? (minitool ? "正在发笔记…" : "正在复制…") : (minitool ? "发笔记" : "复制图片") }}
      </button>
      <button
        ref="saveButton"
        class="ui-button ui-button-accent export-action export-primary"
        :aria-busy="exporting && !albumReady ? 'true' : undefined"
        type="button"
        data-action="export"
        :disabled="exportDisabled"
        @click="requestExport"
      >
        <span v-if="exporting && !albumReady" class="ui-spinner size-3.5" aria-hidden="true" />
        <KubaiIcon v-else name="download" :size="14" />
        {{ albumReady ? "确认保存到相册" : (exporting ? "正在导出…" : (minitool ? "保存到相册" : "保存 PNG · 4×")) }}
      </button>
      <button
        v-if="albumReady"
        class="ui-button ui-button-secondary export-action"
        type="button"
        @click="album?.cancel()"
      >取消</button>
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
      <div v-if="stageLabel" class="studio-notice export-progress">
        <div role="status" aria-live="polite" aria-atomic="true">
          {{ stageLabel }}
          <small v-if="slow">图片较大，还在处理，请勿重复点击。</small>
        </div>
        <div class="export-progress-track" role="progressbar" :aria-label="stageLabel">
          <span></span>
        </div>
      </div>
      <p
        v-else
        class="studio-notice export-status"
        :data-tone="statusTone"
        role="status"
        aria-live="polite"
        aria-atomic="true"
      >
        {{ albumReady ? "图片已准备好，请点击确认保存。" : props.statusMessage }}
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

.export-progress {
  display: block;
  box-sizing: border-box;
  width: 15rem;
  max-width: 100%;
  padding: 7px 12px;
}
.export-progress small {
  display: block;
  margin-top: 2px;
}
.export-progress-track {
  height: 3px;
  margin-top: 5px;
  overflow: hidden;
  border-radius: 3px;
  background: rgba(59, 130, 246, 0.17);
}
.export-progress-track span {
  display: block;
  width: 40%;
  height: 100%;
  background: #3b82f6;
  animation: export-progress-slide 1.2s ease-in-out infinite alternate;
}
@keyframes export-progress-slide {
  from { transform: translateX(0); }
  to { transform: translateX(150%); }
}
@media (prefers-reduced-motion: reduce) {
  .export-progress-track span { animation: none; }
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
    width: calc(100vw - 24px);
    max-width: 22rem;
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
    padding-left: 9px;
  padding-right: 9px;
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
