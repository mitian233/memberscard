<script setup lang="ts">
import {
  computed,
  onBeforeUnmount,
  onMounted,
  ref,
  toRaw,
  useId,
  watch,
} from "vue";
import type {
  CanvasSettledPayload,
  CanvasSyncRequest,
} from "@/composables/useCardEditor";
import {
  createCardCanvasController,
  type CardCanvasController,
} from "@/fabric/cardCanvasController";
import {
  createCardCanvasSession,
  type CardCanvasSession,
  type CreateCardCanvasSessionOptions,
} from "@/fabric/cardCanvasSession";
import type {
  CardDocument,
  CardField,
  CardPatch,
  CardTemplateDefinition,
  EditorSelection,
  FieldValidationError,
  ResourceStatus,
} from "@/types/card";

interface Props {
  document: CardDocument;
  template: CardTemplateDefinition;
  syncRequest: CanvasSyncRequest;
  controller?: CardCanvasController;
  disabled?: boolean;
  loading?: boolean;
}

const props = defineProps<Props>();

const emit = defineEmits<{
  ready: [payload: CanvasSettledPayload];
  "resource-error": [
    payload: {
      revision: number;
      status: Extract<ResourceStatus, { state: "error" }>;
    },
  ];
  change: [patch: CardPatch, source: "canvas"];
  "selection-change": [selection: EditorSelection];
  "edit-cancel": [field: CardField, restoredValue: string];
  "validation-error": [field: CardField, error: FieldValidationError | null];
}>();

const controller =
  props.controller === undefined
    ? createCardCanvasController()
    : toRaw(props.controller);
const idPrefix = `fabric-card-canvas-${useId()}`;
const headingId = `${idPrefix}-heading`;
const summaryId = `${idPrefix}-summary`;

const SWITCH_OUT_MS = 160;
const hostRef = ref<HTMLElement | null>(null);
const lowerCanvasRef = ref<HTMLCanvasElement | null>(null);
const pendingSubmits = ref(0);
const isMounted = ref(false);
const switchPhase = ref<"idle" | "out">("idle");
const switchSnapshotUrl = ref<string | null>(null);
const busy = computed(() => props.loading === true || pendingSubmits.value > 0);
const previewHostStyle = computed(() => {
  const { width, height, radius } = props.template.canvas;
  const rx = `${((radius / width) * 100).toFixed(4)}%`;
  const ry = `${((radius / height) * 100).toFixed(4)}%`;
  return {
    aspectRatio: `${width} / ${height}`,
    borderRadius: `${rx} / ${ry}`,
  };
});

let canvas: ReturnType<CardCanvasController["createCanvas"]> | undefined;
let session: CardCanvasSession | undefined;
let observer: ResizeObserver | undefined;
let frameId: number | undefined;
let stopRevisionWatch: (() => void) | undefined;
let disposeStarted = false;
let lastSubmittedTemplateId: CardTemplateDefinition["id"] | undefined;
let switchTimerId: ReturnType<typeof setTimeout> | undefined;
let switchRevealFrameId: number | undefined;
let switchRunId = 0;
let activeSwitchOutDone = false;
let activeSwitchSettled = false;
const handledResourceRevisions = new Set<number>();

const summaryLines = computed(() => {
  const lines = [
    ...(props.template.fields.name !== undefined
      ? [`姓名：${props.document.name}`]
      : []),
    ...(props.template.fields.nameEn !== undefined
      ? [`英文名：${props.document.nameEn}`]
      : []),
    ...(props.template.fields.bandName !== undefined
      ? [`乐队名：${props.document.bandName}`]
      : []),
  ];
  if (
    props.template.fields.birthday !== undefined &&
    props.document.birthday !== undefined
  ) {
    lines.push(`出生日期：${props.document.birthday}`);
  }
  lines.push(props.document.avatar.src ? "头像已加载" : "头像未加载");
  lines.push("也可在检查器中使用键盘编辑");
  return lines;
});

function setUpperCanvasAttributes(): void {
  const upper = canvas?.raw.upperCanvasEl;
  if (upper === undefined) return;

  upper.classList.add("preview-canvas-upper");
  upper.classList.toggle("is-disabled", props.disabled === true);
  upper.setAttribute("tabindex", props.disabled === true ? "-1" : "0");
  upper.setAttribute("aria-label", "可编辑会员证预览");
  upper.setAttribute("aria-describedby", summaryId);
  upper.setAttribute(
    "aria-disabled",
    props.disabled === true ? "true" : "false",
  );
  upper.setAttribute("aria-busy", busy.value ? "true" : "false");

  const host = hostRef.value;
  if (host !== null && upper.parentElement === null) {
    host.appendChild(upper);
  }
}

