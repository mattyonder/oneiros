import { computed, DestroyRef, DOCUMENT, inject, Injectable, signal } from "@angular/core";
import { catchError, EMPTY, finalize, map, Observable, of, tap } from "rxjs";
import { AuthSessionStore } from "../auth/auth-session.store";
import { THEME_STORAGE_KEY } from "../config/api.config";
import { PreferenceStorageService } from "../storage/preference-storage.service";
import { UserProfileService } from "../user/user-profile.service";
import {
  DEFAULT_THEME_PREFERENCE,
  isThemePreference,
  ResolvedTheme,
  resolveThemePreference,
  THEME_META_COLORS,
  ThemePreference,
} from "./theme.type";

const CIRCADIAN_CHECK_INTERVAL_MS = 60_000;

@Injectable({
  providedIn: "root",
})
export class ThemeService {
  readonly #document = inject(DOCUMENT);
  readonly #storage = inject(PreferenceStorageService);
  readonly #sessionStore = inject(AuthSessionStore);
  readonly #userProfileService = inject(UserProfileService);
  readonly #destroyRef = inject(DestroyRef);

  #preference = signal<ThemePreference>(DEFAULT_THEME_PREFERENCE);
  preference = this.#preference.asReadonly();

  #clockDate = signal<Date>(new Date());

  #temporaryOverride = signal<ResolvedTheme | null>(null);
  temporaryOverride = this.#temporaryOverride.asReadonly();

  isAuto = computed<boolean>(() => this.#preference() === "AUTO");

  resolvedTheme = computed<ResolvedTheme>(
    () => this.#temporaryOverride() ?? resolveThemePreference(this.#preference(), this.#clockDate())
  );

  #syncing = signal<boolean>(false);
  syncing = this.#syncing.asReadonly();

  #clockTimerId: ReturnType<typeof setInterval> | null = null;

  constructor() {
    this.#destroyRef.onDestroy(() => this.#stopCircadianClock());
  }

  init$(): Observable<void> {
    const initialPreference = this.#resolveInitialPreference();
    this.#preference.set(initialPreference);
    this.#applyToDocument(this.resolvedTheme());
    this.#scheduleTransitionActivation();
    this.#startCircadianClock();

    const token = this.#sessionStore.accessToken();
    if (!token) return of(void 0);

    return this.syncFromAuthenticatedProfile$();
  }

  setPreference$(preference: ThemePreference): Observable<void> {
    if (!isThemePreference(preference)) return EMPTY;

    this.#applyPreference(preference);

    const token = this.#sessionStore.accessToken();
    if (!token) return of(void 0);

    this.#syncing.set(true);

    return this.#userProfileService.updateProfile$({ preferredTheme: preference }, token).pipe(
      map(() => void 0),
      finalize(() => this.#syncing.set(false))
    );
  }

  hydrateFromProfile(preferredTheme: string | null | undefined): void {
    if (!isThemePreference(preferredTheme)) return;

    this.#applyPreference(preferredTheme);
  }

  syncFromAuthenticatedProfile$(): Observable<void> {
    const token = this.#sessionStore.accessToken();
    if (!token) return of(void 0);

    return this.#userProfileService.getProfile$(token).pipe(
      tap((profile) => this.hydrateFromProfile(profile.preferredTheme)),
      map(() => void 0),
      catchError(() => of(void 0))
    );
  }

  refreshCircadianClock(now: Date = new Date()): void {
    this.#clockDate.set(now);
    this.#applyToDocument(this.resolvedTheme());
  }

  setTemporaryTheme(theme: ResolvedTheme | null): void {
    this.#temporaryOverride.set(theme);
    this.#applyToDocument(this.resolvedTheme());
  }

  clearTemporaryTheme(): void {
    if (this.#temporaryOverride() === null) return;

    this.#temporaryOverride.set(null);
    this.#applyToDocument(this.resolvedTheme());
  }

  #resolveInitialPreference(): ThemePreference {
    const stored = this.#storage.get(THEME_STORAGE_KEY);
    if (isThemePreference(stored)) return stored;

    return DEFAULT_THEME_PREFERENCE;
  }

  #applyPreference(preference: ThemePreference): void {
    this.#preference.set(preference);
    this.#storage.set(THEME_STORAGE_KEY, preference);
    this.#applyToDocument(this.resolvedTheme());
  }

  #applyToDocument(resolvedTheme: ResolvedTheme): void {
    this.#document.documentElement.setAttribute("data-theme", resolvedTheme);
    const metaThemeColor = this.#document.querySelector('meta[name="theme-color"]');
    if (metaThemeColor) {
      metaThemeColor.setAttribute("content", THEME_META_COLORS[resolvedTheme]);
    }
  }

  #scheduleTransitionActivation(): void {
    const win = this.#document.defaultView;
    const enableTransitions = (): void => {
      this.#document.documentElement.setAttribute("data-theme-ready", "true");
    };

    if (win && typeof win.requestAnimationFrame === "function") {
      win.requestAnimationFrame(() => enableTransitions());
      return;
    }

    queueMicrotask(enableTransitions);
  }

  #startCircadianClock(): void {
    if (this.#clockTimerId !== null) return;

    const win = this.#document.defaultView;
    if (!win) return;

    this.#clockTimerId = win.setInterval(() => {
      if (this.isAuto()) {
        this.refreshCircadianClock(new Date());
      }
    }, CIRCADIAN_CHECK_INTERVAL_MS);
  }

  #stopCircadianClock(): void {
    if (this.#clockTimerId === null) return;

    const win = this.#document.defaultView;
    if (win) {
      win.clearInterval(this.#clockTimerId);
    }
    this.#clockTimerId = null;
  }
}
