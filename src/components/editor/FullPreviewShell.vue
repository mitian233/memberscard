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
      <button
        v-show="!expanded"
        ref="trigger"
        class="ui-button ui-button-quiet full-preview-trigger"
        type="button"
        aria-haspopup="dialog"
        :aria-expanded="expanded"
        @click="updateOpen(true)"
      >
        完整预览
      </button>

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
  width: 100%;
}

.full-preview-trigger {
  display: none;
  min-width: 44px;
  min-height: 44px;
  align-items: center;
  justify-content: center;
  justify-self: end;
  margin-bottom: 0.5rem;
}

.full-preview-trigger:focus-visible,
.full-preview-close:focus-visible {
  outline: 3px solid theme("colors.accent");
  outline-offset: 3px;
}

.full-preview-shell.is-expanded {
  position: fixed;
  inset: 0;
  z-index: 1000;
  box-sizing: border-box;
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
}

@media (max-width: 64rem) {
  .full-preview-trigger {
    display: inline-flex;
  }
}
</style>
