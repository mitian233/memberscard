<script setup lang="ts">
import type { TemplateId } from "@/types/card";

const props = defineProps<{
  templateId: TemplateId;
  dirty: boolean;
  busy: boolean;
  compact?: boolean;
}>();

const emit = defineEmits<{
  "template-change": [id: TemplateId];
  "reset-all": [];
}>();

const templates = [
  { id: "current", label: "新版" },
  { id: "legacy", label: "经典版" },
] as const;

function selectTemplate(id: TemplateId) {
  if (props.busy || props.templateId === id) return;
  emit("template-change", id);
}

function resetAll() {
  if (props.busy) return;
  emit("reset-all");
}
</script>

<template>
  <div class="card-toolbar">
    <div class="toolbar-controls" role="toolbar" aria-label="模板切换">
      <button
        v-for="template in templates"
        :key="template.id"
        class="ui-button toolbar-control"
        type="button"
        :data-template="template.id"
        :aria-pressed="props.templateId === template.id"
        :disabled="props.busy"
        @click="selectTemplate(template.id)"
      >
        {{ template.label }}
      </button>
    </div>
    <div v-if="!props.compact" class="toolbar-footer">
      <button
        class="ui-button ui-button-capsule-ghost toolbar-control toolbar-reset"
        type="button"
        data-reset-all
        :disabled="props.busy"
        @click="resetAll"
      >
        全部重置
      </button>
      <p :data-state="props.dirty ? 'dirty' : 'clean'" role="status">
        {{ props.dirty ? "已修改" : "默认状态" }}
      </p>
    </div>
  </div>
</template>

<style scoped>
.card-toolbar {
  width: fit-content;
}

.toolbar-controls {
  display: flex;
  flex-wrap: wrap;
  gap: 2px;
  padding: 3px;
  border: 1px solid rgba(15, 23, 42, 0.06);
  border-radius: 999px;
  background: #e9ebef;
}

.toolbar-control {
  min-height: 30px;
  padding: 0 15px;
  border-radius: 999px;
  color: #64748b;
  font-size: 13px;
  white-space: nowrap;
}

.toolbar-control[aria-pressed="true"] {
  background: #ffffff;
  color: theme("colors.ink");
  box-shadow: 0 1px 3px rgba(15, 23, 42, 0.1);
}

.toolbar-control:focus-visible {
  outline: 2px solid theme("colors.accent");
  outline-offset: 1px;
}

.toolbar-footer {
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 8px;
  margin-top: 8px;
  font-size: 12px;
  color: #525866;
}

.toolbar-reset {
  padding: 0 12px;
  font-size: 12px;
}

@media (max-width: 64rem), (pointer: coarse) {
  .toolbar-control {
    min-width: 44px;
    min-height: 44px;
    padding-inline: 8px;
  }
}
</style>
