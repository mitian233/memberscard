export interface ToolRect {
  top: number;
  right: number;
  bottom: number;
  left: number;
  width?: number;
  height?: number;
}

export interface ToolWindow {
  windowWidth: number;
  windowHeight: number;
  safeArea?: ToolRect | null;
  menuButtons?: Partial<Record<'capsule' | 'back' | 'me' | 'share', ToolRect | null>>;
}

export interface LaunchOptions {
  miniToolEnv?: { buildVersion?: unknown; windowInfo?: ToolWindow };
}

export interface MiniTool {
  getLaunchOptions?(): Promise<LaunchOptions>;
  getWindowInfo?(): Promise<ToolWindow>;
  writeTempFile?(input: { data: string }): Promise<{ filePath: string }>;
  saveMediaToPhotosAlbum?(input: { items: { type: 'image'; filePath: string }[] }): Promise<unknown>;
  saveImageToPhotosAlbum?(input: { filePath: string }): Promise<unknown>;
  postNote?(input: {
    title: string; content: string; pageType: 'photo_publish';
    mediaInfo: { image_resources: { url: string }[] };
  }): Promise<unknown>;
}

function getHost() {
  if (typeof window === 'undefined') return undefined;
  return (window as Window & { xhs?: { miniTool?: MiniTool; launchOptions?: LaunchOptions } }).xhs;
}

export function getMiniTool(): MiniTool | undefined {
  return getHost()?.miniTool;
}

export function getSynchronousLaunchOptions(): LaunchOptions | undefined {
  return getHost()?.launchOptions;
}

export async function getBuildVersion(tool = getMiniTool()): Promise<number | null> {
  const read = (options?: LaunchOptions) => {
    const value = options?.miniToolEnv?.buildVersion;
    return typeof value === 'number' && Number.isSafeInteger(value) && value > 0 ? value : null;
  };
  const sync = tool === getMiniTool() ? read(getSynchronousLaunchOptions()) : null;
  if (sync !== null) return sync;
  try {
    return read(await tool?.getLaunchOptions?.());
  } catch {
    return null;
  }
}

export function getClientVersion(build: number | null): number | null {
  return build !== null && Number.isSafeInteger(build) && build > 0 ? Math.floor(build / 1000) : null;
}

export function isClientVersionAtLeast(build: number | null, minimum: number): boolean {
  return (getClientVersion(build) ?? 0) >= minimum;
}

export class MiniToolError extends Error {}

function toDataUri(blob: Blob): Promise<string> {
  return new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onerror = () => reject(new MiniToolError('无法读取导出的 PNG，请重试。'));
    reader.onabort = reader.onerror;
    reader.onload = () => typeof reader.result === 'string' ? resolve(reader.result) : reject(new MiniToolError('无法读取导出的 PNG，请重试。'));
    reader.readAsDataURL(blob);
  });
}

export interface PreparedAlbumImage {
  tool: MiniTool;
  filePath: string;
  api: 'media' | 'image';
}

async function prepareTempImage(
  blob: Blob, tool: MiniTool, readDataUri: typeof toDataUri
): Promise<string> {
  if (typeof tool.writeTempFile !== 'function') throw new MiniToolError('当前小红书版本不支持此操作，请更新客户端。');
  const { filePath } = await tool.writeTempFile({ data: await readDataUri(blob) });
  if (!filePath) throw new MiniToolError('临时图片写入失败，请重试。');
  return filePath;
}

export async function prepareAlbumImage(
  blob: Blob, tool = getMiniTool(), readDataUri = toDataUri
): Promise<PreparedAlbumImage> {
  if (!tool) throw new MiniToolError('请在小红书小工具内使用保存到相册。');
  const build = await getBuildVersion(tool);
  const api = typeof tool.saveMediaToPhotosAlbum === 'function' && isClientVersionAtLeast(build, 9560)
    ? 'media'
    : typeof tool.saveImageToPhotosAlbum === 'function' && isClientVersionAtLeast(build, 9420)
      ? 'image' : null;
  if (!api) throw new MiniToolError('当前小红书版本不支持此操作，请更新客户端。');
  const filePath = await prepareTempImage(blob, tool, readDataUri);
  return { tool, filePath, api };
}

export async function postCardNote(
  blob: Blob,
  tool = getMiniTool(),
  readDataUri = toDataUri,
  beforeOpen?: () => boolean
): Promise<boolean> {
  if (!tool) throw new MiniToolError('请在小红书小工具内发笔记。');
  const build = await getBuildVersion(tool);
  if (typeof tool.postNote !== 'function' || !isClientVersionAtLeast(build, 9430)) {
    throw new MiniToolError('当前小红书版本不支持此操作，请更新客户端。');
  }
  const filePath = await prepareTempImage(blob, tool, readDataUri);
  if (beforeOpen && !beforeOpen()) return false;
  await tool.postNote({
    title: '我的成员卡', content: '做了一张自己的成员卡，一起来试试吧！', pageType: 'photo_publish',
    mediaInfo: { image_resources: [{ url: filePath }] }
  });
  return true;
}

export function miniToolErrorMessage(error: unknown): string {
  if (error instanceof MiniToolError) return error.message;
  const { errCode, errMsg } = typeof error === 'object' && error ? error as { errCode?: number | string; errMsg?: string } : {};
  if (String(errCode) === '10002') return '当前小红书版本不支持此操作，请更新客户端。';
  if (String(errCode) === '10102') return '小工具会话已关闭，请重新打开后重试。';
  if (/permission|denied|authorize|授权|权限/i.test(errMsg || '')) return '未获得相册权限，请在系统设置中授权后重试。';
  if (/cancel|取消/i.test(errMsg || '')) return '操作已取消。';
  return '小红书操作失败，请重试。';
}
