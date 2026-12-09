import { afterEach, describe, expect, it, vi } from 'vitest';
import { createAlbumGesture } from '@/xhs/albumGesture';
import type { PreparedAlbumImage } from '@/xhs/miniTool';

afterEach(() => vi.unstubAllGlobals());

function fixture(api: PreparedAlbumImage['api'] = 'media') {
  const button = document.createElement('button');
  const bind = vi.spyOn(button, 'addEventListener');
  const gesture = createAlbumGesture();
  const unbind = gesture.attach(button);
  const handler = bind.mock.calls.find(([type]) => type === 'click')?.[1] as (event: MouseEvent) => void;
  const tool = { saveMediaToPhotosAlbum: vi.fn(async () => ({})), saveImageToPhotosAlbum: vi.fn(async () => ({})) };
  vi.stubGlobal('xhs', { miniTool: tool });
  const image = { tool, filePath: 'temp/card.png', api };
  const click = () => handler({ isTrusted: true } as MouseEvent);
  return { gesture, image, tool, button, click, unbind };
}

describe('相册写入的点击边界', () => {
  it('does not write until a trusted confirm click, and consumes the request once', async () => {
    const { gesture, image, tool, button, click, unbind } = fixture();
    const result = gesture.ask(image);
    button.dispatchEvent(new MouseEvent('click', { bubbles: true }));
    expect(tool.saveMediaToPhotosAlbum).not.toHaveBeenCalled();
    click();
    expect(tool.saveMediaToPhotosAlbum).toHaveBeenCalledWith({ items: [{ type: 'image', filePath: image.filePath }] });
    click();
    expect(tool.saveMediaToPhotosAlbum).toHaveBeenCalledTimes(1);
    await expect(result).resolves.toBe(true);
    unbind();
  });
  it('does not write on cancel or detach', async () => {
    const { gesture, image, tool, click, unbind } = fixture();
    const first = gesture.ask(image);
    gesture.cancel();
    click();
    await expect(first).resolves.toBe(false);
    const second = gesture.ask(image);
    unbind();
    click();
    await expect(second).resolves.toBe(false);
    expect(tool.saveMediaToPhotosAlbum).not.toHaveBeenCalled();
  });
  it('calls the legacy API once, and never retries a permission denial', async () => {
    const { gesture, image, tool, click } = fixture('image');
    const denied = { errMsg: 'permission denied' };
    tool.saveImageToPhotosAlbum.mockRejectedValue(denied);
    const result = gesture.ask(image);
    click();
    await expect(result).rejects.toEqual(denied);
    expect(tool.saveImageToPhotosAlbum).toHaveBeenCalledWith({ filePath: image.filePath });
    expect(tool.saveMediaToPhotosAlbum).not.toHaveBeenCalled();
  });
});
