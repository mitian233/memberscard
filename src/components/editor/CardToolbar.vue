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
      <p :data-state="props.dirty ? 'dirty' : 'clean'" role="status">
        {{ props.dirty ? "已修改" : "默认状态" }}
      </p>
      <button
        class="ui-button ui-button-quiet toolbar-control"
        type="button"
        data-reset-all
        :disabled="props.busy"
        @click="resetAll"
      >
        全部重置
      </button>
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
  border: 1px solid rgba(15, 23, 42, 0.05);
  border-radius: 10px;
  background: #e7e9ee;
}

.toolbar-control {
  min-height: 30px;
  padding: 0 14px;
  border-radius: 7px;
  color: #566579;
  font-size: 13px;
  white-space: nowrap;
}

.toolbar-control[aria-pressed="true"] {
  background: white;
  color: theme("colors.ink");
  box-shadow: 0 1px 2px rgba(15, 23, 42, 0.08);
}

.toolbar-control:focus-visible {
  outline: 2px solid theme("colors.accent");
  outline-offset: 1px;
}

.toolbar-footer {
  display: flex;
  align-items: center;
  justify-content: space-between;
  font-size: 12px;
  color: theme("colors.muted");
}

@media (max-width: 64rem), (pointer: coarse) {
  .toolbar-control {
    min-width: 44px;
    min-height: 44px;
    padding-inline: 8px;
  }
}
</style>
