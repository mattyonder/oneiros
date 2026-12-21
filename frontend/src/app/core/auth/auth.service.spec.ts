import { provideHttpClient } from "@angular/common/http";
import { HttpTestingController, provideHttpClientTesting } from "@angular/common/http/testing";
import { provideZonelessChangeDetection } from "@angular/core";
import { TestBed } from "@angular/core/testing";
import { provideRouter, Router } from "@angular/router";
import { provideTransloco, Translation, TranslocoLoader } from "@jsverse/transloco";
import { Observable, of } from "rxjs";
import { vi } from "vitest";
import { API_CONFIG } from "../config/api.config";
import { LanguageService } from "../i18n/language.service";
import { DEFAULT_LANGUAGE, SUPPORTED_LANGUAGES } from "../i18n/supported-language.type";
import { ThemeService } from "../theme/theme.service";
import { AuthService } from "./auth.service";
import { IAuthResponseDto } from "./models/auth-dto";

class EmptyTranslocoLoader implements TranslocoLoader {
  getTranslation(): Observable<Translation> {
    return of({});
  }
}

describe("AuthService", () => {
  let service: AuthService;
  let httpMock: HttpTestingController;
  let languageService: LanguageService;
  let themeService: ThemeService;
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
    themeService = TestBed.inject(ThemeService);
    router = TestBed.inject(Router);
  });

  afterEach(() => {
    httpMock.verify();
    localStorage.clear();
  });

  it("deve autenticar via POST /api/auth/login mantendo access token apenas em memória e enviando credenciais", () => {
    const authResponse: IAuthResponseDto = {
      token: "in-memory-access-token",
      refreshToken: "raw-refresh-token",
      tokenType: "Bearer",
      expiresIn: 900,
      user: {
        id: "user-1",
        name: "Mateus",
        email: "mateus@oneiros.dev",
        preferredLanguage: "en-US",
        preferredTheme: "PERGAMINHO",
      },
    };

    let received: IAuthResponseDto | null = null;
    service.login$({ email: "mateus@oneiros.dev", password: "Password1" }).subscribe((res) => {
      received = res;
    });

    const req = httpMock.expectOne("http://localhost:8080/api/auth/login");
    expect(req.request.method).toBe("POST");
    expect(req.request.withCredentials).toBe(true);
    req.flush(authResponse);

    expect(received).toEqual(authResponse);
    expect(service.isAuthenticated()).toBe(true);
    expect(service.token()).toBe("in-memory-access-token");
    expect(service.currentUser()?.email).toBe("mateus@oneiros.dev");
    expect(localStorage.getItem("oneiros.auth.token")).toBeNull();
    expect(languageService.currentLanguage()).toBe("en-US");
    expect(themeService.preference()).toBe("PERGAMINHO");
  });

  it("deve restaurar sessão silenciosamente no bootstrap via refresh e hidratar perfil e tema", () => {
    let completed = false;
    service.bootstrapSession$().subscribe(() => {
      completed = true;
    });

    const refreshReq = httpMock.expectOne("http://localhost:8080/api/auth/refresh");
    expect(refreshReq.request.method).toBe("POST");
    expect(refreshReq.request.withCredentials).toBe(true);
    refreshReq.flush({
      token: "bootstrapped-token",
      tokenType: "Bearer",
      expiresIn: 900,
      user: {
        id: "user-1",
        name: "Mateus",
        email: "mateus@oneiros.dev",
        preferredLanguage: "pt-BR",
        preferredTheme: "NOCTURNE",
      },
    });

    const profileReq = httpMock.expectOne("http://localhost:8080/api/users/me");
    expect(profileReq.request.method).toBe("GET");
    expect(profileReq.request.headers.get("Authorization")).toBe("Bearer bootstrapped-token");
    profileReq.flush({
      id: "user-1",
      name: "Mateus Silva",
      email: "mateus@oneiros.dev",
      preferredLanguage: "en-US",
      preferredTheme: "LIMINAR",
      createdAt: "2026-12-21T00:00:00Z",
      updatedAt: "2026-12-21T00:00:00Z",
    });

    expect(completed).toBe(true);
    expect(service.isAuthenticated()).toBe(true);
    expect(service.token()).toBe("bootstrapped-token");
    expect(service.currentUser()?.name).toBe("Mateus Silva");
    expect(themeService.preference()).toBe("LIMINAR");
    expect(localStorage.getItem("oneiros.auth.token")).toBeNull();
  });

  it("deve resolver bootstrap silenciosamente sem erro quando refresh falhar com 401", () => {
    let completed = false;
    service.bootstrapSession$().subscribe(() => {
      completed = true;
    });

    const refreshReq = httpMock.expectOne("http://localhost:8080/api/auth/refresh");
    refreshReq.flush({ message: "Unauthorized" }, { status: 401, statusText: "Unauthorized" });

    expect(completed).toBe(true);
    expect(service.isAuthenticated()).toBe(false);
    expect(service.token()).toBeNull();
  });

  it("deve acionar POST /api/auth/logout e POST /api/auth/logout-all limpando sessão e redirecionando", () => {
    const navigateSpy = vi.spyOn(router, "navigate").mockResolvedValue(true);
    service.setSessionForTesting("active-token", {
      id: "user-1",
      name: "Mateus",
      email: "mateus@oneiros.dev",
      preferredLanguage: "pt-BR",
    });

    service.logout();

    const logoutReq = httpMock.expectOne("http://localhost:8080/api/auth/logout");
    expect(logoutReq.request.method).toBe("POST");
    expect(logoutReq.request.withCredentials).toBe(true);
    logoutReq.flush(null);

    expect(service.isAuthenticated()).toBe(false);
    expect(service.token()).toBeNull();
    expect(navigateSpy).toHaveBeenCalledWith(["/login"]);

    service.setSessionForTesting("active-token-2", {
      id: "user-1",
      name: "Mateus",
      email: "mateus@oneiros.dev",
      preferredLanguage: "pt-BR",
    });

    service.logoutAll$().subscribe();
    const logoutAllReq = httpMock.expectOne("http://localhost:8080/api/auth/logout-all");
    expect(logoutAllReq.request.method).toBe("POST");
    expect(logoutAllReq.request.withCredentials).toBe(true);
    logoutAllReq.flush(null);

    expect(service.isAuthenticated()).toBe(false);
  });
});
