import { HttpClient } from "@angular/common/http";
import { inject, Injectable } from "@angular/core";
import { Router } from "@angular/router";
import { catchError, finalize, map, Observable, of, shareReplay, switchMap, tap, throwError } from "rxjs";
import { API_CONFIG } from "../config/api.config";
import { LanguageService } from "../i18n/language.service";
import { ThemeService } from "../theme/theme.service";
import { IUserProfileDto } from "../user/models/user-profile-dto";
import { UserProfileService } from "../user/user-profile.service";
import { AuthSessionStore } from "./auth-session.store";
import {
  IAuthResponseDto,
  IAuthUserDto,
  ILoginRequestDto,
  IRefreshTokenRequestDto,
  IRegisterRequestDto,
} from "./models/auth-dto";
import { SESSION_STORAGE_ADAPTER, WebSessionStorageAdapter } from "./session-storage.adapter";

@Injectable({
  providedIn: "root",
})
export class AuthService {
  readonly #http = inject(HttpClient);
  readonly #apiConfig = inject(API_CONFIG);
  readonly #sessionStore = inject(AuthSessionStore);
  readonly #languageService = inject(LanguageService);
  readonly #themeService = inject(ThemeService);
  readonly #userProfileService = inject(UserProfileService);
  readonly #router = inject(Router);
  readonly #injectedSessionStorage = inject(SESSION_STORAGE_ADAPTER, { optional: true });
  readonly #defaultSessionStorage = inject(WebSessionStorageAdapter);
  readonly #sessionStorage = this.#injectedSessionStorage ?? this.#defaultSessionStorage;

  #refreshInFlight$: Observable<string> | null = null;

  token = this.#sessionStore.accessToken;
  currentUser = this.#sessionStore.currentUser;
  isAuthenticated = this.#sessionStore.isAuthenticated;

  login$(payload: ILoginRequestDto): Observable<IAuthResponseDto> {
    return this.#http
      .post<IAuthResponseDto>(`${this.#apiConfig.apiUrl}/auth/login`, payload, { withCredentials: true })
      .pipe(tap((res) => this.#applySession(res)));
  }

  register$(payload: IRegisterRequestDto): Observable<IAuthResponseDto> {
    return this.#http
      .post<IAuthResponseDto>(`${this.#apiConfig.apiUrl}/auth/register`, payload, { withCredentials: true })
      .pipe(tap((res) => this.#applySession(res)));
  }

  bootstrapSession$(): Observable<void> {
    return this.refreshSession$().pipe(
      switchMap((token) =>
        this.#userProfileService.getProfile$(token).pipe(
          tap((profile) => this.syncFromProfile(profile)),
          map(() => void 0),
          catchError(() => of(void 0))
        )
      ),
      catchError(() => {
        this.clearSession();

        return of(void 0);
      })
    );
  }

  refreshSession$(): Observable<string> {
    if (this.#refreshInFlight$) return this.#refreshInFlight$;

    const storedRefreshToken = this.#sessionStorage.getRefreshToken();
    const body: IRefreshTokenRequestDto = storedRefreshToken ? { refreshToken: storedRefreshToken } : {};

    this.#refreshInFlight$ = this.#http
      .post<IAuthResponseDto>(`${this.#apiConfig.apiUrl}/auth/refresh`, body, { withCredentials: true })
      .pipe(
        tap((res) => this.#applySession(res)),
        map((res) => res.token),
        catchError((error) => {
          this.clearSession();

          return throwError(() => error);
        }),
        finalize(() => {
          this.#refreshInFlight$ = null;
        }),
        shareReplay(1)
      );

    return this.#refreshInFlight$;
  }

  syncFromProfile(profile: IUserProfileDto): void {
    const user: IAuthUserDto = {
      id: profile.id,
      name: profile.name,
      email: profile.email,
      preferredLanguage: profile.preferredLanguage,
      preferredTheme: profile.preferredTheme,
    };
    this.#sessionStore.setUser(user);
    this.#languageService.applyAuthenticatedLanguage(profile.preferredLanguage);
    this.#themeService.hydrateFromProfile(profile.preferredTheme);
  }

  setSessionForTesting(token: string, user: IAuthUserDto | null): void {
    this.#sessionStore.setSession(token, user);
  }

  clearSession(): void {
    this.#sessionStorage.clear();
    this.#sessionStore.clear();
  }

  logout$(): Observable<void> {
    const storedRefreshToken = this.#sessionStorage.getRefreshToken();
    const body: IRefreshTokenRequestDto = storedRefreshToken ? { refreshToken: storedRefreshToken } : {};

    return this.#http.post<void>(`${this.#apiConfig.apiUrl}/auth/logout`, body, { withCredentials: true }).pipe(
      catchError(() => of(void 0)),
      tap(() => {
        this.clearSession();
        this.#router.navigate(["/login"]);
      })
    );
  }

  logout(): void {
    this.logout$().subscribe();
  }

  logoutAll$(): Observable<void> {
    return this.#http.post<void>(`${this.#apiConfig.apiUrl}/auth/logout-all`, {}, { withCredentials: true }).pipe(
      tap(() => {
        this.clearSession();
        this.#router.navigate(["/login"]);
      })
    );
  }

  #applySession(response: IAuthResponseDto): void {
    this.#sessionStore.setSession(response.token, response.user);
    if (response.refreshToken) {
      this.#sessionStorage.setRefreshToken(response.refreshToken);
    }
    this.#languageService.applyAuthenticatedLanguage(response.user.preferredLanguage);
    this.#themeService.hydrateFromProfile(response.user.preferredTheme);
  }
}
