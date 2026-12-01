<script setup lang="ts">
import { computed, onBeforeUnmount, onMounted, ref, useTemplateRef } from "vue";
import CardInspector, {
  type InspectorGroup,
} from "@/components/editor/CardInspector.vue";
import CardToolbar from "@/components/editor/CardToolbar.vue";
import ExportActions from "@/components/editor/ExportActions.vue";
import FabricCardCanvas from "@/components/editor/FabricCardCanvas.vue";
import FullPreviewShell from "@/components/editor/FullPreviewShell.vue";
import type {
  CanvasSettledPayload,
  CanvasSyncRequest,
} from "@/composables/useCardEditor";
import type { CardCanvasController } from "@/fabric/cardCanvasController";
import type {
  AvatarTransform,
  CardDocument,
  CardField,
  CardPatch,
  CardTemplateDefinition,
  EditorSelection,
  FieldValidationError,
  ResourceStatus,
} from "@/types/card";

interface Props {
  document: CardDocument;
  template: CardTemplateDefinition;
  syncRequest: CanvasSyncRequest;
  activeGroup: InspectorGroup;
  fieldErrors: Readonly<Partial<Record<CardField, FieldValidationError>>>;
  resourceStatus: ResourceStatus;
  uploadMessage: string;
  dirty: boolean;
  busy: boolean;
  isExporting: boolean;
  canExport: boolean;
  canCopy: boolean;
  statusMessage: string;
  copyUnavailableReason?: string;
  canvasController?: CardCanvasController;
}

const props = defineProps<Props>();

const emit = defineEmits<{
  "update:activeGroup": [group: InspectorGroup];
  "template-change": [id: "current" | "legacy"];
  "reset-all": [];
  "canvas-ready": [payload: CanvasSettledPayload];
  "resource-error": [
    payload: {
      revision: number;
      status: Extract<ResourceStatus, { state: "error" }>;
    },
  ];
  "canvas-change": [patch: CardPatch, source: "canvas"];
  "selection-change": [selection: EditorSelection];
  "edit-cancel": [field: CardField, restoredValue: string];
  "validation-error": [field: CardField, error: FieldValidationError | null];
  "update-field": [field: CardField, value: string];
  "update-avatar": [value: AvatarTransform];
  "reset-field": [field: CardField];
  "reset-avatar": [];
  "avatar-file": [file: File];
  copy: [];
  export: [];
}>();

const uploadInput = useTemplateRef<HTMLInputElement>("uploadInput");
const toolbarWrapperRef = useTemplateRef<HTMLElement>("toolbarWrapper");
const previewExpanded = ref(false);
const mobileChromeHeight = ref(72);
let toolbarObserver: ResizeObserver | undefined;

function syncMobileChromeHeight(): void {
  const height = toolbarWrapperRef.value?.getBoundingClientRect().height ?? 0;
  if (height > 0) {
    mobileChromeHeight.value = Math.ceil(height) + 12;
  }
}

onMounted(() => {
  syncMobileChromeHeight();
  if (toolbarWrapperRef.value && typeof ResizeObserver !== "undefined") {
    toolbarObserver = new ResizeObserver(() => {
      syncMobileChromeHeight();
    });
    toolbarObserver.observe(toolbarWrapperRef.value);
  }
});

onBeforeUnmount(() => {
  toolbarObserver?.disconnect();
  toolbarObserver = undefined;
});

function uploadAvatar(event: Event) {
  const input = event.currentTarget as HTMLInputElement;
  const file = input.files?.[0];
  if (!props.busy && file) emit("avatar-file", file);
  input.value = "";
}

function dropAvatar(event: DragEvent) {
  const file = event.dataTransfer?.files[0];
  if (!props.busy && file) emit("avatar-file", file);
}

function resetAll() {
  if (!props.busy) emit("reset-all");
}

