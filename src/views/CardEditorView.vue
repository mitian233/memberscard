<script setup lang="ts">
import { computed, ref } from "vue";
import CardEditorWorkspace from "@/components/editor/CardEditorWorkspace.vue";
import EditorDialog from "@/components/editor/EditorDialog.vue";
import KubaiIcon from "@/components/icons/KubaiIcon.vue";
import type { InspectorGroup } from "@/components/editor/CardInspector.vue";
import {
  type CardTemplateRegistry,
  useCardEditor,
} from "@/composables/useCardEditor";
import { useAvatarUploadWorkflow } from "@/composables/useAvatarUploadWorkflow";
import {
  type UseCardExportWorkflowOptions,
  useCardExportWorkflow,
} from "@/composables/useCardExportWorkflow";
import { loadAvatarFile } from "@/editor/avatarUpload";
import type { CardCanvasController } from "@/fabric/cardCanvasController";
import { currentCardTemplate } from "@/templates/currentCardTemplate";
import { legacyCardTemplate } from "@/templates/legacyCardTemplate";
import type {
  CardField,
  CardPatch,
  EditorSelection,
  FieldValidationError,
  ResourceStatus,
  TemplateId,
} from "@/types/card";

interface Props {
  initialTemplateId: TemplateId;
  canvasController?: CardCanvasController;
  avatarLoader?: typeof loadAvatarFile;
  exportOptions?: UseCardExportWorkflowOptions;
}

const props = defineProps<Props>();

const templates: CardTemplateRegistry = {
  current: currentCardTemplate,
  legacy: legacyCardTemplate,
};

const editor = useCardEditor({
  templates,
  initialTemplateId: props.initialTemplateId,
});
const avatarWorkflow = useAvatarUploadWorkflow(editor, props.avatarLoader);
const exportWorkflow = useCardExportWorkflow(editor, props.exportOptions);

const activeGroup = ref<InspectorGroup>("basic");
const pendingTemplateName = computed(() => {
  const id = editor.pendingTemplateId.value;
  if (id === null) return null;
  return id === "current" ? "新版" : "经典版";
});

const avatarWorking = computed(() => avatarWorkflow.working.value);
const busy = computed(() => editor.isBusy.value || avatarWorking.value);
const canExport = computed(
  () => editor.canExport.value && !avatarWorking.value,
);
const canCopy = computed(
  () => exportWorkflow.canCopy.value && !avatarWorking.value,
);
const document = computed(() => editor.document.value);
const template = computed(() => editor.template.value);
const canvasSyncRequest = computed(() => editor.canvasSyncRequest.value);
const fieldErrors = computed(() => editor.fieldErrors.value);
const resourceStatus = computed(() => editor.resourceStatus.value);
const uploadMessage = computed(() => avatarWorkflow.message.value);
const dirty = computed(() => editor.isDirty.value);
const isExporting = computed(() => editor.isExporting.value);
const statusMessage = computed(() => editor.statusMessage.value);
const copyUnavailableReason = computed(
  () => exportWorkflow.copyUnavailableReason.value,
);

function handleTemplateChange(id: TemplateId): void {
  const result = editor.requestTemplateChange(id);
  if (result === "changed") {
    activeGroup.value = "basic";
  }
}

function cancelTemplateChange(): void {
  editor.cancelTemplateChange();
}

function confirmTemplateChange(): void {
  const confirmed = editor.confirmTemplateChange();
  if (confirmed !== null) {
    activeGroup.value = "basic";
  }
}

function handleCanvasSettled(
  payload: Parameters<typeof editor.handleCanvasSettled>[0],
): void {
  editor.handleCanvasSettled(payload);
}

function handleCanvasFailure(
  revision: number,
  status: Extract<ResourceStatus, { state: "error" }>,
): void {
  editor.handleCanvasFailure(revision, status);
}

function handleCanvasPatch(patch: CardPatch, source: "canvas"): void {
  editor.handleCanvasPatch(patch, source);
}

function handleSelectionChange(selection: EditorSelection): void {
  editor.handleSelectionChange(selection);
}

function handleFieldValidation(
  field: CardField,
  error: FieldValidationError | null,
): void {
  editor.handleFieldValidation(field, error);
}

function handleEditCancel(field: CardField, restoredValue: string): void {
  // The canvas has already restored its own value; this event is informational.
  void field;
  void restoredValue;
}

function handleResetAll(): void {
  editor.resetAll();
  activeGroup.value = "basic";
}
</script>