function notifyResourceError(
  payload: Parameters<
    NonNullable<CreateCardCanvasSessionOptions["callbacks"]>["onResourceError"]
  >[0],
): void {
  if (!isMounted.value) return;
  handledResourceRevisions.add(payload.revision);
  emit("resource-error", payload);
}

function notifySubmitFailure(request: CanvasSyncRequest, error: unknown): void {
  if (
    !isMounted.value ||
    request.revision !== props.syncRequest.revision ||
    handledResourceRevisions.has(request.revision)
  ) {
    return;
  }

  let status: Extract<ResourceStatus, { state: "error" }>;
  try {
    status = controller.classifyResourceError(
      error,
      request.document,
      request.template,
    );
  } catch {
    return;
  }
  notifyResourceError({ revision: request.revision, status });
}

function prefersReducedMotion(): boolean {
  return (
    typeof globalThis.window?.matchMedia === "function" &&
    globalThis.window.matchMedia("(prefers-reduced-motion: reduce)").matches
  );
}

function clearSwitchTimers(): void {
  if (switchTimerId !== undefined) {
    clearTimeout(switchTimerId);
    switchTimerId = undefined;
  }
  if (switchRevealFrameId !== undefined) {
    cancelAnimationFrame(switchRevealFrameId);
    switchRevealFrameId = undefined;
  }
}

function captureCanvasSnapshot(): string | null {
  if (switchSnapshotUrl.value !== null) {
    return switchSnapshotUrl.value;
  }
  const el = lowerCanvasRef.value;
  if (el === null || el.width <= 0 || el.height <= 0) return null;
  try {
    const url = el.toDataURL("image/png");
    return url && url !== "data:," ? url : null;
  } catch {
    return null;
  }
}

function maybeCompleteTemplateSwitch(runId: number): void {
  if (
    !isMounted.value ||
    runId !== switchRunId ||
    !activeSwitchOutDone ||
    !activeSwitchSettled
  ) {
    return;
  }
  switchSnapshotUrl.value = null;
  switchRevealFrameId = requestAnimationFrame(() => {
    switchRevealFrameId = undefined;
    if (!isMounted.value || runId !== switchRunId) return;
    switchPhase.value = "idle";
  });
}

function startTemplateSwitchTransition(): number {
  clearSwitchTimers();
  const runId = ++switchRunId;
  activeSwitchOutDone = false;
  activeSwitchSettled = false;

  if (prefersReducedMotion()) {
    switchSnapshotUrl.value = null;
    switchPhase.value = "idle";
    activeSwitchOutDone = true;
    return runId;
  }

  switchSnapshotUrl.value = captureCanvasSnapshot();
  switchPhase.value = "out";
  switchTimerId = setTimeout(() => {
    switchTimerId = undefined;
    if (!isMounted.value || runId !== switchRunId) return;
    activeSwitchOutDone = true;
    maybeCompleteTemplateSwitch(runId);
  }, SWITCH_OUT_MS);
  return runId;
}

function resetTemplateSwitch(): void {
  clearSwitchTimers();
  switchRunId += 1;
  switchSnapshotUrl.value = null;
  switchPhase.value = "idle";
  activeSwitchOutDone = false;
  activeSwitchSettled = false;
}

function submitCurrentRequest(): void {
  const request = toRaw(props.syncRequest);
  const templateChanged =
    lastSubmittedTemplateId !== undefined &&
    lastSubmittedTemplateId !== request.template.id;
  lastSubmittedTemplateId = request.template.id;
  const runId = templateChanged ? startTemplateSwitchTransition() : switchRunId;

  pendingSubmits.value += 1;
  let failed = false;
  let submission: Promise<void>;
  try {
    submission = session?.submit(request) ?? Promise.resolve();
  } catch (error) {
    notifySubmitFailure(request, error);
    pendingSubmits.value -= 1;
    setUpperCanvasAttributes();
    if (templateChanged) resetTemplateSwitch();
    return;
  }

  void Promise.resolve(submission)
    .catch((error: unknown) => {
      failed = true;
      notifySubmitFailure(request, error);
    })
    .finally(() => {
      pendingSubmits.value = Math.max(0, pendingSubmits.value - 1);
      setUpperCanvasAttributes();
      if (!isMounted.value || runId !== switchRunId) return;
      if (failed) {
        resetTemplateSwitch();
        return;
      }
      if (pendingSubmits.value === 0) {
        activeSwitchSettled = true;
        maybeCompleteTemplateSwitch(runId);
      }
    });
}

