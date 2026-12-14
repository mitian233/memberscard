import { getBuildVersion, getMiniTool, getSynchronousLaunchOptions, isClientVersionAtLeast, type ToolRect, type ToolWindow } from './miniTool';

function supportsFlexGap(): boolean {
  const flex = document.createElement('div');
  flex.style.cssText = 'position:absolute;visibility:hidden;display:flex;flex-direction:column;row-gap:1px';
  flex.appendChild(document.createElement('div'));
  flex.appendChild(document.createElement('div'));
  document.body.appendChild(flex);
  const supported = flex.scrollHeight === 1;
  document.body.removeChild(flex);
  return supported;
}

function visible(rect?: ToolRect | null): rect is ToolRect {
  return !!rect && Number.isFinite(rect.bottom) && (rect.width ?? rect.right - rect.left) > 0 &&
    (rect.height ?? rect.bottom - rect.top) > 0;
}

export function applyWindowInfo(info: ToolWindow, style = document.documentElement.style): void {
  const area = info.safeArea;
  const buttons = info.menuButtons;
  const rects = visible(buttons?.capsule) ? [buttons.capsule] : [buttons?.back, buttons?.me, buttons?.share].filter(visible);
  const nativeBottom = rects.reduce((max, rect) => Math.max(max, rect.bottom), 0);
  const top = Math.max(0, area?.top || 0, nativeBottom);
  if (area || rects.length) style.setProperty('--safe-area-inset-top', `${top}px`);
  if (area && info.windowWidth > 0 && info.windowHeight > 0) {
    style.setProperty('--safe-area-inset-bottom', `${Math.max(0, info.windowHeight - area.bottom)}px`);
    style.setProperty('--safe-area-inset-left', `${Math.max(0, area.left)}px`);
    style.setProperty('--safe-area-inset-right', `${Math.max(0, info.windowWidth - area.right)}px`);
  }
}

export function setupWindowLayout(): void {
  const root = document.documentElement;
  root.classList.add('xhs-minitool');
  if (supportsFlexGap()) root.classList.add('supports-flex-gap');
  const viewport = window.visualViewport;
  const measure = () => root.style.setProperty('--app-height', `${viewport?.height ?? window.innerHeight}px`);
  const tool = getMiniTool();
  const build = getBuildVersion(tool);
  const snapshot = getSynchronousLaunchOptions()?.miniToolEnv?.windowInfo;
  if (snapshot) applyWindowInfo(snapshot);
  let request = 0;
  async function refreshNative() {
    const current = ++request;
    if (typeof tool?.getWindowInfo !== 'function' || !isClientVersionAtLeast(await build, 9490)) return;
    try {
      const info = await tool.getWindowInfo();
      if (current === request) applyWindowInfo(info);
    } catch {
      // Leave the injected CSS variables or device env() as fallback.
    }
  }
  measure();
  viewport?.addEventListener('resize', measure);
  window.addEventListener('resize', () => {
    measure();
    void refreshNative();
  });
  requestAnimationFrame(() => void refreshNative());
}
