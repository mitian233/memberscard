<script setup lang="ts">
import { nextTick, onBeforeUnmount, onMounted, ref, useTemplateRef, watch } from "vue";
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

const controlsRef = useTemplateRef<HTMLElement>("controls");
const buttonRefs = useTemplateRef<HTMLButtonElement[]>("templateButtons");
const thumbLeft = ref(0);
const thumbWidth = ref(0);
const hasThumb = ref(false);
const animateThumb = ref(false);
let observer: ResizeObserver | undefined;

function syncThumb(): void {
  const buttons = buttonRefs.value;
  if (!buttons) return;
  const activeIndex = templates.findIndex((t) => t.id === props.templateId);
  const active = buttons[activeIndex];
  if (!active || active.offsetWidth <= 0) return;

  thumbLeft.value = active.offsetLeft;
  thumbWidth.value = active.offsetWidth;
  hasThumb.value = true;
}

onMounted(() => {
  syncThumb();
  requestAnimationFrame(() => {
    animateThumb.value = true;
  });
  if (controlsRef.value && typeof ResizeObserver !== "undefined") {
    observer = new ResizeObserver(() => {
      syncThumb();
    });
    observer.observe(controlsRef.value);
  } else if (import.meta.env.XHS) {
    window.addEventListener("resize", syncThumb);
  }
});

onBeforeUnmount(() => {
  if (import.meta.env.XHS) window.removeEventListener("resize", syncThumb);
  observer?.disconnect();
  observer = undefined;
});

watch(
  () => props.templateId,
  async () => {
    await nextTick();
    syncThumb();
  },
);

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
    <div
      ref="controls"
      class="toolbar-controls"
      :data-has-thumb="hasThumb ? 'true' : 'false'"
      :data-animate-thumb="animateThumb ? 'true' : 'false'"
      role="toolbar"
      aria-label="模板切换"
    >
      <span
        v-if="hasThumb"
        class="toolbar-thumb"
        aria-hidden="true"
        :style="{
          width: `${thumbWidth}px`,
          transform: `translateX(${thumbLeft}px)`,
        }"
      />
      <button
        v-for="template in templates"
        ref="templateButtons"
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
  position: relative;
  display: flex;
  flex-wrap: wrap;
  gap: 2px;
  padding: 3px;
  border: 0;
  border-radius: 999px;
  background: linear-gradient(180deg, #e2e5ea 0%, #eceef2 100%);
  box-shadow:
    inset 0 1.5px 3px rgba(15, 23, 42, 0.09),
    inset 0 0 0 1px rgba(15, 23, 42, 0.05),
    0 1px 0 rgba(255, 255, 255, 0.85);
}

.toolbar-thumb {
  position: absolute;
  top: 3px;
  bottom: 3px;
  left: 0;
  z-index: 0;
  border-radius: 999px;
  background: #ffffff;
  box-shadow: 0 1px 3px rgba(15, 23, 42, 0.1);
  pointer-events: none;
}

.toolbar-controls[data-animate-thumb="true"] .toolbar-thumb {
  transition:
    transform 260ms cubic-bezier(0.22, 1, 0.36, 1),
    width 260ms cubic-bezier(0.22, 1, 0.36, 1);
}

.toolbar-control {
  position: relative;
  z-index: 1;
  min-height: 30px;
  padding: 0 15px;
  border-radius: 999px;
  color: #64748b;
  font-size: 13px;
  white-space: nowrap;
  transition: color 180ms ease;
}

.toolbar-control[aria-pressed="true"] {
  background: #ffffff;
  color: rgb(var(--color-ink));
  box-shadow: 0 1px 3px rgba(15, 23, 42, 0.1);
}

.toolbar-controls[data-has-thumb="true"] .toolbar-control[aria-pressed="true"] {
  background: transparent;
  box-shadow: none;
}

.toolbar-control:focus-visible {
  outline: 2px solid rgb(var(--color-accent));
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

@media (prefers-reduced-motion: reduce) {
  .toolbar-controls[data-animate-thumb="true"] .toolbar-thumb,
  .toolbar-control {
    transition: none;
  }
}

@media (max-width: 64rem), (pointer: coarse) {
  .toolbar-control {
    min-width: 44px;
    min-height: 44px;
    padding-inline: 8px;
  }
}

@media (prefers-color-scheme: dark) {
  .toolbar-controls {
    background: linear-gradient(180deg, #161920 0%, #1d212a 100%);
    box-shadow:
      inset 0 1.5px 3px rgba(0, 0, 0, 0.48),
      inset 0 0 0 1px rgba(255, 255, 255, 0.07),
      0 1px 0 rgba(255, 255, 255, 0.04);
  }

  .toolbar-thumb {
    background: #2c313d;
    box-shadow:
      0 1px 3px rgba(0, 0, 0, 0.35),
      inset 0 1px 0 rgba(255, 255, 255, 0.08);
  }

  .toolbar-control {
    color: rgb(var(--color-muted));
  }

  .toolbar-control[aria-pressed="true"] {
    background: #2c313d;
    box-shadow: 0 1px 3px rgba(0, 0, 0, 0.35);
  }

  .toolbar-controls[data-has-thumb="true"] .toolbar-control[aria-pressed="true"] {
    background: transparent;
    box-shadow: none;
  }

  .toolbar-footer {
    color: rgb(var(--color-muted));
  }
}
</style>
