<script setup lang="ts">
import {
  nextTick,
  onBeforeUnmount,
  onMounted,
  ref,
  useTemplateRef,
  watch,
} from "vue";
import KubaiIcon from "@/components/icons/KubaiIcon.vue";

const emit = defineEmits<{
  open: [];
  close: [];
}>();

const expanded = ref(false);
const modeGroupRef = useTemplateRef<HTMLElement>("modeGroup");
const editRef = useTemplateRef<HTMLButtonElement>("editBtn");
const triggerRef = useTemplateRef<HTMLButtonElement>("trigger");

const thumbLeft = ref(0);
const thumbWidth = ref(0);
const hasThumb = ref(false);
const animateThumb = ref(false);
let observer: ResizeObserver | undefined;

function syncThumb(): void {
  const active = expanded.value ? triggerRef.value : editRef.value;
  if (!active || active.offsetWidth <= 0) return;
  thumbLeft.value = active.offsetLeft;
  thumbWidth.value = active.offsetWidth;
  hasThumb.value = true;
}

function setExpanded(next: boolean): void {
  if (next === expanded.value) return;
  expanded.value = next;
  if (next) emit("open");
  else emit("close");
}

function handleDocumentKeydown(event: KeyboardEvent): void {
  if (!expanded.value || event.key !== "Escape" || event.defaultPrevented) {
    return;
  }
  if (typeof globalThis.document !== "undefined") {
    const hasOpenDialog =
      globalThis.document.querySelector('[role="dialog"]') !== null;
    if (hasOpenDialog) return;
  }
  event.preventDefault();
  setExpanded(false);
  void nextTick(() => {
    triggerRef.value?.focus({ preventScroll: true });
  });
}

onMounted(() => {
  syncThumb();
  requestAnimationFrame(() => {
    animateThumb.value = true;
  });
  if (modeGroupRef.value && typeof ResizeObserver !== "undefined") {
    observer = new ResizeObserver(() => {
      syncThumb();
    });
    observer.observe(modeGroupRef.value);
  } else {
    window.addEventListener("resize", syncThumb);
  }
  if (typeof globalThis.document !== "undefined") {
    globalThis.document.addEventListener("keydown", handleDocumentKeydown);
  }
});

onBeforeUnmount(() => {
  window.removeEventListener("resize", syncThumb);
  observer?.disconnect();
  observer = undefined;
  if (typeof globalThis.document !== "undefined") {
    globalThis.document.removeEventListener("keydown", handleDocumentKeydown);
  }
});

watch(expanded, async () => {
  await nextTick();
  syncThumb();
});
</script>

<template>
  <div class="full-preview-shell" :class="{ 'is-expanded': expanded }">
    <div class="full-preview-content">
      <slot />
    </div>

    <div class="island-dock">
      <div
        ref="modeGroup"
        class="dock-mode-group"
        role="group"
        aria-label="预览模式"
        :data-has-thumb="hasThumb ? 'true' : 'false'"
        :data-animate-thumb="animateThumb ? 'true' : 'false'"
      >
        <span
          v-if="hasThumb"
          class="dock-thumb"
          aria-hidden="true"
          :style="{
            width: `${thumbWidth}px`,
            transform: `translateX(${thumbLeft}px)`,
          }"
        />
        <button
          ref="editBtn"
          class="dock-mode"
          type="button"
          data-preview-mode="edit"
          :aria-pressed="!expanded"
          @click="setExpanded(false)"
        >
          编辑模式
        </button>
        <button
          ref="trigger"
          class="full-preview-trigger"
          type="button"
          data-preview-mode="full"
          :aria-pressed="expanded"
          @click="setExpanded(true)"
        >
          <KubaiIcon name="maximize" :size="13" />
          完整预览
        </button>
      </div>
      <span
        v-if="$slots['dock-actions']"
        class="dock-separator"
        aria-hidden="true"
      />
      <slot name="dock-actions" />
    </div>
  </div>
</template>

<style scoped>
.full-preview-shell {
  box-sizing: border-box;
  display: grid;
  min-width: 0;
  width: 100%;
  max-width: 720px;
  width: min(100%, 720px, max(320px, calc((var(--app-height, 100svh) - 175px) * 1.5)));
  transition: width 320ms cubic-bezier(0.22, 1, 0.36, 1);
}

.full-preview-shell.is-expanded {
  width: 100%;
  max-width: none;
  width: min(100%, max(320px, calc((var(--app-height, 100svh) - 160px) * 1.5)));
}

.full-preview-content {
  box-sizing: border-box;
  width: 100%;
  min-width: 0;
  max-width: 100%;
}

