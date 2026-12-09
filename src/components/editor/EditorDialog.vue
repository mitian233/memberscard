<script setup lang="ts">
import { computed, ref, watch } from "vue";
import {
  DialogClose,
  DialogContent,
  DialogDescription,
  DialogOverlay,
  DialogPortal,
  DialogRoot,
  DialogTitle,
} from "reka-ui";
import KubaiIcon from "@/components/icons/KubaiIcon.vue";
import { moveDialogTabFocus, useDialogOpener } from "./dialogFocus";

interface EditorDialogProps {
  open: boolean;
  title: string;
  description?: string;
  closeLabel?: string;
}

const props = withDefaults(defineProps<EditorDialogProps>(), {
  closeLabel: "关闭",
  description: "",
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
          class="editor-dialog-backdrop fixed inset-0 grid place-items-center"
          @click.self="updateOpen(false)"
          @pointerdown.left.self="updateOpen(false)"
        />
        <DialogContent
          as="section"
          class="editor-dialog-panel fixed left-1/2 top-1/2 z-[1001] -translate-x-1/2 -translate-y-1/2"
          aria-modal="true"
          v-bind="props.description ? {} : { 'aria-describedby': undefined }"
          @keydown.capture="moveDialogTabFocus"
          @escape-key-down.prevent="updateOpen(false)"
          @close-auto-focus.prevent
        >
          <header class="editor-dialog-header">
            <div class="editor-dialog-heading">
              <slot name="icon" />
              <DialogTitle class="editor-dialog-title font-semibold">{{
                props.title
              }}</DialogTitle>
            </div>
            <DialogClose
              class="editor-dialog-close"
              type="button"
              :aria-label="props.closeLabel"
            >
              <span class="editor-dialog-close-pill" aria-hidden="true">
                <KubaiIcon name="x" :size="15" />
              </span>
              <span class="sr-only">{{ props.closeLabel }}</span>
            </DialogClose>
          </header>
          <div class="editor-dialog-body">
            <DialogDescription
              v-if="props.description"
              class="editor-dialog-description"
            >
              {{ props.description }}
            </DialogDescription>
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
  padding: 1rem;
  padding: max(1rem, var(--safe-area-inset-top, env(safe-area-inset-top, 0px)))
    max(1rem, var(--safe-area-inset-right, env(safe-area-inset-right, 0px))) max(1rem, var(--safe-area-inset-bottom, env(safe-area-inset-bottom, 0px)))
    max(1rem, var(--safe-area-inset-left, env(safe-area-inset-left, 0px)));
  overflow: auto;
  background-color: rgba(15, 23, 42, 0.3);
  backdrop-filter: blur(8px);
}

.editor-dialog-panel {
  box-sizing: border-box;
  width: calc(100% - 2rem);
  max-width: 23.5rem;
  max-height: calc(var(--app-height, 100vh) - 2rem);
  max-height: min(
    100%,
    calc(var(--app-height, 100dvh) - 2rem - var(--safe-area-inset-top, env(safe-area-inset-top, 0px)) - var(--safe-area-inset-bottom, env(safe-area-inset-bottom, 0px)))
  );
  overflow: auto;
  padding: 1.25rem;
  padding: max(1.25rem, var(--safe-area-inset-top, env(safe-area-inset-top, 0px)))
    max(1.25rem, var(--safe-area-inset-right, env(safe-area-inset-right, 0px)))
    max(1.25rem, var(--safe-area-inset-bottom, env(safe-area-inset-bottom, 0px)))
    max(1.25rem, var(--safe-area-inset-left, env(safe-area-inset-left, 0px)));
  border: 1px solid rgba(15, 23, 42, 0.08);
  border-radius: 20px;
  background-color: rgb(var(--color-surface));
  color: rgb(var(--color-ink));
  box-shadow:
    0 24px 48px rgba(15, 23, 42, 0.18),
    0 4px 12px rgba(15, 23, 42, 0.06),
    inset 0 1px 0 rgba(255, 255, 255, 0.9);
}

.editor-dialog-header {
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 0.5rem;
}

.editor-dialog-heading {
  display: flex;
  align-items: center;
  gap: 0.625rem;
  min-width: 0;
}

.editor-dialog-title {
  margin: 0;
  font-size: 1rem;
  line-height: 1.35;
  letter-spacing: -0.01em;
}

.editor-dialog-close {
  display: grid;
  min-width: 44px;
  min-height: 44px;
  flex: 0 0 auto;
  place-items: center;
  margin: -0.5rem -0.5rem -0.5rem 0;
  padding: 0;
  border: 0;
  border-radius: 999px;
  background: transparent;
  color: rgb(var(--color-muted));
  cursor: pointer;
}

.editor-dialog-close-pill {
  display: grid;
  width: 30px;
  height: 30px;
  place-items: center;
  border-radius: 999px;
  transition:
    background-color 140ms ease,
    color 140ms ease;
}

.editor-dialog-close:hover .editor-dialog-close-pill {
  background-color: rgb(var(--color-surface-subtle));
  color: rgb(var(--color-ink));
}

.editor-dialog-body {
  margin-top: 0.625rem;
  color: rgb(var(--color-muted));
  font-size: 0.875rem;
  line-height: 1.55;
}

.editor-dialog-description {
  margin: 0;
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
  outline: 2px solid rgb(var(--color-accent));
  outline-offset: 2px;
}

@media (prefers-color-scheme: dark) {
  .editor-dialog-backdrop {
    background-color: rgba(2, 6, 23, 0.6);
  }

  .editor-dialog-panel {
    border-color: var(--color-line);
    box-shadow:
      0 24px 56px rgba(0, 0, 0, 0.56),
      inset 0 1px 0 rgba(255, 255, 255, 0.07);
  }
}

@media (prefers-reduced-motion: no-preference) {
  .editor-dialog-backdrop {
    animation: editor-dialog-fade-in 160ms ease-out both;
  }

  .editor-dialog-panel {
    animation: editor-dialog-enter 220ms cubic-bezier(0.22, 1, 0.36, 1) both;
  }
}

@keyframes editor-dialog-fade-in {
  from {
    opacity: 0;
  }
}

@keyframes editor-dialog-enter {
  from {
    opacity: 0;
    transform: translateY(8px) scale(0.97);
  }

  to {
    opacity: 1;
    transform: translateY(0) scale(1);
  }
}
</style>
