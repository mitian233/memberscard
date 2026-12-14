import { describe, expect, it, vi } from 'vitest';
import { getBuildVersion, getClientVersion, miniToolErrorMessage, postCardNote, prepareAlbumImage, type MiniTool } from '@/xhs/miniTool';
import { applyWindowInfo } from '@/xhs/windowLayout';

function mockTool(buildVersion: number): MiniTool {
  return {
    getLaunchOptions: vi.fn(async () => ({ miniToolEnv: { buildVersion } })),
    writeTempFile: vi.fn(async () => ({ filePath: 'temp/card.png' })),
    saveMediaToPhotosAlbum: vi.fn(async () => ({})),
    saveImageToPhotosAlbum: vi.fn(async () => ({})),
    postNote: vi.fn(async () => ({}))
  };
}
const card = new Blob([], { type: 'image/png' });
const data = 'data:image/png;base64,aW1hZ2U=';
const read = async () => data;

describe('小红书容器导出能力', () => {
  it('prepares a temporary file without calling the modern album API', async () => {
    const tool = mockTool(9560002);
    expect(await getBuildVersion(tool)).toBe(9560002);
    expect(getClientVersion(9560002)).toBe(9560);
    const prepared = await prepareAlbumImage(card, tool, read);
    expect(prepared).toMatchObject({ api: 'media', filePath: 'temp/card.png' });
    expect(tool.writeTempFile).toHaveBeenCalledWith({ data });
    expect(tool.saveMediaToPhotosAlbum).not.toHaveBeenCalled();
    expect(tool.saveImageToPhotosAlbum).not.toHaveBeenCalled();
  });
  it('uses the legacy album API for 9.42, and refuses unknown or older versions', async () => {
    const tool = mockTool(9420999);
    const prepared = await prepareAlbumImage(card, tool, read);
    expect(prepared).toMatchObject({api: 'image', filePath: 'temp/card.png'});
    expect(tool.saveMediaToPhotosAlbum).not.toHaveBeenCalled();
    expect(tool.saveImageToPhotosAlbum).not.toHaveBeenCalled();
    for (const build of [9419999, 0]) {
      const older = mockTool(build);
      await expect(prepareAlbumImage(card, older, read)).rejects.toThrow('请更新客户端');
      expect(older.writeTempFile).not.toHaveBeenCalled();
    }
  });
  it('passes one local image and bounded copy to a photo note', async () => {
    const tool = mockTool(9430000);
    await postCardNote(card, tool, read);
    expect(tool.writeTempFile).toHaveBeenCalledBefore(tool.postNote!);
    const payload = vi.mocked(tool.postNote!).mock.calls[0]?.[0];
    expect(payload).toMatchObject({ pageType: 'photo_publish', mediaInfo: { image_resources: [{ url: 'temp/card.png' }] } });
    expect(payload?.title.length).toBeLessThanOrEqual(20);
    expect(payload?.content.length).toBeLessThanOrEqual(1000);
  });
  it('reports the note handoff only after a valid native temporary path exists', async () => {
    const tool = mockTool(9560000);
    let finish!: (value: { filePath: string }) => void;
    vi.mocked(tool.writeTempFile!).mockReturnValue(new Promise(resolve => { finish = resolve; }));
    const onOpening = vi.fn(() => true);
    const result = postCardNote(card, tool, read, onOpening);
    await vi.waitFor(() => expect(tool.writeTempFile).toHaveBeenCalledOnce());
    expect(onOpening).not.toHaveBeenCalled();
    expect(tool.postNote).not.toHaveBeenCalled();
    finish({ filePath: 'temp/ready.png' });
    await expect(result).resolves.toBe(true);
    expect(onOpening).toHaveBeenCalledOnce();
    expect(onOpening).toHaveBeenCalledBefore(tool.postNote!);
  });
  it('does not open the note after the owner invalidates the pending export', async () => {
    const tool = mockTool(9560000);
    await expect(postCardNote(card, tool, read, () => false)).resolves.toBe(false);
    expect(tool.postNote).not.toHaveBeenCalled();
  });
  it('provides non-container and permissions feedback', async () => {
    await expect(postCardNote(card, undefined, read)).rejects.toThrow('请在小红书');
    const denied = { errMsg: 'saveMediaToPhotosAlbum:fail permission denied' };
    expect(miniToolErrorMessage(denied)).toContain('相册权限');
  });
  it('does not use a missing temporary path', async () => {
    const tool = mockTool(9560000);
    vi.mocked(tool.writeTempFile!).mockResolvedValue({ filePath: '' });
    await expect(postCardNote(card, tool, read)).rejects.toThrow('临时图片');
    expect(tool.postNote).not.toHaveBeenCalled();
  });
  it('prefers an actual capsule rectangle instead of adding status-bar height twice', () => {
    const style = document.createElement('div').style;
    const safeArea = { top: 20, right: 390, bottom: 804, left: 0 };
    applyWindowInfo({
      windowWidth: 390, windowHeight: 844, safeArea,
      menuButtons: { capsule: { top: 24, bottom: 50, left: 310, right: 386 }, back: { top: 50, bottom: 72, left: 0, right: 12 } }
    }, style);
    expect(style.getPropertyValue('--safe-area-inset-top')).toBe('50px');
    expect(style.getPropertyValue('--safe-area-inset-bottom')).toBe('40px');
  });
});
