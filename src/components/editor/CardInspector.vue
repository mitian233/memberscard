<script setup lang="ts">
import { computed, useId, useTemplateRef } from "vue";
import { Label, TabsContent, TabsList, TabsRoot, TabsTrigger } from "reka-ui";
import type {
  AvatarTransform,
  CardDocument,
  CardField,
  CardTemplateDefinition,
  FieldValidationError,
} from "@/types/card";

export type InspectorGroup = "basic" | "avatar";
type AvatarNumberField = "left" | "top" | "scale";

const props = defineProps<{
  document: CardDocument;
  template: CardTemplateDefinition;
  activeGroup: InspectorGroup;
  fieldErrors: Readonly<Partial<Record<CardField, FieldValidationError>>>;
  disabled?: boolean;
}>();

const emit = defineEmits<{
  "update:activeGroup": [group: InspectorGroup];
  "update-field": [field: CardField, value: string];
  "update-avatar": [value: AvatarTransform];
  "reset-field": [field: CardField];
  "reset-avatar": [];
  "avatar-file": [file: File];
}>();

const idPrefix = `card-inspector-${useId()}`;
const basicTabRef = useTemplateRef<HTMLButtonElement>("basicTab");
const avatarTabRef = useTemplateRef<HTMLButtonElement>("avatarTab");
const fileInputRef = useTemplateRef<HTMLInputElement>("fileInput");

const fieldOrder = [
  "name",
  "nameEn",
  "bandName",
  "birthday",
] as const satisfies readonly CardField[];
const fieldLabels: Record<CardField, string> = {
  name: "姓名",
  nameEn: "英文名",
  bandName: "乐队名",
  birthday: "出生日期",
};

const avatarFieldOrder = [
  "left",
  "top",
  "scale",
] as const satisfies readonly AvatarNumberField[];
const avatarFieldLabels: Record<AvatarNumberField, string> = {
  left: "水平位置",
  top: "垂直位置",
  scale: "缩放",
};
const avatarControlConfig = {
  left: { min: -960, max: 960, step: 0.01 },
  top: { min: -960, max: 960, step: 0.01 },
  scale: { min: 0.1, max: 3, step: 0.01 },
} as const satisfies Record<
  AvatarNumberField,
  { min: number; max: number; step: number }
>;

const visibleFields = computed(() =>
  fieldOrder.filter(
    (field) =>
      props.template.fields[field] !== undefined &&
      props.document[field] !== undefined,
  ),
);

function fieldControlId(field: CardField) {
  return `${idPrefix}-field-${field}`;
}

function fieldErrorId(field: CardField) {
  return `${idPrefix}-field-${field}-error`;
}

function fileInputId() {
  return `${idPrefix}-avatar-file`;
}

function avatarControlId(field: AvatarNumberField) {
  return `${idPrefix}-avatar-${field}`;
}

function avatarFill(field: AvatarNumberField) {
  const { min, max } = avatarControlConfig[field];
  const percent = ((props.document.avatar[field] - min) / (max - min)) * 100;
  return `${Math.min(100, Math.max(0, percent))}%`;
}

function selectGroup(group: string | number) {
  if (props.disabled || (group !== "basic" && group !== "avatar")) return;
  emit("update:activeGroup", group);
}

function handleTabClick(event: MouseEvent, group: InspectorGroup) {
  // Reka selects on pointer down. A click without it can come from assistive technology.
  if (event.detail === 0) selectGroup(group);
}

function focusGroupTab(group: InspectorGroup) {
  if (group === "basic") {
    basicTabRef.value?.focus();
  } else {
    avatarTabRef.value?.focus();
  }
}

function handleTabKeydown(event: KeyboardEvent, group: InspectorGroup) {
  if (
    props.disabled ||
    event.altKey ||
    event.ctrlKey ||
    event.metaKey ||
    event.shiftKey
  )
    return;

  let nextGroup: InspectorGroup;
  switch (event.key) {
    case "ArrowLeft":
    case "ArrowUp":
      nextGroup = group === "basic" ? "avatar" : "basic";
      break;
    case "ArrowRight":
    case "ArrowDown":
      nextGroup = group === "basic" ? "avatar" : "basic";
      break;
    case "Home":
      nextGroup = "basic";
      break;
    case "End":
      nextGroup = "avatar";
      break;
    default:
      return;
  }

  event.preventDefault();
  selectGroup(nextGroup);
  focusGroupTab(nextGroup);
}

function handleFieldInput(field: CardField, event: Event) {
  if (props.disabled) return;
  const target = event.target as HTMLInputElement | null;
  if (!target) return;
  emit("update-field", field, target.value);
}

function resetField(field: CardField) {
  if (props.disabled) return;
  emit("reset-field", field);
}

function fieldError(field: CardField) {
  return props.fieldErrors[field];
}

function handleAvatarNumberInput(field: AvatarNumberField, event: Event) {
  if (props.disabled) return;
  const target = event.target as HTMLInputElement | null;
  const rawValue = target?.value ?? "";
  if (rawValue.trim() === "") return;

  const value = Number(rawValue);
  if (!Number.isFinite(value)) return;

  emit("update-avatar", {
    ...props.document.avatar,
    [field]: value,
  });
}

