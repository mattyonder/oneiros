import { HttpClient } from "@angular/common/http";
import { computed, DOCUMENT, inject, Injectable, signal } from "@angular/core";
import { Router } from "@angular/router";
import { Observable, tap } from "rxjs";
import { API_CONFIG, AUTH_TOKEN_STORAGE_KEY, AUTH_USER_STORAGE_KEY } from "../config/api.config";
import { LanguageService } from "../i18n/language.service";
import { ThemeService } from "../theme/theme.service";
import { IAuthResponseDto, IAuthUserDto, ILoginRequestDto, IRegisterRequestDto } from "./models/auth-dto";

@Injectable({
  providedIn: "root",
})
export class AuthService {
  readonly #http = inject(HttpClient);
  readonly #document = inject(DOCUMENT);
  readonly #apiConfig = inject(API_CONFIG);
  readonly #languageService = inject(LanguageService);
  readonly #themeService = inject(ThemeService);
  readonly #router = inject(Router);

  #token = signal<string | null>(null);
  token = this.#token.asReadonly();

  #currentUser = signal<IAuthUserDto | null>(null);
  currentUser = this.#currentUser.asReadonly();

  isAuthenticated = computed<boolean>(() => Boolean(this.#token()));

  constructor() {
    this.restoreSession();
  }

  login$(payload: ILoginRequestDto): Observable<IAuthResponseDto> {
    return this.#http
      .post<IAuthResponseDto>(`${this.#apiConfig.apiUrl}/auth/login`, payload)
      .pipe(tap((res) => this.#persistSession(res)));
  }

  register$(payload: IRegisterRequestDto): Observable<IAuthResponseDto> {
    return this.#http
      .post<IAuthResponseDto>(`${this.#apiConfig.apiUrl}/auth/register`, payload)
      .pipe(tap((res) => this.#persistSession(res)));
  }

  restoreSession(): void {
    const storedToken = this.#readStorage(AUTH_TOKEN_STORAGE_KEY);
    if (!storedToken || this.#isTokenExpired(storedToken)) {
      this.clearSession();
      return;
    }

    this.#token.set(storedToken);
    this.#currentUser.set(this.#parseStoredUser(this.#readStorage(AUTH_USER_STORAGE_KEY)));
  }

  clearSession(): void {
    this.#removeStorage(AUTH_TOKEN_STORAGE_KEY);
    this.#removeStorage(AUTH_USER_STORAGE_KEY);
    this.#token.set(null);
    this.#currentUser.set(null);
  }

  logout(): void {
    this.clearSession();
    this.#router.navigate(["/login"]);
  }

  #persistSession(response: IAuthResponseDto): void {
    this.#writeStorage(AUTH_TOKEN_STORAGE_KEY, response.token);
    this.#writeStorage(AUTH_USER_STORAGE_KEY, JSON.stringify(response.user));
    this.#token.set(response.token);
    this.#currentUser.set(response.user);
    this.#languageService.applyAuthenticatedLanguage(response.user.preferredLanguage);
    this.#themeService.hydrateFromProfile(response.user.preferredTheme);
  }

  #isTokenExpired(token: string): boolean {
    const parts = token.split(".");
    if (parts.length !== 3) return false;

    const decoded = this.#decodeBase64Url(parts[1]);
    if (!decoded) return false;

    const payload = this.#parseJson<{ exp?: number }>(decoded);
    if (!payload || typeof payload.exp !== "number") return false;

    return payload.exp * 1000 <= Date.now();
  }

  #decodeBase64Url(segment: string): string | null {
    const atobFn = this.#document.defaultView?.atob;
    if (!atobFn) return null;

    const normalized = segment.replace(/-/g, "+").replace(/_/g, "/");
    const padding = normalized.length % 4 === 0 ? "" : "=".repeat(4 - (normalized.length % 4));

    try {
      return atobFn(normalized + padding);
    } catch {
      return null;
    }
  }

  #parseStoredUser(raw: string | null): IAuthUserDto | null {
    if (!raw) return null;

    return this.#parseJson<IAuthUserDto>(raw);
  }

  #parseJson<T>(raw: string): T | null {
    try {
      return JSON.parse(raw) as T;
    } catch {
      return null;
    }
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

  #removeStorage(key: string): void {
    const storage = this.#document.defaultView?.localStorage;
    if (!storage) return;

    storage.removeItem(key);
  }
}