function scheduleMeasurement(): void {
  if (!isMounted.value) return;
  if (frameId !== undefined) {
    cancelAnimationFrame(frameId);
  }
  frameId = requestAnimationFrame(() => {
    frameId = undefined;
    if (!isMounted.value) return;
    const host = hostRef.value;
    const adapter = canvas;
    if (host === null || adapter === undefined) return;

    const rect = host.getBoundingClientRect();
    const availableWidth = rect.width;
    const availableHeight = rect.height;
    if (
      !Number.isFinite(availableWidth) ||
      !Number.isFinite(availableHeight) ||
      availableWidth <= 0 ||
      availableHeight <= 0
    ) {
      return;
    }

    const scale = Math.min(
      availableWidth / adapter.width,
      availableHeight / adapter.height,
    );
    if (!Number.isFinite(scale) || scale <= 0) return;

    const cssWidth = Math.round(adapter.width * scale);
    const cssHeight = Math.round(adapter.height * scale);
    if (cssWidth <= 0 || cssHeight <= 0) return;
    adapter.raw.setDimensions(
      { width: cssWidth, height: cssHeight },
      { cssOnly: true },
    );
  });
}

function createSession(): void {
  const adapter = canvas;
  if (adapter === undefined) return;

  const keyTarget =
    typeof globalThis.document === "undefined"
      ? undefined
      : globalThis.document;
  session = createCardCanvasSession({
    canvas: adapter,
    controller,
    pointerTarget: adapter.raw.upperCanvasEl,
    keyTarget,
    callbacks: {
      interactionEnabled: () => props.disabled !== true,
      onSettled: (payload) => {
        if (isMounted.value) emit("ready", payload);
      },
      onResourceError: notifyResourceError,
      onDocumentPatch: (patch, source) => {
        if (isMounted.value) emit("change", patch, source);
      },
      onSelectionChange: (selection) => {
        if (isMounted.value) emit("selection-change", selection);
      },
      onFieldValidation: (field, error) => {
        if (isMounted.value) emit("validation-error", field, error);
      },
      onEditCancel: (field, restoredValue) => {
        if (isMounted.value) emit("edit-cancel", field, restoredValue);
      },
    },
  });
}

function setupResizeObserver(): void {
  const host = hostRef.value;
  if (host === null) return;
  if (typeof ResizeObserver === "undefined") {
    window.addEventListener("resize", scheduleMeasurement);
    scheduleMeasurement();
    return;
  }

  observer = new ResizeObserver(() => {
    scheduleMeasurement();
  });
  observer.observe(host);
  scheduleMeasurement();
}

onMounted(() => {
  isMounted.value = true;
  const lowerCanvas = lowerCanvasRef.value;
  if (lowerCanvas === null) return;

  canvas = controller.createCanvas(lowerCanvas);
  setUpperCanvasAttributes();
  createSession();
  setupResizeObserver();
  stopRevisionWatch = watch(
    () => props.syncRequest.revision,
    () => {
      submitCurrentRequest();
    },
    { immediate: true, flush: "post" },
  );
  setUpperCanvasAttributes();
});

onBeforeUnmount(() => {
  isMounted.value = false;
  stopRevisionWatch?.();
  stopRevisionWatch = undefined;
  window.removeEventListener("resize", scheduleMeasurement);
  observer?.disconnect();
  observer = undefined;
  clearSwitchTimers();
  if (frameId !== undefined) {
    cancelAnimationFrame(frameId);
    frameId = undefined;
  }

  if (!disposeStarted) {
    disposeStarted = true;
    try {
      void Promise.resolve(session?.dispose()).catch(() => undefined);
    } catch {
      // A cleanup error must not escape Vue's unmount lifecycle.
    }
  }
});

watch(busy, () => {
  setUpperCanvasAttributes();
});

watch(
  () => props.disabled,
  () => {
    setUpperCanvasAttributes();
  },
);
</script>