const resourceMessage = computed(() => {
  switch (props.resourceStatus.state) {
    case "loading":
      return "正在加载画布资源…";
    case "ready":
      return "";
    case "degraded":
    case "error":
      return props.resourceStatus.message;
    default:
      return "";
  }
});

const resourceRecovery = computed(() => {
  if (props.resourceStatus.state !== "error") return "";
  return props.resourceStatus.recoverable
    ? "请检查资源或重新上传头像后重试。"
    : "请刷新页面后重试。";
});

function forwardCanvasChange(patch: CardPatch, source: "canvas") {
  emit("canvas-change", patch, source);
}

function forwardEditCancel(field: CardField, restoredValue: string) {
  emit("edit-cancel", field, restoredValue);
}

function forwardValidationError(
  field: CardField,
  error: FieldValidationError | null,
) {
  emit("validation-error", field, error);
}

function forwardFieldUpdate(field: CardField, value: string) {
  emit("update-field", field, value);
}
</script>

<template>
  <main
    class="card-editor-workspace bg-studio text-ink"
    :class="{ 'is-preview-expanded': previewExpanded }"
    :style="{ '--mobile-chrome-height': `${mobileChromeHeight}px` }"
    aria-label="会员证编辑器"
  >
    <header ref="toolbarWrapper" class="editor-toolbar-wrapper">
      <CardToolbar
        compact
        :template-id="props.template.id"
        :dirty="props.dirty"
        :busy="props.busy"
        @template-change="emit('template-change', $event)"
        @reset-all="resetAll"
      />
      <ExportActions
        :busy="props.busy"
        :is-exporting="props.isExporting"
        :can-export="props.canExport"
        :can-copy="props.canCopy"
        :status-message="props.statusMessage"
        :copy-unavailable-reason="props.copyUnavailableReason"
        @copy="emit('copy')"
        @export="emit('export')"
      />
    </header>

    <div class="editor-stage">
      <div class="editor-status-stack">
        <p
          class="studio-notice"
          data-upload-status
          role="status"
          aria-live="polite"
          aria-atomic="true"
        >
          {{ props.uploadMessage }}
        </p>
        <p
          class="studio-notice"
          data-resource-status
          :data-state="props.resourceStatus.state"
          role="status"
          aria-live="polite"
        >
          {{ resourceMessage }}
        </p>
        <p
          v-if="resourceRecovery"
          class="studio-notice"
          data-resource-recovery
          role="status"
          aria-live="polite"
        >
          {{ resourceRecovery }}
        </p>
      </div>
      <section
        class="editor-preview-region rounded-[22px]"
        aria-label="会员证预览"
      >
        <FullPreviewShell
          @open="previewExpanded = true"
          @close="previewExpanded = false"
        >
          <FabricCardCanvas
            :document="props.document"
            :template="props.template"
            :sync-request="props.syncRequest"
            :controller="props.canvasController"
            :disabled="props.busy"
            :loading="props.resourceStatus.state === 'loading'"
            @ready="emit('canvas-ready', $event)"
            @resource-error="emit('resource-error', $event)"
            @change="forwardCanvasChange"
            @selection-change="emit('selection-change', $event)"
            @edit-cancel="forwardEditCancel"
            @validation-error="forwardValidationError"
          />
          <template #dock-actions>
            <button
              class="dock-reset"
              type="button"
              aria-label="全部重置"
              :disabled="props.busy"
              @click="resetAll"
            >
              <svg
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
                <path d="M3 12a9 9 0 1 1 2.7 6.4M3 12V5m0 7h7" />
              </svg>
            </button>
          </template>
        </FullPreviewShell>
      </section>
    </div>

    <aside
      class="editor-controls"
      aria-label="编辑控制"
      :aria-hidden="previewExpanded ? 'true' : undefined"
      :inert="previewExpanded"
    >
      <div class="editor-controls-inner">
        <input
          ref="uploadInput"
          type="file"
          accept="image/png,image/jpeg,image/webp"
          hidden
          :disabled="props.busy"
          @change="uploadAvatar"
        />
        <button
          class="ui-button upload-card"
          type="button"
          data-avatar-dropzone
          :disabled="props.busy"
          @click="uploadInput?.click()"
          @dragover.prevent
          @drop.prevent="dropAvatar"
        >
          <span class="upload-icon" aria-hidden="true">
            <svg
              width="18"
              height="18"
              viewBox="0 0 24 24"
              fill="none"
              stroke="currentColor"
              stroke-width="1.7"
              stroke-linecap="round"
              stroke-linejoin="round"
            >
              <path
                d="M13 3H5a2 2 0 0 0-2 2v14a2 2 0 0 0 2 2h14a2 2 0 0 0 2-2v-8M16 5h6m-3-3v6M3 17l5-5 4 4 3-3 6 6"
              />
              <circle cx="9" cy="8" r="1" />
            </svg>
          </span>
          <span>
            <span class="upload-title">更换会员头像</span>
            <span class="upload-hint">PNG, JPG, WebP · 点击或拖拽图片</span>
          </span>
        </button>
        <CardInspector
          :document="props.document"
          :template="props.template"
          :active-group="props.activeGroup"
          :field-errors="props.fieldErrors"
          :disabled="props.busy"
          @update:active-group="emit('update:activeGroup', $event)"
          @update-field="forwardFieldUpdate"
          @update-avatar="emit('update-avatar', $event)"
          @reset-field="emit('reset-field', $event)"
          @reset-avatar="emit('reset-avatar')"
          @avatar-file="emit('avatar-file', $event)"
        />
        <div class="editor-footer">
          <button
            class="ui-button ui-button-capsule-ghost footer-reset"
            type="button"
            data-reset-all
            :disabled="props.busy"
            @click="resetAll"
          >
            <svg
              aria-hidden="true"
              width="13"
              height="13"
              viewBox="0 0 24 24"
              fill="none"
              stroke="currentColor"
              stroke-width="2"
              stroke-linecap="round"
              stroke-linejoin="round"
            >
              <path d="M3 12a9 9 0 1 1 2.7 6.4M3 12V5m0 7h7" />
            </svg>
            全部重置
          </button>
          <p
            class="dirty-status"
            :data-state="props.dirty ? 'dirty' : 'clean'"
            role="status"
          >
            {{ props.dirty ? "已修改" : "默认状态" }}
          </p>
        </div>
      </div>
    </aside>
  </main>
