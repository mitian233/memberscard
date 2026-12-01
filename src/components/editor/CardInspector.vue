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
  <aside class="ui-panel card-inspector" :aria-labelledby="`${idPrefix}-title`">
    <TabsRoot
      class="inspector-body flex flex-col"
      :model-value="props.activeGroup"
      activation-mode="manual"
      @update:model-value="selectGroup"
    >
      <header class="inspector-header">
        <h2 :id="`${idPrefix}-title`" class="inspector-title font-semibold">
          编辑控制台
        </h2>
        <p class="inspector-helper text-muted">
          编辑卡片信息与头像，改动会即时同步到预览。
        </p>
      </header>

      <TabsList
        class="inspector-tabs rounded-xl bg-surface-subtle"
        aria-label="编辑分组"
      >
        <TabsTrigger value="basic" :disabled="props.disabled" as-child>
          <button
            ref="basicTab"
            class="ui-button ui-button-quiet inspector-control inspector-tab data-[state=active]:bg-surface data-[state=active]:text-accent data-[state=active]:shadow-sm"
            type="button"
            :tabindex="props.activeGroup === 'basic' ? 0 : -1"
            @click="handleTabClick($event, 'basic')"
            @keydown="handleTabKeydown($event, 'basic')"
          >
            基本信息
          </button>
        </TabsTrigger>
        <TabsTrigger value="avatar" :disabled="props.disabled" as-child>
          <button
            ref="avatarTab"
            class="ui-button ui-button-quiet inspector-control inspector-tab data-[state=active]:bg-surface data-[state=active]:text-accent data-[state=active]:shadow-sm"
            type="button"
            :tabindex="props.activeGroup === 'avatar' ? 0 : -1"
            @click="handleTabClick($event, 'avatar')"
            @keydown="handleTabKeydown($event, 'avatar')"
          >
            头像调整
          </button>
        </TabsTrigger>
      </TabsList>

      <TabsContent
        :key="props.activeGroup"
        :value="props.activeGroup"
        class="inspector-panel"
        as="section"
      >
        <div v-if="props.activeGroup === 'basic'" class="inspector-fields">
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
  min-width: 18rem;
  border-radius: 1rem;
}

.inspector-body {
  gap: 1rem;
  padding: 1rem;
}

.inspector-header,
.inspector-fields,
.avatar-controls {
  display: flex;
  flex-direction: column;
  gap: 0.75rem;
}

.inspector-title,
.inspector-helper,
.field-error {
  margin: 0;
}

.inspector-title {
  font-size: 1rem;
  line-height: 1.4;
}

.inspector-helper {
  font-size: 0.875rem;
  line-height: 1.5;
}

.inspector-tabs {
  display: grid;
  grid-template-columns: repeat(2, minmax(0, 1fr));
  gap: 0.25rem;
  padding: 0.25rem;
}

.inspector-control {
  box-sizing: border-box;
  min-height: 44px;
}

.inspector-tab:disabled,
.reset-button:disabled,
.reset-avatar-button:disabled,
.inspector-input:disabled {
  cursor: not-allowed;
  opacity: 0.6;
}

.inspector-field {
  display: flex;
  flex-direction: column;
  gap: 0.375rem;
}

.inspector-field-heading {
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 0.5rem;
}

.field-label {
  min-height: auto;
  padding: 0;
  font-size: 0.875rem;
  font-weight: 600;
}

.inspector-input {
  width: 100%;
}

.reset-button {
  min-width: 3.75rem;
  font-size: 0.8125rem;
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

.inspector-control:focus-visible {
  outline: 3px solid theme("colors.accent");
  outline-offset: 2px;
}

.avatar-field-heading {
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 0.75rem;
}

.avatar-value {
  min-width: 4.5rem;
  font-variant-numeric: tabular-nums;
}

.avatar-control-pair {
  display: grid;
  grid-template-columns: minmax(0, 1fr) 6rem;
  align-items: center;
  gap: 0.75rem;
}

.avatar-range {
  width: 100%;
}

.avatar-number {
  font-variant-numeric: tabular-nums;
  text-align: right;
}
</style>