<template>
  <CardEditorWorkspace
    :document="document"
    :template="template"
    :sync-request="canvasSyncRequest"
    :active-group="activeGroup"
    :field-errors="fieldErrors"
    :resource-status="resourceStatus"
    :upload-message="uploadMessage"
    :dirty="dirty"
    :busy="busy"
    :is-exporting="isExporting"
    :can-export="canExport"
    :can-copy="canCopy"
    :status-message="statusMessage"
    :copy-unavailable-reason="copyUnavailableReason"
    :canvas-controller="props.canvasController"
    @update:active-group="activeGroup = $event"
    @template-change="handleTemplateChange"
    @reset-all="handleResetAll"
    @canvas-ready="handleCanvasSettled"
    @resource-error="handleCanvasFailure($event.revision, $event.status)"
    @canvas-change="handleCanvasPatch"
    @selection-change="handleSelectionChange"
    @edit-cancel="handleEditCancel"
    @validation-error="handleFieldValidation"
    @update-primary-color="editor.updatePrimaryColor"
    @reset-primary-color="editor.resetPrimaryColor"
    @update-field="editor.updateField"
    @update-avatar="editor.updateAvatar"
    @reset-field="editor.resetField"
    @reset-avatar="editor.resetAvatar"
    @avatar-file="void avatarWorkflow.upload($event)"
    @copy="void exportWorkflow.copyPng()"
    @export="void exportWorkflow.savePng()"
  />

  <EditorDialog
    :open="pendingTemplateName !== null"
    :title="pendingTemplateName ? `切换到「${pendingTemplateName}」？` : ''"
    :description="
      pendingTemplateName ? '当前已编辑的文字与头像将恢复默认。' : ''
    "
    @close="cancelTemplateChange"
  >
    <template #icon>
      <span class="template-dialog-icon" aria-hidden="true">
        <KubaiIcon name="arrow-left-right" :size="15" />
      </span>
    </template>
    <template #actions>
      <div class="template-dialog-actions">
        <button
          class="ui-button ui-button-secondary template-dialog-cancel"
          type="button"
          @click="cancelTemplateChange"
        >
          保留当前修改
        </button>
        <button
          class="ui-button ui-button-accent template-dialog-confirm"
          type="button"
          @click="confirmTemplateChange"
        >
          切换到{{ pendingTemplateName }}
        </button>
      </div>
    </template>
  </EditorDialog>
</template>

<style scoped>
.template-dialog-icon {
  display: grid;
  width: 30px;
  height: 30px;
  flex: 0 0 auto;
  place-items: center;
  border: 1px solid rgba(15, 23, 42, 0.08);
  border-radius: 9px;
  background: linear-gradient(180deg, #f8f9fb 0%, #eceff4 100%);
  color: #3f4451;
  box-shadow:
    inset 0 1px 0 rgba(255, 255, 255, 0.9),
    0 1px 2px rgba(15, 23, 42, 0.05);
}

.template-dialog-actions {
  display: grid;
  width: 100%;
  grid-template-columns: repeat(2, minmax(0, 1fr));
  gap: 0.625rem;
}

.template-dialog-cancel,
.template-dialog-confirm {
  padding-inline: 0.75rem;
  font-size: 13px;
  white-space: nowrap;
}

.template-dialog-confirm {
  border: 1px solid rgba(255, 255, 255, 0.14);
  background: linear-gradient(180deg, #686d76, #525760);
  box-shadow:
    0 2px 6px rgba(15, 23, 42, 0.18),
    inset 0 1px 0 rgba(255, 255, 255, 0.22);
}

.template-dialog-confirm:enabled:hover {
  background: linear-gradient(180deg, #5d626b, #454a53);
}

.template-dialog-actions :deep(button) {
  min-width: 44px;
  min-height: 44px;
}

.template-dialog-actions :deep(button:focus-visible) {
  outline: 2px solid rgb(var(--color-accent));
  outline-offset: 2px;
}

@media (prefers-color-scheme: dark) {
  .template-dialog-icon {
    border-color: rgba(255, 255, 255, 0.1);
    background: linear-gradient(180deg, #262b36 0%, #1d212a 100%);
    color: #e4e4e7;
    box-shadow:
      inset 0 1px 0 rgba(255, 255, 255, 0.08),
      0 1px 3px rgba(0, 0, 0, 0.3);
  }

  .template-dialog-confirm {
    border-color: rgba(255, 255, 255, 0.16);
    background: linear-gradient(180deg, #4b5260, #3a404c);
    box-shadow:
      0 2px 8px rgba(0, 0, 0, 0.35),
      inset 0 1px 0 rgba(255, 255, 255, 0.16);
  }

  .template-dialog-confirm:enabled:hover {
    background: linear-gradient(180deg, #565e6d, #444b59);
  }
}
</style>
