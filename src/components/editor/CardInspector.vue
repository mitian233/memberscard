<script setup lang="ts">
import { computed, ref, useId, useTemplateRef } from "vue";
import { Label, TabsContent, TabsList, TabsRoot, TabsTrigger } from "reka-ui";
import { normalizeHexColor } from "@/editor/cardTheme";
import KubaiIcon from "@/components/icons/KubaiIcon.vue";
import type {
  AvatarTransform,
  CardDocument,
  CardField,
  CardTemplateDefinition,
  FieldValidationError,
} from "@/types/card";

export type InspectorGroup = "basic" | "avatar";
type AvatarNumberField = "left" | "top" | "scale";

const minitool = Boolean(import.meta.env.XHS);
const focusedSlider = ref<AvatarNumberField | null>(null);

const props = defineProps<{
  document: CardDocument;
  template: CardTemplateDefinition;
  activeGroup: InspectorGroup;
  fieldErrors: Readonly<Partial<Record<CardField, FieldValidationError>>>;
  disabled?: boolean;
  loading?: boolean;
}>();

const emit = defineEmits<{
  "update:activeGroup": [group: InspectorGroup];
  "update-primary-color": [color: string];
  "reset-primary-color": [];
  "update-field": [field: CardField, value: string];
  "update-avatar": [value: AvatarTransform];
  "reset-field": [field: CardField];
  "reset-avatar": [];
  "avatar-file": [file: File];
}>();

const themeDisabled = computed(() => props.disabled || props.loading);
// Preserve the typed shorthand while the user continues to six digits.
const hexDraft = ref<string | null>(null);

function handleColorInput(event: Event) {
  if (themeDisabled.value) return;
  const input = event.target as HTMLInputElement;
  hexDraft.value = input.type === "text" ? input.value : null;
  const color = normalizeHexColor(input.value);
  if (color) emit("update-primary-color", color);
}

const idPrefix = `card-inspector-${useId()}`;
const basicTabRef = useTemplateRef<HTMLButtonElement>("basicTab");
const avatarTabRef = useTemplateRef<HTMLButtonElement>("avatarTab");
const fileInputRef = useTemplateRef<HTMLInputElement>("fileInput");
const pressedSlider = ref<AvatarNumberField | null>(null);
const draggingSlider = ref<AvatarNumberField | null>(null);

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

function avatarRatio(field: AvatarNumberField): number {
  const { min, max } = avatarControlConfig[field];
  const ratio = (props.document.avatar[field] - min) / (max - min);
  return Math.min(1, Math.max(0, ratio));
}

