<script setup lang="ts">
import { computed, ref, watch } from "vue";
import {
  DialogClose,
  DialogContent,
  DialogOverlay,
  DialogPortal,
  DialogRoot,
  DialogTitle,
} from "reka-ui";
import { moveDialogTabFocus, useDialogOpener } from "./dialogFocus";

interface EditorDialogProps {
  open: boolean;
  title: string;
  closeLabel?: string;
}

const props = withDefaults(defineProps<EditorDialogProps>(), {
  closeLabel: "关闭",
});

const emit = defineEmits<{
  close: [];
}>();

const closeRequested = ref(false);
const open = computed(() => props.open && !closeRequested.value);
const portalHost = ref<HTMLElement | null>(null);
useDialogOpener(() => open.value);
watch(
  () => props.open,
  (hostOpen) => {
    if (!hostOpen) closeRequested.value = false;
  },
);

function updateOpen(nextOpen: boolean) {
  if (nextOpen || !open.value) return;
  closeRequested.value = true;
  emit("close");
}
</script>

<template>
  <div ref="portalHost">
    <DialogRoot :open="open" @update:open="updateOpen">
      <DialogPortal
        v-if="open"
        force-mount
        :to="portalHost ?? undefined"
        :disabled="portalHost === null"
      >
        <DialogOverlay
          class="editor-dialog-backdrop fixed inset-0 grid place-items-center bg-slate-950/60"
          @click.self="updateOpen(false)"
          @pointerdown.left.self="updateOpen(false)"
        />
        <DialogContent
          as="section"
          class="editor-dialog-panel fixed left-1/2 top-1/2 z-[1001] -translate-x-1/2 -translate-y-1/2 rounded-2xl bg-surface text-ink shadow-xl"
          aria-modal="true"
          :aria-describedby="undefined"
          @keydown.capture="moveDialogTabFocus"
          @escape-key-down.prevent="updateOpen(false)"
          @close-auto-focus.prevent
        >
          <header class="editor-dialog-header">
            <DialogTitle class="editor-dialog-title font-semibold">{{
              props.title
            }}</DialogTitle>
            <DialogClose
              class="ui-button ui-button-quiet editor-dialog-close"
              type="button"
              :aria-label="props.closeLabel"
            >
              {{ props.closeLabel }}
            </DialogClose>
          </header>
          <div class="editor-dialog-body">
            <slot />
          </div>
          <div v-if="$slots.actions" class="editor-dialog-actions">
            <slot name="actions" />
          </div>
        </DialogContent>
      </DialogPortal>
    </DialogRoot>
  </div>
</template>

<style scoped>
.editor-dialog-backdrop {
  box-sizing: border-box;
  z-index: 1000;
  padding: max(1rem, env(safe-area-inset-top))
    max(1rem, env(safe-area-inset-right)) max(1rem, env(safe-area-inset-bottom))
    max(1rem, env(safe-area-inset-left));
  overflow: auto;
}

.editor-dialog-panel {
  box-sizing: border-box;
  width: min(calc(100% - 2rem), 40rem);
  max-height: min(
    100%,
    calc(100dvh - 2rem - env(safe-area-inset-top) - env(safe-area-inset-bottom))
  );
  overflow: auto;
  padding: max(1rem, env(safe-area-inset-top))
    max(1rem, env(safe-area-inset-right)) max(1rem, env(safe-area-inset-bottom))
    max(1rem, env(safe-area-inset-left));
  background-color: rgb(var(--color-surface));
  color: rgb(var(--color-ink));
}

.editor-dialog-header {
  display: flex;
  align-items: flex-start;
  justify-content: space-between;
  gap: 1rem;
}

.editor-dialog-title {
  margin: 0;
  font-size: 1.25rem;
  line-height: 1.35;
}

.editor-dialog-close {
  min-width: 44px;
  min-height: 44px;
  flex: 0 0 auto;
}

.editor-dialog-body {
  margin-top: 1rem;
}

.editor-dialog-actions {
  display: flex;
  flex-wrap: wrap;
  justify-content: flex-end;
  gap: 0.5rem;
  margin-top: 1.25rem;
}

.editor-dialog-actions :deep(button),
.editor-dialog-actions :deep(a) {
  min-width: 44px;
  min-height: 44px;
}

.editor-dialog-close:focus-visible,
.editor-dialog-panel :deep(:focus-visible) {
  outline: 3px solid rgb(var(--color-accent));
  outline-offset: 3px;
}

@media (prefers-color-scheme: dark) {
  .editor-dialog-backdrop {
    background-color: rgba(2, 6, 23, 0.75);
  }

  .editor-dialog-panel {
    border: 1px solid var(--color-line);
    box-shadow: 0 24px 48px rgba(0, 0, 0, 0.55);
  }
}
</style>
