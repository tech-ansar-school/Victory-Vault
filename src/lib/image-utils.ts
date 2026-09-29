/**
 * Utility to compress and resize images client-side before upload.
 * Reduces multi-megapixel (MP) / large photos down to web-optimized dimensions.
 */
export async function compressImage(
  file: File,
  maxDimension = 1200,
  quality = 0.85
): Promise<{ blob: Blob; width: number; height: number; originalSize: number; compressedSize: number }> {
  const originalSize = file.size;

  // Preserve SVGs and GIFs as-is
  if (file.type === "image/svg+xml" || file.type === "image/gif") {
    return { blob: file, width: 0, height: 0, originalSize, compressedSize: file.size };
  }

  return new Promise((resolve, reject) => {
    const reader = new FileReader();

    reader.onload = (e) => {
      const img = new Image();

      img.onload = () => {
        let width = img.width;
        let height = img.height;

        // Scale down if exceeds maxDimension
        if (width > maxDimension || height > maxDimension) {
          if (width > height) {
            height = Math.round((height * maxDimension) / width);
            width = maxDimension;
          } else {
            width = Math.round((width * maxDimension) / height);
            height = maxDimension;
          }
        }

        const canvas = document.createElement("canvas");
        canvas.width = width;
        canvas.height = height;

        const ctx = canvas.getContext("2d");
        if (!ctx) {
          return resolve({ blob: file, width: img.width, height: img.height, originalSize, compressedSize: file.size });
        }

        // Draw with smoothing for high-quality downsampling
        ctx.imageSmoothingEnabled = true;
        ctx.imageSmoothingQuality = "high";
        ctx.drawImage(img, 0, 0, width, height);

        canvas.toBlob(
          (blob) => {
            if (blob) {
              resolve({
                blob,
                width,
                height,
                originalSize,
                compressedSize: blob.size,
              });
            } else {
              resolve({ blob: file, width, height, originalSize, compressedSize: file.size });
            }
          },
          "image/jpeg",
          quality
        );
      };

      img.onerror = () => {
        // In case image decoding fails, pass original
        resolve({ blob: file, width: 0, height: 0, originalSize, compressedSize: file.size });
      };

      img.src = e.target?.result as string;
    };

    reader.onerror = (err) => reject(err);
    reader.readAsDataURL(file);
  });
}
