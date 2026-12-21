import { DOCUMENT, inject, Injectable } from "@angular/core";

@Injectable({
  providedIn: "root",
})
export class PreferenceStorageService {
  readonly #document = inject(DOCUMENT);

  get(key: string): string | null {
    const storage = this.#document.defaultView?.localStorage;
    if (!storage) return null;

    try {
      return storage.getItem(key);
    } catch {
      return null;
    }
  }

  set(key: string, value: string): void {
    const storage = this.#document.defaultView?.localStorage;
    if (!storage) return;

    try {
      storage.setItem(key, value);
    } catch {
      return;
    }
  }

  remove(key: string): void {
    const storage = this.#document.defaultView?.localStorage;
    if (!storage) return;

    try {
      storage.removeItem(key);
    } catch {
      return;
    }
  }
}
