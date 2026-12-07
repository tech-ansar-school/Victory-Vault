import imageCompression from "browser-image-compression";

/**
 * Utility to compress and optimize images client-side before upload using browser-image-compression.
 * Automatically reduces file size down to web-friendly sizes while maintaining high resolution (up to 2048px).
 * Eliminates upload limits and the need for manual external compression tools.
 */
export async function compressImage(
  file: File,
  maxDimension = 2048,
  quality = 0.85,
  onProgress?: (percent: number) => void,
): Promise<{
  blob: Blob;
  width: number;
  height: number;
  originalSize: number;
  compressedSize: number;
}> {
  const originalSize = file.size;

  // Preserve SVGs and GIFs as-is
  if (file.type === "image/svg+xml" || file.type === "image/gif") {
    return { blob: file, width: 0, height: 0, originalSize, compressedSize: file.size };
  }

  try {
    const options = {
      maxSizeMB: 1.2,
      maxWidthOrHeight: maxDimension,
      useWebWorker: true,
      initialQuality: quality,
      fileType: "image/jpeg",
      onProgress,
    };

    const compressedFile = await imageCompression(file, options);
    return {
      blob: compressedFile,
      width: 0,
      height: 0,
      originalSize,
      compressedSize: compressedFile.size,
    };
  } catch (error) {
    console.warn("browser-image-compression failed, falling back to canvas:", error);
    return compressWithCanvas(file, maxDimension, quality);
  }
}

function compressWithCanvas(
  file: File,
  maxDimension: number,
  quality: number,
): Promise<{
  blob: Blob;
  width: number;
  height: number;
  originalSize: number;
  compressedSize: number;
}> {
  const originalSize = file.size;
  return new Promise((resolve) => {
    const objectUrl = URL.createObjectURL(file);
    const img = new Image();

    const cleanup = () => {
      try {
        URL.revokeObjectURL(objectUrl);
      } catch {
        // ignore
      }
    };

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
        cleanup();
        return resolve({
          blob: file,
          width: img.width,
          height: img.height,
          originalSize,
          compressedSize: file.size,
        });
      }

      ctx.imageSmoothingEnabled = true;
      ctx.imageSmoothingQuality = "high";
      ctx.drawImage(img, 0, 0, width, height);

      canvas.toBlob(
        (blob) => {
          cleanup();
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
        quality,
      );
    };

    img.onerror = () => {
      cleanup();
      resolve({ blob: file, width: 0, height: 0, originalSize, compressedSize: file.size });
    };

    img.src = objectUrl;
  });
}
