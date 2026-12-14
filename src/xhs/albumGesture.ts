import { shallowRef, type InjectionKey } from 'vue';
import { MiniToolError, type MiniTool, type PreparedAlbumImage } from './miniTool';

declare global {
  interface Window { xhs?: { miniTool?: MiniTool } }
}

export function createAlbumGesture() {
  const pending = shallowRef<{
    image: PreparedAlbumImage;
    resolve: (saved: boolean) => void;
    reject: (error: unknown) => void;
  } | null>(null);
  let bound = false;

  function cancel(): void {
    const request = pending.value;
    pending.value = null;
    request?.resolve(false);
  }

  function attach(button: HTMLButtonElement): () => void {
    // Intentionally synchronous. Rendering/base64/SDK version checks already
    // completed on the first click. Only this second real click writes.
    let attached = true;
    button.addEventListener('click', function (event) {
      const request = pending.value;
      if (!attached || !request || button.disabled || !event.isTrusted || navigator.userActivation?.isActive === false) return;
      pending.value = null;
      const { filePath, api, tool } = request.image;
      try {
        if (window.xhs?.miniTool !== tool) throw new MiniToolError('小工具会话已关闭，请重新打开后重试。');
        const saved = api === 'image'
          ? window.xhs!.miniTool!.saveImageToPhotosAlbum!({ filePath })
          : window.xhs!.miniTool!.saveMediaToPhotosAlbum!({ items: [{ type: 'image', filePath }] });
        Promise.resolve(saved).then(() => request.resolve(true), request.reject);
      } catch (error) {
        request.reject(error);
      }
    });
    bound = true;
    return () => {
      // The renderer discards this button on unmount. Immediately invalidate
      // the listener even if the old element is temporarily retained.
      attached = false;
      bound = false;
      cancel();
    };
  }

  function ask(image: PreparedAlbumImage): Promise<boolean> {
    if (!bound || pending.value) return Promise.reject(new MiniToolError('无法打开相册保存确认，请重试。'));
    return new Promise((resolve, reject) => { pending.value = { image, resolve, reject }; });
  }

  return { pending, attach, ask, cancel };
}

export const albumGestureKey: InjectionKey<ReturnType<typeof createAlbumGesture>> = Symbol('album-gesture');
