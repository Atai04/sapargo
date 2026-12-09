/**
 * Reliable cross-browser file download for generated text files (GPX / HTML).
 *
 * Problem: browsers (iOS Safari, some Android browsers) render XML/GPX/HTML blobs inline
 * as raw code instead of saving them. Fix:
 *  1. On phones, use the native Share sheet (Organic Maps / Maps.me / Files / WhatsApp).
 *  2. Otherwise force download with `application/octet-stream` + `download` attribute.
 */
export async function downloadTextFile(
  content: string,
  filename: string,
  mimeType: string,
): Promise<void> {
  if (typeof window === "undefined") return;

  const isMobile = /iPhone|iPad|iPod|Android/i.test(navigator.userAgent);

  if (isMobile && typeof navigator.canShare === "function" && typeof navigator.share === "function") {
    try {
      const file = new File([content], filename, { type: mimeType });
      if (navigator.canShare({ files: [file] })) {
        await navigator.share({ files: [file], title: filename });
        return;
      }
    } catch (err) {
      // User closed the share sheet — do nothing. Any other error falls through to download.
      if (err instanceof DOMException && err.name === "AbortError") return;
    }
  }

  const blob = new Blob([content], { type: "application/octet-stream" });
  const url = URL.createObjectURL(blob);
  const link = document.createElement("a");
  link.href = url;
  link.download = filename;
  link.rel = "noopener";
  link.style.display = "none";
  document.body.appendChild(link);
  link.click();
  window.setTimeout(() => {
    link.remove();
    URL.revokeObjectURL(url);
  }, 1500);
}