function handleAvatarFileChange(event: Event) {
  const target = event.target as HTMLInputElement | null;
  const file = target?.files?.[0];

  if (!props.disabled && file) {
    emit("avatar-file", file);
  }

  if (target) target.value = "";
  const fileInput = fileInputRef.value;
  if (fileInput) fileInput.value = "";
}

function resetAvatar() {
  if (props.disabled) return;
  emit("reset-avatar");
}
</script>

<template>
  <aside class="card-inspector" :aria-labelledby="`${idPrefix}-title`">
    <h2 :id="`${idPrefix}-title`" class="sr-only">编辑控制台</h2>
    <TabsRoot
      class="inspector-body flex flex-col"
      :model-value="props.activeGroup"
      activation-mode="manual"
      @update:model-value="selectGroup"
    >
      <TabsList class="inspector-tabs" aria-label="编辑分组">
        <TabsTrigger value="basic" :disabled="props.disabled" as-child>
          <button
            ref="basicTab"
            class="ui-button ui-button-quiet inspector-control inspector-tab"
            type="button"
            :tabindex="props.activeGroup === 'basic' ? 0 : -1"
            @click="handleTabClick($event, 'basic')"
            @keydown="handleTabKeydown($event, 'basic')"
          >
            <svg
              aria-hidden="true"
              width="14"
              height="14"
              viewBox="0 0 24 24"
              fill="none"
              stroke="currentColor"
              stroke-width="1.7"
              stroke-linecap="round"
            >
              <circle cx="12" cy="8" r="3.5" />
              <path d="M5 21v-2a4 4 0 0 1 4-4h6a4 4 0 0 1 4 4v2" />
            </svg>
            基本信息
          </button>
        </TabsTrigger>
        <TabsTrigger value="avatar" :disabled="props.disabled" as-child>
          <button
            ref="avatarTab"
            class="ui-button ui-button-quiet inspector-control inspector-tab"
            type="button"
            :tabindex="props.activeGroup === 'avatar' ? 0 : -1"
            @click="handleTabClick($event, 'avatar')"
            @keydown="handleTabKeydown($event, 'avatar')"
          >
            <svg
              aria-hidden="true"
              width="14"
              height="14"
              viewBox="0 0 24 24"
              fill="none"
              stroke="currentColor"
              stroke-width="1.7"
              stroke-linecap="round"
            >
              <path
                d="M4 6h5m4 0h7M4 12h10m4 0h2M4 18h2m4 0h10M9 3v6m5 0v6m-8 0v6"
              />
            </svg>
            头像位置
          </button>
        </TabsTrigger>
      </TabsList>

      <TabsContent
        :key="props.activeGroup"
        :value="props.activeGroup"
        class="inspector-panel rounded-2xl bg-surface"
        as="section"
      >
        <div v-if="props.activeGroup === 'basic'" class="inspector-fields">
          <div class="inspector-field-heading section-heading">
            <span>卡片信息</span>
            <span class="section-hint">也可双击画布编辑</span>
          </div>
          <div
            v-for="field in visibleFields"
            :key="field"
            class="inspector-field"
          >
            <div class="inspector-field-heading">
              <Label class="field-label" :for="fieldControlId(field)">
                {{ fieldLabels[field] }}
              </Label>
              <button
                class="ui-button ui-button-quiet inspector-control reset-button"
                type="button"
                :data-reset-field="field"
                :aria-label="`重置${fieldLabels[field]}`"
                :disabled="props.disabled"
                @click="resetField(field)"
              >
                重置
              </button>
            </div>
            <input
              :id="fieldControlId(field)"
              class="ui-field inspector-control inspector-input"
              :data-field="field"
              type="text"
              autocomplete="off"
              :disabled="props.disabled"
              :value="props.document[field]"
              :aria-invalid="fieldError(field) ? 'true' : undefined"
              :aria-describedby="
                fieldError(field) ? fieldErrorId(field) : undefined
              "
              @input="handleFieldInput(field, $event)"
            />
            <p
              v-if="fieldError(field)"
              :id="fieldErrorId(field)"
              class="field-error"
              role="alert"
              :data-field-error="field"
            >
              {{ fieldError(field)?.message }}
            </p>
          </div>
        </div>

        <div v-else class="avatar-controls">
          <div class="inspector-field avatar-upload-field">
            <Label class="field-label" :for="fileInputId()">更换头像</Label>
            <input
              :id="fileInputId()"
              ref="fileInput"
              class="ui-field ui-upload inspector-control inspector-input"
              type="file"
              accept="image/png,image/jpeg,image/webp"
              :disabled="props.disabled"
              @change="handleAvatarFileChange"
            />
          </div>

          <div
            v-for="field in avatarFieldOrder"
            :key="field"
            v-memo="[props.document.avatar[field], props.disabled]"
            class="inspector-field avatar-slider-field"
          >
            <div class="avatar-field-heading">
              <Label class="field-label" :for="avatarControlId(field)">
                {{ avatarFieldLabels[field] }}
              </Label>
              <output class="ui-chip avatar-value">
                {{ props.document.avatar[field] }}
              </output>
            </div>
            <div class="avatar-control-pair">
              <input
                class="ui-range inspector-control avatar-range"
                type="range"
                :data-avatar-range="field"
                :style="{ '--avatar-fill': avatarFill(field) }"
                :aria-label="`${avatarFieldLabels[field]}拉杆`"
                :min="avatarControlConfig[field].min"
                :max="avatarControlConfig[field].max"
                :step="avatarControlConfig[field].step"
                :disabled="props.disabled"
                :value="props.document.avatar[field]"
                @input="handleAvatarNumberInput(field, $event)"
              />
              <input
                :id="avatarControlId(field)"
                class="ui-field inspector-control inspector-input avatar-number"
                :data-avatar-field="field"
                type="number"
                :min="avatarControlConfig[field].min"
                :max="avatarControlConfig[field].max"
                :step="avatarControlConfig[field].step"
                autocomplete="off"
                :disabled="props.disabled"
                :value="props.document.avatar[field]"
                @input="handleAvatarNumberInput(field, $event)"
              />
            </div>
          </div>

          <button
            class="ui-button ui-button-secondary inspector-control reset-avatar-button"
            type="button"
            data-reset-avatar
            :disabled="props.disabled"
            @click="resetAvatar"
          >
            恢复默认头像
          </button>
        </div>
      </TabsContent>
    </TabsRoot>
  </aside>
