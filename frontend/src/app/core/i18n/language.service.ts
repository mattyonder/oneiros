import { HttpClient } from "@angular/common/http";
import { DOCUMENT, inject, Injectable, signal } from "@angular/core";
import { TranslocoService } from "@jsverse/transloco";
import { catchError, EMPTY, finalize, map, Observable, switchMap } from "rxjs";
import { AuthSessionStore } from "../auth/auth-session.store";
import { API_CONFIG, LANGUAGE_STORAGE_KEY } from "../config/api.config";
import {
  DEFAULT_LANGUAGE,
  isSupportedLanguage,
  resolveBrowserLanguage,
  SupportedLanguage,
} from "./supported-language.type";

interface IUpdatePreferredLanguagePayload {
  preferredLanguage: SupportedLanguage;
}

@Injectable({
  providedIn: "root",
})
export class LanguageService {
  readonly #http = inject(HttpClient);
  readonly #transloco = inject(TranslocoService);
  readonly #document = inject(DOCUMENT);
  readonly #apiConfig = inject(API_CONFIG);
  readonly #sessionStore = inject(AuthSessionStore);

  #currentLanguage = signal<SupportedLanguage>(DEFAULT_LANGUAGE);
  currentLanguage = this.#currentLanguage.asReadonly();

  #syncing = signal<boolean>(false);
  syncing = this.#syncing.asReadonly();

  init$(): Observable<unknown> {
    const initialLanguage = this.#resolveInitialLanguage();
    this.#applyLanguage(initialLanguage);

    return this.#transloco.load(initialLanguage).pipe(catchError(() => EMPTY));
  }

  changeLanguage$(language: SupportedLanguage): Observable<void> {
    if (!isSupportedLanguage(language)) return EMPTY;

    this.#applyLanguage(language);

    const token = this.#sessionStore.accessToken();
    if (!token) {
      return this.#transloco.load(language).pipe(map(() => void 0));
    }

    this.#syncing.set(true);

    const payload: IUpdatePreferredLanguagePayload = { preferredLanguage: language };

    return this.#transloco.load(language).pipe(
      switchMap(() =>
        this.#http.patch<unknown>(`${this.#apiConfig.apiUrl}/users/me`, payload, {
          headers: { Authorization: `Bearer ${token}` },
        })
      ),
      map(() => void 0),
      finalize(() => this.#syncing.set(false))
    );
  }

  applyAuthenticatedLanguage(preferredLanguage: string | null | undefined): void {
    if (!isSupportedLanguage(preferredLanguage)) return;

    this.#applyLanguage(preferredLanguage);
  }

  #resolveInitialLanguage(): SupportedLanguage {
    const stored = this.#readStorage(LANGUAGE_STORAGE_KEY);
    if (isSupportedLanguage(stored)) return stored;

    const browserLanguage = this.#document.defaultView?.navigator?.language;

    return resolveBrowserLanguage(browserLanguage);
  }

  #applyLanguage(language: SupportedLanguage): void {
    this.#currentLanguage.set(language);
    this.#transloco.setActiveLang(language);
    this.#document.documentElement.lang = language;
    this.#writeStorage(LANGUAGE_STORAGE_KEY, language);
  }

  #readStorage(key: string): string | null {
    const storage = this.#document.defaultView?.localStorage;
    if (!storage) return null;

    return storage.getItem(key);
  }

  #writeStorage(key: string, value: string): void {
    const storage = this.#document.defaultView?.localStorage;
    if (!storage) return;

    storage.setItem(key, value);
  }
}
