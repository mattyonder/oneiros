import { provideHttpClient } from "@angular/common/http";
import { HttpTestingController, provideHttpClientTesting } from "@angular/common/http/testing";
import { provideZonelessChangeDetection } from "@angular/core";
import { TestBed } from "@angular/core/testing";
import { provideRouter, Router } from "@angular/router";
import { provideTransloco, Translation, TranslocoLoader } from "@jsverse/transloco";
import { Observable, of } from "rxjs";
import { vi } from "vitest";
import { API_CONFIG, AUTH_TOKEN_STORAGE_KEY, AUTH_USER_STORAGE_KEY } from "../config/api.config";
import { LanguageService } from "../i18n/language.service";
import { DEFAULT_LANGUAGE, SUPPORTED_LANGUAGES } from "../i18n/supported-language.type";
import { AuthService } from "./auth.service";
import { IAuthResponseDto } from "./models/auth-dto";

class EmptyTranslocoLoader implements TranslocoLoader {
  getTranslation(): Observable<Translation> {
    return of({});
  }
}

function criarJwtComExpiracao(expSegundos: number): string {
  const header = btoa(JSON.stringify({ alg: "HS256", typ: "JWT" }));
  const payload = btoa(JSON.stringify({ sub: "user-1", exp: expSegundos }));

  return `${header}.${payload}.signature`;
}

describe("AuthService", () => {
  let service: AuthService;
  let httpMock: HttpTestingController;
  let languageService: LanguageService;
  let router: Router;

  beforeEach(() => {
    localStorage.clear();

    TestBed.configureTestingModule({
      providers: [
        provideZonelessChangeDetection(),
        provideRouter([]),
        provideHttpClient(),
        provideHttpClientTesting(),
        { provide: API_CONFIG, useValue: { apiUrl: "http://localhost:8080/api" } },
        provideTransloco({
          config: {
            availableLangs: [...SUPPORTED_LANGUAGES],
            defaultLang: DEFAULT_LANGUAGE,
            reRenderOnLangChange: true,
          },
          loader: EmptyTranslocoLoader,
        }),
      ],
    });

    service = TestBed.inject(AuthService);
    httpMock = TestBed.inject(HttpTestingController);
    languageService = TestBed.inject(LanguageService);
    router = TestBed.inject(Router);
  });

  afterEach(() => {
    httpMock.verify();
    localStorage.clear();
  });

  it("deve autenticar via POST /api/auth/login, persistir token em localStorage e sincronizar idioma", () => {
    const authResponse: IAuthResponseDto = {
      token: criarJwtComExpiracao(Math.floor(Date.now() / 1000) + 3600),
      tokenType: "Bearer",
      expiresIn: 3600,
      user: {
        id: "user-1",
        name: "Mateus",
        email: "mateus@oneiros.dev",
        preferredLanguage: "en-US",
      },
    };

    let received: IAuthResponseDto | null = null;
    service.login$({ email: "mateus@oneiros.dev", password: "Password1" }).subscribe((res) => {
      received = res;
    });

    const req = httpMock.expectOne("http://localhost:8080/api/auth/login");
    expect(req.request.method).toBe("POST");
    expect(req.request.body).toEqual({ email: "mateus@oneiros.dev", password: "Password1" });
    req.flush(authResponse);

    expect(received).toEqual(authResponse);
    expect(service.isAuthenticated()).toBe(true);
    expect(service.token()).toBe(authResponse.token);
    expect(service.currentUser()?.email).toBe("mateus@oneiros.dev");
    expect(localStorage.getItem(AUTH_TOKEN_STORAGE_KEY)).toBe(authResponse.token);
    expect(languageService.currentLanguage()).toBe("en-US");
  });

  it("deve cadastrar via POST /api/auth/register e iniciar a sessão", () => {
    const authResponse: IAuthResponseDto = {
      token: criarJwtComExpiracao(Math.floor(Date.now() / 1000) + 3600),
      tokenType: "Bearer",
      expiresIn: 3600,
      user: {
        id: "user-2",
        name: "Ana",
        email: "ana@oneiros.dev",
        preferredLanguage: "pt-BR",
      },
    };

    service
      .register$({
        name: "Ana",
        email: "ana@oneiros.dev",
        password: "Password1",
        preferredLanguage: "pt-BR",
      })
      .subscribe();

    const req = httpMock.expectOne("http://localhost:8080/api/auth/register");
    expect(req.request.method).toBe("POST");
    req.flush(authResponse);

    expect(service.isAuthenticated()).toBe(true);
    expect(service.currentUser()?.name).toBe("Ana");
    expect(localStorage.getItem(AUTH_TOKEN_STORAGE_KEY)).toBe(authResponse.token);
  });

  it("deve descartar token JWT expirado ao restaurar sessão", () => {
    const expiredToken = criarJwtComExpiracao(Math.floor(Date.now() / 1000) - 60);
    localStorage.setItem(AUTH_TOKEN_STORAGE_KEY, expiredToken);
    localStorage.setItem(
      AUTH_USER_STORAGE_KEY,
      JSON.stringify({ id: "u1", name: "Mateus", email: "m@oneiros.dev", preferredLanguage: "pt-BR" })
    );

    service.restoreSession();

    expect(service.isAuthenticated()).toBe(false);
    expect(service.token()).toBeNull();
    expect(service.currentUser()).toBeNull();
    expect(localStorage.getItem(AUTH_TOKEN_STORAGE_KEY)).toBeNull();
  });

  it("deve limpar sessão e redirecionar para login ao executar logout", () => {
    const navigateSpy = vi.spyOn(router, "navigate").mockResolvedValue(true);
    localStorage.setItem(AUTH_TOKEN_STORAGE_KEY, criarJwtComExpiracao(Math.floor(Date.now() / 1000) + 3600));
    service.restoreSession();

    service.logout();

    expect(service.isAuthenticated()).toBe(false);
    expect(localStorage.getItem(AUTH_TOKEN_STORAGE_KEY)).toBeNull();
    expect(navigateSpy).toHaveBeenCalledWith(["/login"]);
  });
});
