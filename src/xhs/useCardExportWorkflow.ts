import { computed, nextTick, onScopeDispose, provide, ref } from 'vue';
import { exportCardPng } from '@/fabric/exportCard';
import type { CardExportEditor, UseCardExportWorkflowOptions, UseCardExportWorkflowReturn } from '@/composables/useCardExportWorkflow';
import { getMiniTool, miniToolErrorMessage, postCardNote, prepareAlbumImage } from './miniTool';
import { albumGestureKey, createAlbumGesture } from './albumGesture';
import { allowProgressPaint, exportProgressKey, type ExportProgress, type ExportStage } from './exportProgress';

export type { UseCardExportWorkflowOptions };

export function useCardExportWorkflow(
  editor: CardExportEditor,
  options?: UseCardExportWorkflowOptions
): UseCardExportWorkflowReturn {
  const albumGesture = createAlbumGesture();
  provide(albumGestureKey, albumGesture);
  const progress = ref<ExportProgress | null>(null);
  provide(exportProgressKey, progress);
  let active = true;
  let slowTimer: ReturnType<typeof setTimeout> | undefined;
  function showStage(stage: ExportStage): void {
    progress.value = { stage, slow: progress.value?.slow ?? false };
  }
  function clearProgress(): void {
    clearTimeout(slowTimer);
    progress.value = null;
  }
  onScopeDispose(() => {
    active = false;
    clearProgress();
  });
  const busy = computed(() => editor.isBusy.value);
  const canExport = computed(() => editor.canExport.value);
  const reason = ref(getMiniTool() ? '' : '请在小红书小工具内使用发笔记与保存相册。');
  editor.setClipboardAvailable(true);

  async function perform(action: 'copy' | 'export'): Promise<boolean> {
    const tool = getMiniTool();
    if (!tool) {
      reason.value = '当前不在小红书小工具内，无法发笔记或保存相册。';
      return false;
    }
    if (busy.value || !editor.beginAction(action)) return false;
    const owner = editor.status.value;
    const stillOwnsAction = () => active && editor.status.value === owner;
    showStage('rendering');
    slowTimer = setTimeout(() => {
      if (progress.value && stillOwnsAction()) progress.value = { ...progress.value, slow: true };
    }, 5000);
    try {
      let blob: Blob;
      try {
        await nextTick();
        await allowProgressPaint();
        if (!stillOwnsAction()) return false;
        blob = await (options?.services?.exportCardPng ?? exportCardPng)(editor.document.value, editor.template.value);
      } catch {
        if (stillOwnsAction()) editor.failAction(action, 'render-failed', '图片导出失败，请重试。');
        return false;
      }
      if (!stillOwnsAction()) return false;
      showStage('writing');
      if (action === 'copy') {
        const opened = await postCardNote(blob, tool, undefined, () => {
          if (!stillOwnsAction()) return false;
          showStage('opening');
          return true;
        });
        if (!opened) return false;
      } else {
        const image = await prepareAlbumImage(blob, tool);
        if (!stillOwnsAction()) return false;
        clearProgress();
        if (!await albumGesture.ask(image)) {
          if (stillOwnsAction()) editor.finishAction('export', '已取消保存。');
          return false;
        }
      }
      return stillOwnsAction() && editor.finishAction(action, action === 'copy' ? '已打开笔记发布页。' : '图片已保存到相册。');
    } catch (error) {
      if (stillOwnsAction()) editor.failAction(action, 'download-failed', miniToolErrorMessage(error));
      return false;
    } finally {
      clearProgress();
    }
  }

  return { busy, canExport, canCopy: canExport, copyUnavailableReason: reason, copyPng: () => perform('copy'), savePng: () => perform('export') };
}