function avatarFill(field: AvatarNumberField): string {
  return `calc(6px + (100% - 12px) * ${avatarRatio(field)})`;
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

function handleRangePointerDown(field: AvatarNumberField) {
  if (props.disabled) return;
  pressedSlider.value = field;
}

function handleRangePointerMove(field: AvatarNumberField) {
  if (pressedSlider.value === field) {
    draggingSlider.value = field;
  }
}

function stopRangeDrag() {
  pressedSlider.value = null;
  draggingSlider.value = null;
}
</script>

<template>
  <aside class="card-inspector" :aria-labelledby="`${idPrefix}-title`">
    <h2 :id="`${idPrefix}-title`" class="sr-only">编辑控制台</h2>
    <TabsRoot
      class="inspector-body flex flex-col"
      :data-active="props.activeGroup"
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
            <KubaiIcon name="user" class="tab-icon" :size="14" />
            <span>基本信息</span>
            <svg class="tab-fillet right" viewBox="0 0 14 14" aria-hidden="true">
              <path
                d="M0 0 A14 14 0 0 0 14 14 L0 14 Z"
                fill="rgb(var(--color-surface))"
              />
              <path
                d="M0 0 A14 14 0 0 0 14 14"
                fill="none"
                stroke="var(--color-line)"
                stroke-width="1"
              />
            </svg>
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
            <svg class="tab-fillet left" viewBox="0 0 14 14" aria-hidden="true">
              <path
                d="M14 0 A14 14 0 0 1 0 14 L14 14 Z"
                fill="rgb(var(--color-surface))"
              />
              <path
                d="M14 0 A14 14 0 0 1 0 14"
                fill="none"
                stroke="var(--color-line)"
                stroke-width="1"
              />
            </svg>
            <KubaiIcon name="sliders" class="tab-icon" :size="14" />
            <span>头像位置</span>
          </button>
        </TabsTrigger>
      </TabsList>

      <TabsContent
        :key="props.activeGroup"
        :value="props.activeGroup"
        class="inspector-panel bg-surface"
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
            <div class="field-pill" :class="{ 'is-invalid': minitool && fieldError(field) }">
              <Label class="field-label" :for="fieldControlId(field)">
                {{ fieldLabels[field] }}
              </Label>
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
              <button
                class="ui-button ui-button-capsule-ghost inspector-control reset-button"
                type="button"
                :data-reset-field="field"
                :aria-label="`重置${fieldLabels[field]}`"
                :disabled="props.disabled"
                @click="resetField(field)"
              >
                重置
              </button>
            </div>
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
          <section
            v-if="props.template.theme && props.document.primaryColor !== undefined"
            class="theme-controls"
          >
            <h3 class="section-heading">主题色调</h3>
            <div class="theme-presets" role="group" aria-label="主题色预设">
              <button
                v-for="preset in props.template.theme.presets"
                :key="preset.id"
                type="button"
                class="theme-preset inspector-control"
                :aria-label="preset.label"
                :title="preset.label"
                :aria-pressed="props.document.primaryColor === preset.color"
                :disabled="themeDisabled"
                @click="emit('update-primary-color', preset.color)"
              >
                <span :style="{ backgroundColor: preset.color }" />
              </button>
            </div>
            <div class="field-pill theme-pill">
              <input
                type="color"
                class="theme-picker inspector-control"
                aria-label="自定义主题色"
                :value="props.document.primaryColor"
                :disabled="themeDisabled"
                @input="handleColorInput"
              />
              <input
                type="text"
                class="ui-field inspector-control inspector-input"
                aria-label="主题色 HEX"
                autocomplete="off"
                spellcheck="false"
                :value="hexDraft ?? props.document.primaryColor"
                :disabled="themeDisabled"
                @input="handleColorInput"
                @blur="hexDraft = null"
              />
              <button
                type="button"
                class="ui-button ui-button-capsule-ghost inspector-control reset-button"
                data-reset-primary-color
                aria-label="重置主题色"
                :disabled="themeDisabled"
                @click="emit('reset-primary-color')"
              >
                重置
              </button>
            </div>
          </section>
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
            v-memo="[
              props.document.avatar[field],
              props.disabled,
              draggingSlider === field,
              minitool && focusedSlider === field,
            ]"
            class="inspector-field avatar-slider-field"
          >
            <Label class="field-label" :for="avatarControlId(field)">
              {{ avatarFieldLabels[field] }}
            </Label>
            <div class="avatar-control-pair">
              <div
                class="slider-well"
                :class="{ 'is-focused': minitool && focusedSlider === field }"
                :data-dragging="draggingSlider === field ? 'true' : 'false'"
                :data-disabled="props.disabled ? 'true' : 'false'"
              >
                <div
                  class="slider-well-fill"
                  :style="{ width: avatarFill(field) }"
                  aria-hidden="true"
                >
                  <span class="slider-well-thumb" />
                </div>
                <span class="slider-well-mid" aria-hidden="true" />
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
                  @pointerdown="handleRangePointerDown(field)"
                  @pointermove="handleRangePointerMove(field)"
                  @pointerup="stopRangeDrag"
                  @pointercancel="stopRangeDrag"
                  @focus="() => { if (minitool) focusedSlider = field }"
                  @blur="() => { if (minitool) focusedSlider = null; stopRangeDrag() }"
                  @input="handleAvatarNumberInput(field, $event)"
                />
              </div>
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
  filter: drop-shadow(0 2px 8px rgba(15, 23, 42, 0.04));
}

