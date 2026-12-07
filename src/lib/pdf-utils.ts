import { useEffect, useState } from "react";

/**
 * Converts a data:application/pdf;base64,... URL or base64 string into a Blob Object URL.
 * Browsers often block data: URLs in iframes/objects, but Blob URLs work reliably.
 */
export function usePdfUrl(url?: string | null): string {
  const [blobUrl, setBlobUrl] = useState<string>("");

  useEffect(() => {
    if (!url) {
      setBlobUrl("");
      return;
    }

    if (
      url.startsWith("data:application/pdf;base64,") ||
      url.startsWith("data:application/octet-stream;base64,")
    ) {
      try {
        const base64Data = url.split(",")[1];
        const binaryString = window.atob(base64Data);
        const len = binaryString.length;
        const bytes = new Uint8Array(len);
        for (let i = 0; i < len; i++) {
          bytes[i] = binaryString.charCodeAt(i);
        }
        const blob = new Blob([bytes], { type: "application/pdf" });
        const createdUrl = URL.createObjectURL(blob);
        setBlobUrl(createdUrl);

        return () => {
          URL.revokeObjectURL(createdUrl);
        };
      } catch (e) {
        console.error("Failed to convert PDF data URL to blob URL:", e);
        setBlobUrl(url);
      }
    } else {
      setBlobUrl(url);
    }
  }, [url]);

  return blobUrl;
}
