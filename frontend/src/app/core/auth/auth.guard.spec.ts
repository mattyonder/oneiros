import { provideHttpClient } from "@angular/common/http";
import { provideHttpClientTesting } from "@angular/common/http/testing";
import { provideZonelessChangeDetection } from "@angular/core";
import { TestBed } from "@angular/core/testing";
import { ActivatedRouteSnapshot, provideRouter, Router, RouterStateSnapshot, UrlTree } from "@angular/router";
import { provideTransloco, Translation, TranslocoLoader } from "@jsverse/transloco";
import { Observable, of } from "rxjs";
import { AUTH_TOKEN_STORAGE_KEY } from "../config/api.config";
import { DEFAULT_LANGUAGE, SUPPORTED_LANGUAGES } from "../i18n/supported-language.type";
import { authGuard, guestGuard } from "./auth.guard";
import { AuthService } from "./auth.service";

class EmptyTranslocoLoader implements TranslocoLoader {
  getTranslation(): Observable<Translation> {
    return of({});
  }
}

describe("authGuard e guestGuard", () => {
  let router: Router;
  let authService: AuthService;

  beforeEach(() => {
    localStorage.clear();

    TestBed.configureTestingModule({
      providers: [
        provideZonelessChangeDetection(),
        provideRouter([]),
        provideHttpClient(),
        provideHttpClientTesting(),
        provideTransloco({
          config: {
            availableLangs: [...SUPPORTED_LANGUAGES],
            defaultLang: DEFAULT_LANGUAGE,
          },
          loader: EmptyTranslocoLoader,
        }),
      ],
    });

    router = TestBed.inject(Router);
    authService = TestBed.inject(AuthService);
  });

  afterEach(() => {
    localStorage.clear();
  });

  it("deve redirecionar para /login com redirectTo quando usuário não estiver autenticado", () => {
    const state = { url: "/entries" } as RouterStateSnapshot;

    const result = TestBed.runInInjectionContext(() => authGuard({} as ActivatedRouteSnapshot, state));

    expect(result instanceof UrlTree).toBe(true);
    expect(router.serializeUrl(result as UrlTree)).toBe("/login?redirectTo=%2Fentries");
  });

  it("deve permitir acesso à rota protegida quando usuário estiver autenticado", () => {
    localStorage.setItem(AUTH_TOKEN_STORAGE_KEY, "session-token");
    authService.restoreSession();

    const state = { url: "/entries" } as RouterStateSnapshot;
    const result = TestBed.runInInjectionContext(() => authGuard({} as ActivatedRouteSnapshot, state));

    expect(result).toBe(true);
  });

  it("deve redirecionar usuário já autenticado ao acessar rotas de visitante", () => {
    localStorage.setItem(AUTH_TOKEN_STORAGE_KEY, "session-token");
    authService.restoreSession();

    const state = { url: "/login" } as RouterStateSnapshot;
    const result = TestBed.runInInjectionContext(() => guestGuard({} as ActivatedRouteSnapshot, state));

    expect(result instanceof UrlTree).toBe(true);
    expect(router.serializeUrl(result as UrlTree)).toBe("/entries");
  });
});
