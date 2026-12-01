import { nextTick, onBeforeUnmount, watch } from "vue";

export function useDialogOpener(
  isOpen: () => boolean,
  fallback?: () => HTMLElement | null,
) {
  let opener: HTMLElement | null = null;

  function restoreFocus() {
    const element = opener;
    opener = null;
    if (
      element?.isConnected &&
      element.ownerDocument.activeElement !== element
    ) {
      element.focus({ preventScroll: true });
    }
  }

  watch(
    isOpen,
    (open) => {
      if (!open) {
        void nextTick(() => {
          if (!isOpen()) restoreFocus();
        });
        return;
      }
      const active = globalThis.document?.activeElement;
      if (
        active &&
        active instanceof HTMLElement &&
        active !== active.ownerDocument.body
      ) {
        opener = active;
      } else {
        opener = fallback?.() ?? null;
      }
    },
    { immediate: true },
  );

  onBeforeUnmount(() => {
    void nextTick(restoreFocus);
  });
}

function isTabStop(control: HTMLElement, panel: HTMLElement) {
  if (control.tabIndex < 0 || control.matches(":disabled, input[type=hidden]"))
    return false;
  const view = panel.ownerDocument.defaultView;
  for (
    let element: HTMLElement | null = control;
    element && element !== panel;
    element = element.parentElement
  ) {
    if (element.matches('[hidden], [aria-hidden="true"], [inert]'))
      return false;
    const style = view?.getComputedStyle(element);
    if (style?.display === "none" || style?.visibility === "hidden")
      return false;
  }
  return true;
}

// Preserve the editor's explicit Tab order, including slotted and canvas controls.
// Reka handles focus leaving the dialog and layer interaction.
export function moveDialogTabFocus(event: KeyboardEvent) {
  if (
    event.key !== "Tab" ||
    event.altKey ||
    event.ctrlKey ||
    event.metaKey ||
    event.defaultPrevented
  )
    return;

  const panel = event.currentTarget as HTMLElement;
  const controls = Array.from(
    panel.querySelectorAll<HTMLElement>(
      "button, a[href], input, select, textarea, [tabindex]",
    ),
  ).filter((control) => isTabStop(control, panel));
  const ordered = event.shiftKey ? [...controls].reverse() : controls;
  const current = ordered.findIndex(
    (control) => control === panel.ownerDocument.activeElement,
  );
  event.preventDefault();
  event.stopImmediatePropagation();
  (ordered[current + 1] ?? ordered[0] ?? panel).focus();
}