</template>

<style scoped>
.card-editor-workspace {
  --rail-width: clamp(312px, 24vw, 336px);
  display: grid;
  grid-template-columns: calc(var(--rail-width) - 26px) minmax(0, 1fr);
  grid-template-rows: auto 1fr;
  column-gap: 16px;
  min-height: 100svh;
  padding: 0 14px 14px;
  background-color: rgb(var(--color-studio));
  color: rgb(var(--color-ink));
  transition:
    grid-template-columns 320ms cubic-bezier(0.22, 1, 0.36, 1),
    column-gap 320ms cubic-bezier(0.22, 1, 0.36, 1);
}

.card-editor-workspace.is-preview-expanded {
  grid-template-columns: 0px minmax(0, 1fr);
  column-gap: 0px;
}

.editor-toolbar-wrapper {
  grid-column: 1 / -1;
  display: flex;
  align-items: flex-start;
  justify-content: space-between;
  gap: 8px;
  min-height: 52px;
  padding: 10px 2px 4px 0;
  background: rgb(var(--color-studio));
}

.editor-stage {
  position: relative;
  display: flex;
  grid-column: 2;
  grid-row: 2;
  min-width: 0;
  flex-direction: column;
}

.editor-status-stack {
  position: absolute;
  top: 14px;
  left: 50%;
  z-index: 15;
  display: flex;
  flex-direction: column;
  align-items: center;
  gap: 6px;
  max-width: calc(100% - 28px);
  transform: translateX(-50%);
  pointer-events: none;
}

