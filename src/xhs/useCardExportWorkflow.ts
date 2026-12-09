import { computed, provide, ref } from 'vue';
import { exportCardPng } from '@/fabric/exportCard';
import type { CardExportEditor, UseCardExportWorkflowOptions, UseCardExportWorkflowReturn } from '@/composables/useCardExportWorkflow';
import { getMiniTool, miniToolErrorMessage, postCardNote, prepareAlbumImage } from './miniTool';
import { albumGestureKey, createAlbumGesture } from './albumGesture';

export type { UseCardExportWorkflowOptions };

export function useCardExportWorkflow(
  editor: CardExportEditor,
  options?: UseCardExportWorkflowOptions
): UseCardExportWorkflowReturn {
  const albumGesture = createAlbumGesture();
  provide(albumGestureKey, albumGesture);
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
    let blob: Blob;
    try {
      blob = await (options?.services?.exportCardPng ?? exportCardPng)(editor.document.value, editor.template.value);
    } catch {
      if (editor.status.value === owner) editor.failAction(action, 'render-failed', '图片导出失败，请重试。');
      return false;
    }
    if (editor.status.value !== owner) return false;
    try {
      if (action === 'copy') {
        await postCardNote(blob, tool);
      } else {
        const image = await prepareAlbumImage(blob, tool);
        if (editor.status.value !== owner) return false;
        if (!await albumGesture.ask(image)) {
          if (editor.status.value === owner) editor.finishAction('export', '已取消保存。');
          return false;
        }
      }
      return editor.status.value === owner && editor.finishAction(action, action === 'copy' ? '已打开笔记发布页。' : '图片已保存到相册。');
    } catch (error) {
      if (editor.status.value === owner) editor.failAction(action, 'download-failed', miniToolErrorMessage(error));
      return false;
    }
  }

  return { busy, canExport, canCopy: canExport, copyUnavailableReason: reason, copyPng: () => perform('copy'), savePng: () => perform('export') };
}
