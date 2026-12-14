import type { InjectionKey, Ref } from 'vue';

export type ExportStage = 'rendering' | 'writing' | 'opening';
export interface ExportProgress {
  stage: ExportStage;
  slow: boolean;
}

export const exportProgressKey: InjectionKey<Readonly<Ref<ExportProgress | null>>> = Symbol('xhs-export-progress');

// Give the WebView a paint before Fabric drawing consumes the main thread.
export function allowProgressPaint(): Promise<void> {
  if (typeof requestAnimationFrame !== 'function') return Promise.resolve();
  return new Promise(resolve => {
    let frame = 0;
    const finish = () => {
      clearTimeout(fallback);
      cancelAnimationFrame(frame);
      resolve();
    };
    // A hidden WebView can suspend animation frames.
    const fallback = setTimeout(finish, 100);
    frame = requestAnimationFrame(() => {
      frame = requestAnimationFrame(finish);
    });
  });
}