.editor-status-stack > * {
  pointer-events: auto;
}

.editor-preview-region {
  position: relative;
  display: grid;
  flex: 1;
  min-width: 0;
  min-height: 400px;
  place-items: center;
  padding: 24px 24px 68px;
  border: 1px solid rgba(15, 23, 42, 0.08);
  background: radial-gradient(
    circle at 50% 44%,
    #e6e9ef 0%,
    #c9cfd8 58%,
    #b6bdc7 100%
  );
  box-shadow:
    inset 0 1px 0 rgba(255, 255, 255, 0.65),
    0 1px 3px rgba(15, 23, 42, 0.04);
}

.editor-controls {
  grid-column: 1;
  grid-row: 2;
  min-width: 0;
  overflow: hidden;
  padding-top: 12px;
  transition:
    transform 320ms cubic-bezier(0.22, 1, 0.36, 1),
    opacity 200ms ease;
}

.editor-controls-inner {
  display: flex;
  flex-direction: column;
  gap: 12px;
  width: calc(var(--rail-width) - 26px);
  height: 100%;
}

.card-editor-workspace.is-preview-expanded .editor-controls {
  transform: translateX(-28px);
  opacity: 0;
  pointer-events: none;
}

.upload-card {
  justify-content: flex-start;
  gap: 13px;
  padding: 12px 14px;
  border: 1.5px dashed #c8cdd6;
  border-radius: 18px;
  background: linear-gradient(180deg, #e5e7ec 0%, #eef0f4 100%);
  box-shadow:
    inset 0 2px 4px rgba(15, 23, 42, 0.08),
    0 1px 0 rgba(255, 255, 255, 0.9);
  text-align: left;
  transition: background 150ms ease, border-color 150ms ease;
}

.upload-card:enabled:hover {
  border-color: #b4bcc8;
  background: linear-gradient(180deg, #dfe2e8 0%, #eaecf0 100%);
}

.upload-icon {
  display: grid;
  flex: 0 0 44px;
  height: 44px;
  place-items: center;
  border: 1px solid rgba(15, 23, 42, 0.06);
  border-radius: 12px;
  background: #ffffff;
  color: #18181b;
  box-shadow: 0 2px 6px rgba(15, 23, 42, 0.06);
}

.upload-title,
.upload-hint {
  display: block;
  line-height: 1.35;
}
.upload-title {
  font-size: 13.5px;
}
.upload-hint {
  margin-top: 2px;
  color: #6b7280;
  font-size: 11.5px;
  font-weight: 400;
}

.editor-footer {
  display: flex;
  justify-content: space-between;
  align-items: center;
  padding-inline: 2px;
  color: #525866;
  font-size: 12px;
}

.dirty-status {
  display: inline-flex;
  align-items: center;
  gap: 6px;
  min-height: 30px;
  padding: 0 6px;
  border: 0;
  background: transparent;
  color: #525866;
  font-size: 12px;
  font-weight: 500;
}
.dirty-status[data-state="dirty"]::before {
  width: 6px;
  height: 6px;
  border-radius: 50%;
  background: #3b82f6;
  content: "";
}

.footer-reset {
  min-height: 30px;
  gap: 6px;
  padding: 0 12px;
  font-size: 12px;
}
.studio-notice:not(:empty) {
  margin-bottom: 0;
}
.studio-notice[data-state="degraded"] {
  background: #fffbeb;
  color: #78350f;
}
.studio-notice[data-state="error"],
[data-resource-recovery] {
  background: #fef2f2;
  color: #991b1b;
}

@media (max-width: 64rem), (pointer: coarse) {
  .footer-reset {
    min-height: 44px;
  }
}

@media (prefers-reduced-motion: reduce) {
  .card-editor-workspace,
  .editor-preview-region,
  .editor-controls,
  .editor-controls-inner {
    transition: none;
  }
}

@media (max-width: 64rem) {
  .card-editor-workspace {
    grid-template-columns: minmax(0, 1fr);
    grid-template-rows: auto auto auto;
    row-gap: 0;
    padding: 0 max(12px, env(safe-area-inset-right))
      calc(12px + env(safe-area-inset-bottom))
      max(12px, env(safe-area-inset-left));
  }

  .card-editor-workspace.is-preview-expanded {
    grid-template-columns: minmax(0, 1fr);
  }

  .editor-toolbar-wrapper {
    position: sticky;
    top: 0;
    z-index: 20;
    flex-wrap: wrap;
    padding: max(6px, env(safe-area-inset-top)) 0 4px;
  }

  .editor-stage,
  .editor-controls {
    grid-column: 1;
    grid-row: auto;
  }
  .editor-controls {
    display: grid;
    grid-template-rows: 1fr;
    margin-top: 12px;
    padding: 0;
    transition:
      grid-template-rows 320ms cubic-bezier(0.22, 1, 0.36, 1),
      margin-top 320ms cubic-bezier(0.22, 1, 0.36, 1);
  }
  .editor-controls-inner {
    width: 100%;
    height: auto;
    min-height: 0;
    overflow: hidden;
    transition:
      transform 320ms cubic-bezier(0.22, 1, 0.36, 1),
      opacity 220ms ease;
  }
  .card-editor-workspace.is-preview-expanded .editor-controls {
    grid-template-rows: 0fr;
    margin-top: 0;
    transform: none;
    opacity: 1;
    pointer-events: none;
  }
  .card-editor-workspace.is-preview-expanded .editor-controls-inner {
    opacity: 0;
    transform: translateY(36px);
  }
  .editor-preview-region {
    min-height: clamp(
      240px,
      calc(min(100vw - 50px, 720px) * 0.6667 + 112px),
      592px
    );
    padding: 28px 12px 82px;
    transition: min-height 320ms cubic-bezier(0.22, 1, 0.36, 1);
  }
  .card-editor-workspace.is-preview-expanded .editor-preview-region {
    min-height: calc(
      100svh - var(--mobile-chrome-height, 72px) - env(safe-area-inset-bottom)
    );
  }
}

@media (prefers-color-scheme: dark) {
  .editor-preview-region {
    border-color: rgba(255, 255, 255, 0.08);
    background: radial-gradient(
      circle at 50% 44%,
      #262b36 0%,
      #1b1f28 58%,
      #13161d 100%
    );
    box-shadow:
      inset 0 1px 0 rgba(255, 255, 255, 0.06),
      0 2px 8px rgba(0, 0, 0, 0.35);
  }

  .upload-card {
    border-color: rgba(255, 255, 255, 0.16);
    background: linear-gradient(180deg, #161920 0%, #1b1f28 100%);
    box-shadow:
      inset 0 2px 4px rgba(0, 0, 0, 0.38),
      0 1px 0 rgba(255, 255, 255, 0.04);
  }

  .upload-card:enabled:hover {
    border-color: rgba(255, 255, 255, 0.26);
    background: linear-gradient(180deg, #1b1f28 0%, #212631 100%);
  }

  .upload-icon {
    border-color: rgba(255, 255, 255, 0.1);
    background: #262b36;
    color: #f4f4f5;
    box-shadow: 0 2px 6px rgba(0, 0, 0, 0.3);
  }

  .upload-hint {
    color: rgb(var(--color-muted));
  }

  .editor-footer,
  .dirty-status {
    color: rgb(var(--color-muted));
  }

  .dirty-status[data-state="dirty"]::before {
    background: #60a5fa;
  }

  .studio-notice[data-state="degraded"] {
    border-color: rgba(251, 191, 36, 0.28);
    background: rgba(69, 26, 3, 0.9);
    color: #fde68a;
  }

  .studio-notice[data-state="error"],
  [data-resource-recovery] {
    border-color: rgba(248, 113, 113, 0.28);
    background: rgba(69, 10, 10, 0.9);
    color: #fecaca;
  }
}
</style>
