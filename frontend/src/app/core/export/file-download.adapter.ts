import { DOCUMENT, inject, Injectable, InjectionToken } from "@angular/core";

export interface IFileDownloadAdapter {
  download(blob: Blob, filename: string): void;
}

@Injectable({
  providedIn: "root",
})
export class WebFileDownloadAdapter implements IFileDownloadAdapter {
  readonly #document = inject(DOCUMENT);

  download(blob: Blob, filename: string): void {
    const win = this.#document.defaultView;
    const urlApi = win?.URL ?? globalThis.URL;
    if (!urlApi || typeof urlApi.createObjectURL !== "function") return;

    const objectUrl = urlApi.createObjectURL(blob);
    const anchor = this.#document.createElement("a");
    anchor.href = objectUrl;
    anchor.download = filename;
    anchor.style.display = "none";

    this.#document.body?.appendChild(anchor);
    try {
      anchor.click();
    } finally {
      anchor.remove();
      if (typeof urlApi.revokeObjectURL === "function") {
        urlApi.revokeObjectURL(objectUrl);
      }
    }
  }
}

export const FILE_DOWNLOAD_ADAPTER = new InjectionToken<IFileDownloadAdapter>("FILE_DOWNLOAD_ADAPTER", {
  providedIn: "root",
  factory: () => inject(WebFileDownloadAdapter),
});