.island-dock {
  position: absolute;
  left: 0;
  right: 0;
  bottom: 20px;
  z-index: 10;
  display: flex;
  width: -webkit-max-content;
  width: max-content;
  max-width: calc(100% - 16px);
  margin-left: auto;
  margin-right: auto;
  align-items: center;
  gap: 6px;
  padding: 5px 7px;
  border: 1px solid rgba(255, 255, 255, 0.24);
  border-radius: 999px;
  background: rgba(66, 71, 80, 0.78);
  color: #fff;
  backdrop-filter: blur(18px);
  box-shadow:
    0 14px 32px rgba(15, 23, 42, 0.25),
    inset 0 1px 0 rgba(255, 255, 255, 0.18);
  font-size: 12px;
  font-weight: 600;
  white-space: nowrap;
}

.dock-mode-group {
  position: relative;
  display: inline-flex;
  align-items: center;
  gap: 2px;
}

.dock-thumb {
  position: absolute;
  top: 0;
  bottom: 0;
  left: 0;
  z-index: 0;
  border-radius: 999px;
  background: rgba(255, 255, 255, 0.9);
  box-shadow: 0 1px 3px rgba(0, 0, 0, 0.16);
  pointer-events: none;
}

.dock-mode-group[data-animate-thumb="true"] .dock-thumb {
  transition:
    transform 260ms cubic-bezier(0.22, 1, 0.36, 1),
    width 260ms cubic-bezier(0.22, 1, 0.36, 1);
}

.dock-mode,
.full-preview-trigger {
  position: relative;
  z-index: 1;
  display: inline-flex;
  min-height: 30px;
  align-items: center;
  justify-content: center;
  gap: 5px;
  border: 0;
  border-radius: 999px;
  padding: 0 12px;
  background: transparent;
  color: rgba(255, 255, 255, 0.84);
  cursor: pointer;
  transition: color 180ms ease;
}

.dock-mode[aria-pressed="true"],
.full-preview-trigger[aria-pressed="true"] {
  background: rgba(255, 255, 255, 0.9);
  color: #18181b;
  box-shadow: 0 1px 3px rgba(0, 0, 0, 0.16);
}

.dock-mode-group[data-has-thumb="true"] .dock-mode[aria-pressed="true"],
.dock-mode-group[data-has-thumb="true"] .full-preview-trigger[aria-pressed="true"] {
  background: transparent;
  box-shadow: none;
}

.dock-mode[aria-pressed="false"]:hover,
.full-preview-trigger[aria-pressed="false"]:hover {
  color: #ffffff;
}

.dock-separator {
  width: 1px;
  height: 16px;
  background: rgba(255, 255, 255, 0.24);
}

:slotted(.dock-reset) {
  display: grid;
  width: 30px;
  min-height: 30px;
  place-items: center;
  border-radius: 999px;
}

:slotted(.dock-reset:enabled:hover) {
  background: rgba(255, 255, 255, 0.15);
}

:slotted(.dock-reset:disabled) {
  opacity: 0.55;
  cursor: not-allowed;
}

.dock-mode:focus-visible,
.full-preview-trigger:focus-visible,
:slotted(.dock-reset:focus-visible) {
  outline: 2px solid white;
  outline-offset: 1px;
}

@media (prefers-reduced-motion: reduce) {
  .full-preview-shell,
  .dock-mode-group[data-animate-thumb="true"] .dock-thumb,
  .dock-mode,
  .full-preview-trigger {
    transition: none;
  }
}

@media (max-width: 64rem), (pointer: coarse) {
  .dock-mode,
  .full-preview-trigger {
    min-width: 44px;
    min-height: 44px;
  }
  :slotted(.dock-reset) {
    width: 44px;
    min-height: 44px;
  }
}

@media (max-width: 64rem) {
  .full-preview-shell {
    width: min(100%, 720px);
  }
  .full-preview-shell.is-expanded {
    width: min(100%, max(280px, calc((var(--app-height, 100svh) - 190px) * 1.5)));
  }
  .island-dock {
    bottom: 14px;
  }
}

@media (prefers-color-scheme: dark) {
  .island-dock {
    border-color: rgba(255, 255, 255, 0.16);
    background: rgba(34, 38, 48, 0.84);
    box-shadow:
      0 14px 32px rgba(0, 0, 0, 0.48),
      inset 0 1px 0 rgba(255, 255, 255, 0.1);
  }

  .dock-thumb {
    background: rgba(244, 245, 247, 0.92);
  }
}
</style>