.inspector-panel {
  position: relative;
  z-index: 1;
  flex: 1;
  min-width: 0;
  padding: 16px;
  border: 1px solid var(--color-line);
  border-radius: 18px;
  background-color: rgb(var(--color-surface));
}

.inspector-body[data-active="basic"] .inspector-panel {
  border-top-left-radius: 0;
}

.inspector-body[data-active="avatar"] .inspector-panel {
  border-top-right-radius: 0;
}

.inspector-fields,
.avatar-controls {
  display: flex;
  flex-direction: column;
  gap: 12px;
}

.inspector-tabs {
  position: relative;
  z-index: 3;
  display: grid;
  grid-template-columns: repeat(2, minmax(0, 1fr));
  gap: 0;
  margin-bottom: -1px;
  padding: 0;
}

.inspector-tab {
  position: relative;
  min-height: 40px;
  gap: 7px;
  padding: 0 8px;
  border: 1px solid transparent;
  border-bottom: 0;
  border-radius: 16px 16px 0 0;
  color: #525866;
  font-size: 13px;
}

.inspector-tab .tab-icon {
  color: #6b7280;
}

.inspector-tab[data-state="active"] {
  border-color: var(--color-line);
  background: rgb(var(--color-surface));
  color: rgb(var(--color-ink));
}

.inspector-tab[data-state="active"] .tab-icon {
  color: #2563eb;
}

.inspector-tab[data-state="active"]::after {
  content: "";
  position: absolute;
  left: 0;
  right: 0;
  bottom: -2px;
  height: 3px;
  background: rgb(var(--color-surface));
  z-index: 2;
}

.tab-fillet {
  position: absolute;
  bottom: 0;
  width: 14px;
  height: 14px;
  pointer-events: none;
  display: none;
  z-index: 3;
}

.inspector-tab[data-state="active"] .tab-fillet {
  display: block;
}

.tab-fillet.right {
  right: -14px;
}

.tab-fillet.left {
  left: -14px;
}

.inspector-field {
  display: flex;
  flex-direction: column;
  gap: 5px;
}

