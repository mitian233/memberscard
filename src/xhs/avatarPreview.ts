export async function prepareAvatarPreview(file: File): Promise<{ source: string; width: number; height: number }> {
  const url = URL.createObjectURL(file);
  const image = new Image();
  try {
    await new Promise<void>((resolve, reject) => {
      image.onload = () => resolve();
      image.onerror = () => reject(new Error('Avatar could not be decoded.'));
      image.src = url;
    });
    // Retain enough detail for the 4× render. Scale only unusually large picks
    // and bound pixels as well as each axis for panoramic files.
    const ratio = Math.min(1, 2048 / image.naturalWidth, 2048 / image.naturalHeight,
      Math.sqrt(3_000_000 / (image.naturalWidth * image.naturalHeight)));
    if (ratio === 1) {
      return await new Promise((resolve, reject) => {
        const reader = new FileReader();
        reader.onerror = () => reject(reader.error ?? new Error('Avatar could not be read.'));
        reader.onabort = reader.onerror;
        reader.onload = () => typeof reader.result === 'string'
          ? resolve({ source: reader.result, width: image.naturalWidth, height: image.naturalHeight })
          : reject(new Error('Avatar could not be read.'));
        reader.readAsDataURL(file);
      });
    }
    const canvas = document.createElement('canvas');
    canvas.width = Math.max(1, Math.round(image.naturalWidth * ratio));
    canvas.height = Math.max(1, Math.round(image.naturalHeight * ratio));
    try {
      const context = canvas.getContext('2d');
      if (!context) throw new Error('Image resizer is unavailable.');
      context.imageSmoothingQuality = 'high';
      context.drawImage(image, 0, 0, canvas.width, canvas.height);
      return { source: canvas.toDataURL('image/webp', 0.92), width: canvas.width, height: canvas.height };
    } finally {
      canvas.width = canvas.height = 0;
    }
  } finally {
    URL.revokeObjectURL(url);
  }
}
