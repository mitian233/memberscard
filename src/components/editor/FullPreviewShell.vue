<script setup lang="ts">
import { ref, useId, watch } from "vue";
import {
  DialogClose,
  DialogContent,
  DialogOverlay,
  DialogRoot,
  DialogTitle,
} from "reka-ui";
import { moveDialogTabFocus, useDialogOpener } from "./dialogFocus";

const emit = defineEmits<{
  open: [];
  close: [];
}>();

const expanded = ref(false);
const titleId = useId();
const trigger = ref<HTMLButtonElement | null>(null);
const closeButton = ref<HTMLButtonElement | null>(null);
useDialogOpener(
  () => expanded.value,
  () => trigger.value,
);

function updateOpen(open: boolean) {
  if (open === expanded.value) return;
  expanded.value = open;
  if (open) emit("open");
  else emit("close");
}

watch(
  expanded,
  (open) => {
    if (open) closeButton.value?.focus({ preventScroll: true });
  },
  { flush: "post" },
);

function handleTab(event: KeyboardEvent) {
  if (expanded.value) moveDialogTabFocus(event);
}
</script>

<template>
  <div class="full-preview-shell" :class="{ 'is-expanded': expanded }">
    <DialogRoot :open="expanded" @update:open="updateOpen">
      <div v-show="!expanded" class="island-dock">
        <span class="dock-mode">编辑模式</span>
        <button
          ref="trigger"
          class="full-preview-trigger"
          type="button"
          aria-haspopup="dialog"
          :aria-expanded="expanded"
          @click="updateOpen(true)"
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
            <path d="M14 4h6v6m0-6-6 6M10 20H4v-6m0 6 6-6" />
          </svg>
          完整预览
        </button>
        <span
          v-if="$slots['dock-actions']"
          class="dock-separator"
          aria-hidden="true"
        />
        <slot name="dock-actions" />
      </div>

      <DialogOverlay class="absolute inset-0" @click.self="updateOpen(false)" />
      <DialogContent
        force-mount
        class="full-preview-overlay relative"
        :role="expanded ? 'dialog' : undefined"
        :aria-modal="expanded ? 'true' : undefined"
        :aria-labelledby="expanded ? titleId : undefined"
        :aria-describedby="undefined"
        :tabindex="expanded ? -1 : undefined"
        @click.self="updateOpen(false)"
        @escape-key-down.prevent="updateOpen(false)"
        @close-auto-focus.prevent
        @keydown.capture="handleTab"
      >
        <section
          class="full-preview-panel"
          :class="{ 'bg-surface text-ink shadow-xl': expanded }"
          @keydown.tab="!expanded && $event.stopPropagation()"
        >
          <header v-show="expanded" class="full-preview-header">
            <DialogTitle :id="titleId" class="full-preview-title font-semibold"
              >完整会员证预览</DialogTitle
            >
            <DialogClose v-if="expanded" as-child>
              <button
                ref="closeButton"
                class="ui-button ui-button-quiet full-preview-close"
                type="button"
                aria-label="关闭完整预览"
              >
                关闭完整预览
              </button>
            </DialogClose>
          </header>
          <div class="full-preview-content">
            <slot />
          </div>
        </section>
      </DialogContent>
    </DialogRoot>
  </div>
</template>

<style scoped>
.full-preview-shell {
  box-sizing: border-box;
  display: grid;
  min-width: 0;
  width: min(100%, 720px, max(320px, calc((100svh - 175px) * 1.5)));
}

.island-dock {
  position: absolute;
  inset-inline: 0;
  bottom: 20px;
  z-index: 1;
  display: flex;
  width: max-content;
  max-width: calc(100% - 16px);
  margin-inline: auto;
  align-items: center;
  gap: 4px;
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

.dock-mode,
.full-preview-trigger {
  display: inline-flex;
  min-height: 30px;
  align-items: center;
  justify-content: center;
  gap: 5px;
  border-radius: 999px;
  padding: 0 12px;
}

.dock-mode {
  background: rgba(255, 255, 255, 0.86);
  color: theme("colors.ink");
  box-shadow: 0 1px 3px rgba(0, 0, 0, 0.15);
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

.full-preview-trigger:hover,
:slotted(.dock-reset:enabled:hover) {
  background: rgba(255, 255, 255, 0.15);
}
:slotted(.dock-reset:disabled) {
  opacity: 0.55;
  cursor: not-allowed;
}

.full-preview-trigger:focus-visible,
:slotted(.dock-reset:focus-visible) {
  outline: 2px solid white;
  outline-offset: 1px;
}

.full-preview-close:focus-visible {
  outline: 3px solid theme("colors.accent");
  outline-offset: 3px;
}

.full-preview-shell.is-expanded {
  position: fixed;
  inset: 0;
  z-index: 1000;
  box-sizing: border-box;
  width: 100%;
  overflow: auto;
  padding: max(1rem, env(safe-area-inset-top))
    max(1rem, env(safe-area-inset-right)) max(1rem, env(safe-area-inset-bottom))
    max(1rem, env(safe-area-inset-left));
  background: theme("colors.slate.900");
}

.full-preview-overlay {
  display: grid;
  min-width: 0;
  min-height: 100%;
  place-items: center;
}

.full-preview-panel {
  box-sizing: border-box;
  width: min(100%, 60rem);
  max-width: 100%;
  min-width: 0;
  overflow: auto;
  padding: 1rem;
  border-radius: 1rem;
}

.full-preview-header {
  display: flex;
  align-items: flex-start;
  justify-content: space-between;
  gap: 1rem;
}

.full-preview-title {
  margin: 0;
  font-size: 1.25rem;
  line-height: 1.35;
}

.full-preview-close {
  min-width: 44px;
  min-height: 44px;
  flex: 0 0 auto;
}

.full-preview-content {
  box-sizing: border-box;
  width: 100%;
  min-width: 0;
  max-width: 100%;
  margin-top: 1rem;
  overflow-x: auto;
}

.full-preview-shell:not(.is-expanded) .full-preview-panel {
  width: 100%;
  padding: 0;
  overflow: visible;
}

.full-preview-shell:not(.is-expanded) .full-preview-content {
  margin-top: 0;
  overflow: visible;
}

@media (max-width: 64rem), (pointer: coarse) {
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
    width: 100%;
  }
  .island-dock {
    bottom: 14px;
  }
}
</style>