<template>
  <section
    class="fabric-card-canvas text-ink"
    :aria-labelledby="headingId"
    :aria-busy="busy ? 'true' : undefined"
    :aria-disabled="props.disabled ? 'true' : 'false'"
  >
    <h2 :id="headingId" class="sr-only">会员证预览</h2>
    <div class="preview-stage" :data-switch-phase="switchPhase">
      <div ref="hostRef" class="preview-host" :style="previewHostStyle">
        <canvas ref="lowerCanvasRef" class="preview-canvas" aria-hidden="true" />
        <img
          v-if="switchSnapshotUrl !== null"
          :src="switchSnapshotUrl"
          class="switch-snapshot"
          alt=""
          aria-hidden="true"
        />
        <div
          v-if="busy && switchSnapshotUrl === null"
          class="loading-overlay bg-surface/85 text-ink"
          aria-live="polite"
        >
          <span class="ui-spinner size-8 text-accent" aria-hidden="true" />
          <span>正在加载预览…</span>
        </div>
      </div>
    </div>
    <p :id="summaryId" class="visually-hidden" data-card-summary>
      <span v-for="line in summaryLines" :key="line">{{ line }}</span>
    </p>
  </section>
</template>

<style scoped>
.fabric-card-canvas {
  box-sizing: border-box;
  width: 100%;
  min-width: 0;
  color: rgb(var(--color-ink));
}

.preview-stage {
  width: 100%;
  min-width: 0;
  transform: scale(1);
  filter: blur(0px);
  opacity: 1;
  transform-origin: center center;
  transition:
    transform 240ms cubic-bezier(0.22, 1, 0.36, 1),
    filter 240ms cubic-bezier(0.22, 1, 0.36, 1),
    opacity 220ms ease;
}

.preview-stage[data-switch-phase="out"] {
  transform: scale(0.9);
  filter: blur(10px);
  opacity: 0.5;
  transition:
    transform 160ms cubic-bezier(0.4, 0, 1, 1),
    filter 160ms cubic-bezier(0.4, 0, 1, 1),
    opacity 160ms ease;
}

.switch-snapshot {
  position: absolute;
  top: 0; right: 0; bottom: 0; left: 0;
  z-index: 2;
  display: block;
  width: 100%;
  height: 100%;
  object-fit: fill;
  pointer-events: none;
}

@media (prefers-reduced-motion: reduce) {
  .preview-stage,
  .preview-stage[data-switch-phase="out"] {
    transition: none;
  }
}

.preview-host {
  position: relative;
  display: flex;
  width: 100%;
  min-width: 0;
  aspect-ratio: 3 / 2;
  align-items: center;
  justify-content: center;
  overflow: hidden;
  border-radius: 4.1667% / 6.25%;
  background: transparent;
  box-shadow: 0 28px 64px rgba(15, 23, 42, 0.24), 0 6px 18px rgba(15, 23, 42, 0.1);
}

@supports not (aspect-ratio: 3 / 2) {
  .preview-host::before {
    content: "";
    display: block;
    padding-top: 66.6667%;
  }
  .preview-host :deep(.canvas-container) {
    position: absolute !important;
    top: 0;
    left: 0;
  }
}

.preview-canvas {
  display: block;
  max-width: 100%;
  height: auto;
}

:deep(.preview-canvas-upper) {
  touch-action: none;
}

:deep(.preview-canvas-upper.is-disabled) {
  pointer-events: none;
}

.loading-overlay {
  position: absolute;
  top: 0; right: 0; bottom: 0; left: 0;
  display: grid;
  place-content: center;
  justify-items: center;
  gap: 0.75rem;
  background-color: rgb(var(--color-surface) / 0.85);
  color: rgb(var(--color-ink));
  pointer-events: none;
  font-weight: 600;
}

.loading-overlay .ui-spinner {
  color: rgb(var(--color-accent));
}

.visually-hidden {
  position: absolute;
  width: 1px;
  height: 1px;
  padding: 0;
  margin: -1px;
  overflow: hidden;
  clip: rect(0, 0, 0, 0);
  white-space: nowrap;
  border: 0;
}

.visually-hidden span {
  display: block;
}

@media (prefers-color-scheme: dark) {
  .preview-host {
    box-shadow: 0 28px 64px rgba(0, 0, 0, 0.55), 0 6px 18px rgba(0, 0, 0, 0.3);
  }
}
</style>