</template>

<style scoped>
.card-inspector {
  display: flex;
  flex: 1;
  min-width: 0;
}

.inspector-body {
  width: 100%;
  min-width: 0;
}

.inspector-panel {
  flex: 1;
  min-width: 0;
  padding: 16px;
  border: 1px solid theme("colors.line");
  box-shadow: 0 2px 10px rgba(15, 23, 42, 0.03);
}

.inspector-fields,
.avatar-controls {
  display: flex;
  flex-direction: column;
  gap: 14px;
}

.inspector-tabs {
  position: relative;
  z-index: 1;
  display: grid;
  grid-template-columns: repeat(2, minmax(0, 1fr));
  gap: 4px;
  margin-bottom: -1px;
  padding-inline: 4px;
}

.inspector-tab {
  min-height: 36px;
  gap: 6px;
  padding: 0 4px;
  border: 1px solid transparent;
  border-bottom: 0;
  border-radius: 12px 12px 0 0;
  color: #64646e;
  font-size: 13px;
}

.inspector-tab[data-state="active"] {
  border-color: theme("colors.line");
  background: white;
  color: theme("colors.ink");
  box-shadow: 0 -2px 6px rgba(15, 23, 42, 0.02);
}

.inspector-field {
  display: flex;
  flex-direction: column;
  gap: 5px;
}

.inspector-field-heading,
.avatar-field-heading {
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 8px;
}

.section-heading {
  font-size: 12px;
  font-weight: 600;
}
.section-hint {
  color: theme("colors.muted");
  font-size: 11px;
  font-weight: 400;
}
.field-label {
  color: theme("colors.muted");
  font-size: 12px;
  font-weight: 500;
}

.inspector-input {
  width: 100%;
  min-height: 36px;
  padding: 4px 11px;
  border-color: #d9dde4;
  border-radius: 9px;
  font-size: 13px;
  font-weight: 500;
}

.inspector-input[aria-invalid="true"] {
  border-color: #b91c1c;
}
.reset-button {
  min-width: 44px;
  min-height: 22px;
  padding: 0 4px;
  color: theme("colors.muted");
  font-size: 11px;
}
.reset-avatar-button {
  width: 100%;
}

.field-error {
  color: #b42318;
  font-size: 0.8125rem;
  font-weight: 600;
  line-height: 1.4;
}

.inspector-control:focus-visible,
.inspector-panel:focus-visible {
  outline: 2px solid theme("colors.accent");
  outline-offset: 2px;
}

.avatar-value {
  font-variant-numeric: tabular-nums;
}

.avatar-control-pair {
  display: grid;
  grid-template-columns: minmax(0, 1fr) 5rem;
  align-items: center;
  gap: 8px;
}

.avatar-range {
  appearance: none;
  min-height: 34px;
  border: 1px solid #d9dde4;
  border-radius: 9px;
  background: linear-gradient(
    to right,
    #dfe3ea 0 var(--avatar-fill),
    #f3f4f6 var(--avatar-fill) 100%
  );
  cursor: ew-resize;
}

.avatar-range::-webkit-slider-thumb {
  appearance: none;
  width: 4px;
  height: 24px;
  border-radius: 2px;
  background: #616b79;
}

.avatar-range::-moz-range-thumb {
  width: 4px;
  height: 24px;
  border: 0;
  border-radius: 2px;
  background: #616b79;
}

.avatar-number {
  font-variant-numeric: tabular-nums;
  text-align: right;
}

@media (max-width: 64rem), (pointer: coarse) {
  .inspector-control {
    min-height: 44px;
  }
  .inspector-input {
    font-size: 16px;
  }
}
</style>