.field-pill {
  display: grid;
  grid-template-columns: 56px minmax(0, 1fr) auto;
  align-items: center;
  gap: 6px;
  min-height: 40px;
  padding: 0 6px 0 13px;
  border: 0;
  border-radius: 12px;
  background: linear-gradient(180deg, #eceef2 0%, #f5f6f8 100%);
  box-shadow:
    inset 0 1.5px 3px rgba(15, 23, 42, 0.08),
    inset 0 0 0 1px rgba(15, 23, 42, 0.045),
    0 1px 0 rgba(255, 255, 255, 0.9);
  transition: background 140ms ease, box-shadow 140ms ease;
}

.field-pill:focus-within {
  background: linear-gradient(180deg, #f3f5f8 0%, #ffffff 100%);
  box-shadow:
    inset 0 1px 2px rgba(15, 23, 42, 0.05),
    0 0 0 2px rgba(37, 99, 235, 0.25);
}

.field-pill:has(.inspector-input[aria-invalid="true"]) {
  box-shadow:
    inset 0 1.5px 3px rgba(15, 23, 42, 0.07),
    inset 0 0 0 1.5px rgba(185, 28, 28, 0.65);
}

.inspector-field-heading {
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 8px;
}

.section-heading {
  font-size: 12px;
  font-weight: 600;
  color: rgb(var(--color-muted));
}
.section-hint {
  color: #9ca3af;
  font-size: 11px;
  font-weight: 400;
}
.field-label {
  color: rgb(var(--color-muted));
  font-size: 12px;
  font-weight: 500;
  white-space: nowrap;
}

.inspector-input {
  width: 100%;
  min-height: 36px;
  padding: 4px 11px;
  border-color: rgba(15, 23, 42, 0.06);
  border-radius: 12px;
  font-size: 13px;
  font-weight: 500;
}

.field-pill .inspector-input {
  min-height: 34px;
  padding: 4px 2px;
  border: 0;
  border-radius: 0;
  background: transparent;
  box-shadow: none;
  outline: none;
}

.field-pill .inspector-input:focus,
.field-pill .inspector-input:focus-visible {
  background: transparent;
  box-shadow: none;
  outline: none;
}

.inspector-input[aria-invalid="true"] {
  border-color: #b91c1c;
}
.reset-button {
  min-width: 44px;
  min-height: 26px;
  padding: 0 10px;
  font-size: 11px;
  opacity: 0.72;
}
.field-pill:hover .reset-button,
.field-pill:focus-within .reset-button {
  opacity: 1;
}
.reset-avatar-button {
  width: 100%;
  min-height: 36px;
}

.field-error {
  color: #b42318;
  font-size: 0.8125rem;
  font-weight: 600;
  line-height: 1.4;
}

.inspector-control:focus-visible,
.inspector-panel:focus-visible {
  outline: 2px solid rgb(var(--color-accent));
  outline-offset: 2px;
}

.avatar-control-pair {
  display: grid;
  grid-template-columns: minmax(0, 1fr) 6rem;
  align-items: center;
  gap: 8px;
}

.slider-well {
  position: relative;
  display: flex;
  align-items: center;
  min-height: 40px;
  border-radius: 12px;
  overflow: hidden;
  background: linear-gradient(180deg, #eceef2 0%, #f5f6f8 100%);
  box-shadow:
    inset 0 1.5px 3px rgba(15, 23, 42, 0.08),
    inset 0 0 0 1px rgba(15, 23, 42, 0.045),
    0 1px 0 rgba(255, 255, 255, 0.9);
}

.slider-well[data-disabled="true"] {
  opacity: 0.6;
}

.slider-well:has(.avatar-range:focus-visible) {
  box-shadow:
    inset 0 1px 2px rgba(15, 23, 42, 0.05),
    0 0 0 2px rgba(37, 99, 235, 0.25);
}

.slider-well-fill {
  position: absolute;
  left: 0;
  top: 0;
  bottom: 0;
  background: linear-gradient(
    180deg,
    rgba(15, 23, 42, 0.06) 0%,
    rgba(15, 23, 42, 0.025) 100%
  );
  pointer-events: none;
  transition: width 260ms cubic-bezier(0.22, 1, 0.36, 1);
}

.slider-well[data-dragging="true"] .slider-well-fill {
  transition: none;
}

.slider-well-thumb {
  position: absolute;
  right: 0;
  top: 50%;
  width: 3px;
  height: 16px;
  border-radius: 999px;
  transform: translate(50%, -50%);
  background: #8e95a2;
}

.slider-well-mid {
  position: absolute;
  left: 50%;
  top: 50%;
  width: 1px;
  height: 10px;
  transform: translate(-50%, -50%);
  background: rgba(15, 23, 42, 0.1);
  pointer-events: none;
}

.avatar-range {
  appearance: none;
  position: relative;
  z-index: 1;
  width: 100%;
  min-height: 40px;
  margin: 0;
  background: transparent;
  opacity: 0;
  cursor: ew-resize;
}

.avatar-range::-webkit-slider-thumb {
  appearance: none;
  width: 12px;
  height: 40px;
}

.avatar-range::-moz-range-thumb {
  width: 12px;
  height: 40px;
  border: 0;
}

.avatar-range:focus-visible {
  outline: none;
}

.theme-controls {
  display: grid;
  gap: 8px;
  padding-top: 12px;
  border-top: 1px solid var(--color-line);
}

.theme-presets {
  display: flex;
  flex-wrap: wrap;
}

.theme-preset {
  display: grid;
  place-items: center;
  flex: 1 0 26px;
  height: 30px;
  padding: 0;
  border-radius: 50%;
}

.theme-preset span {
  width: 18px;
  height: 18px;
  border: 1px solid rgb(var(--color-ink) / 0.24);
  border-radius: 50%;
}

.theme-preset[aria-pressed="true"] span {
  outline: 2px solid rgb(var(--color-ink));
  outline-offset: 2px;
}

.theme-pill {
  grid-template-columns: auto minmax(0, 1fr) auto;
  padding-left: 6px;
}

.theme-picker {
  width: 34px;
  height: 34px;
  padding: 4px;
  background: transparent;
  border: 0;
  border-radius: 8px;
}

.theme-picker::-webkit-color-swatch-wrapper {
  padding: 0;
}

.theme-picker::-webkit-color-swatch {
  border-radius: 6px;
  border: 1px solid rgb(var(--color-ink) / 0.24);
}

.theme-picker::-moz-color-swatch {
  border-radius: 6px;
  border: 1px solid rgb(var(--color-ink) / 0.24);
}

.theme-picker:enabled,
.theme-preset:enabled {
  cursor: pointer;
}

.theme-picker:disabled,
.theme-preset:disabled {
  opacity: 0.5;
}

@media (prefers-reduced-motion: reduce) {
  .theme-pill,
  .theme-pill .reset-button,
  .slider-well-fill {
    transition: none;
  }
}

.avatar-number {
  min-height: 40px;
  padding: 4px 8px;
  font-variant-numeric: tabular-nums;
  text-align: right;
}

@media (max-width: 64rem), (pointer: coarse) {
  .theme-preset {
    flex: 0 0 44px;
  }
  .theme-controls .inspector-control {
    min-width: 44px;
    min-height: 44px;
  }
  .inspector-control {
    min-height: 44px;
  }
  .inspector-input {
    font-size: 16px;
  }
  .avatar-control-pair {
    grid-template-columns: minmax(0, 1fr) 6.5rem;
  }
}

@media (prefers-color-scheme: dark) {
  .inspector-body {
    filter: drop-shadow(0 4px 12px rgba(0, 0, 0, 0.35));
  }

  .inspector-tab {
    color: rgb(var(--color-muted));
  }

  .inspector-tab .tab-icon {
    color: #94a3b8;
  }

  .inspector-tab[data-state="active"] .tab-icon {
    color: #60a5fa;
  }

  .field-pill,
  .slider-well {
    background: linear-gradient(180deg, #13161c 0%, #171b23 100%);
    box-shadow:
      inset 0 1.5px 3px rgba(0, 0, 0, 0.45),
      inset 0 0 0 1px rgba(255, 255, 255, 0.07),
      0 1px 0 rgba(255, 255, 255, 0.04);
  }

  .field-pill:focus-within,
  .slider-well:has(.avatar-range:focus-visible) {
    background: linear-gradient(180deg, #181c25 0%, #1e232e 100%);
    box-shadow:
      inset 0 1px 2px rgba(0, 0, 0, 0.3),
      0 0 0 2px rgba(96, 165, 250, 0.38);
  }

  .field-pill:has(.inspector-input[aria-invalid="true"]) {
    box-shadow:
      inset 0 1.5px 3px rgba(0, 0, 0, 0.4),
      inset 0 0 0 1.5px rgba(248, 113, 113, 0.72);
  }

  .section-hint {
    color: #7d8594;
  }

  .field-error {
    color: #f87171;
  }

  .slider-well-fill {
    background: linear-gradient(
      180deg,
      rgba(255, 255, 255, 0.11) 0%,
      rgba(255, 255, 255, 0.05) 100%
    );
  }

  .slider-well-thumb {
    background: #a3acb9;
  }

  .slider-well-mid {
    background: rgba(255, 255, 255, 0.16);
  }
}
</style>
