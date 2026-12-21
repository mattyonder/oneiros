import { HttpClient, provideHttpClient, withInterceptors } from "@angular/common/http";
import { HttpTestingController, provideHttpClientTesting } from "@angular/common/http/testing";
import { provideZonelessChangeDetection } from "@angular/core";
import { TestBed } from "@angular/core/testing";
import { provideRouter, Router } from "@angular/router";
import { provideTransloco, Translation, TranslocoLoader, TranslocoService } from "@jsverse/transloco";
import { Observable, of } from "rxjs";
import { vi } from "vitest";
import { MessageService } from "../../shared/services/message.service";
import { API_CONFIG } from "../config/api.config";
import { DEFAULT_LANGUAGE, SUPPORTED_LANGUAGES } from "../i18n/supported-language.type";
import { authInterceptor } from "./auth.interceptor";
import { AuthService } from "./auth.service";

class AuthInterceptorTranslocoLoader implements TranslocoLoader {
  getTranslation(): Observable<Translation> {
    return of({
      auth: {
        sessionExpired: "Sua sessão expirou. Entre novamente.",
      },
    });
  }
}

describe("authInterceptor", () => {
  let http: HttpClient;
  let httpMock: HttpTestingController;
  let authService: AuthService;
  let router: Router;
  let messageService: MessageService;

  beforeEach(() => {
    localStorage.clear();

    TestBed.configureTestingModule({
      providers: [
        provideZonelessChangeDetection(),
        provideRouter([]),
        provideHttpClient(withInterceptors([authInterceptor])),
        provideHttpClientTesting(),
        { provide: API_CONFIG, useValue: { apiUrl: "http://localhost:8080/api" } },
        provideTransloco({
          config: {
            availableLangs: [...SUPPORTED_LANGUAGES],
            defaultLang: DEFAULT_LANGUAGE,
            reRenderOnLangChange: true,
          },
          loader: AuthInterceptorTranslocoLoader,
        }),
      ],
    });

    http = TestBed.inject(HttpClient);
    httpMock = TestBed.inject(HttpTestingController);
    authService = TestBed.inject(AuthService);
    router = TestBed.inject(Router);
    messageService = TestBed.inject(MessageService);
    TestBed.inject(TranslocoService).load(DEFAULT_LANGUAGE).subscribe();

    authService.setSessionForTesting("valid-session-token", {
      id: "u1",
      name: "Mateus",
      email: "mateus@oneiros.dev",
      preferredLanguage: "pt-BR",
    });
  });

  afterEach(() => {
    httpMock.verify();
    localStorage.clear();
  });

  it("deve anexar o cabeçalho Authorization Bearer da memória nas requisições protegidas e withCredentials em /auth", () => {
    http.get("http://localhost:8080/api/entries").subscribe();
    const req = httpMock.expectOne("http://localhost:8080/api/entries");
    expect(req.request.headers.get("Authorization")).toBe("Bearer valid-session-token");
    req.flush([]);

    http.post("http://localhost:8080/api/auth/login", {}).subscribe();
    const loginReq = httpMock.expectOne("http://localhost:8080/api/auth/login");
    expect(loginReq.request.headers.has("Authorization")).toBe(false);
    expect(loginReq.request.withCredentials).toBe(true);
    loginReq.flush({});

    http.get("/i18n/pt-BR.json").subscribe();
    const assetReq = httpMock.expectOne("/i18n/pt-BR.json");
    expect(assetReq.request.headers.has("Authorization")).toBe(false);
    assetReq.flush({});
  });

  it("deve deduplicar refresh em múltiplas requisições concorrentes com 401 e repetir ambas com o novo token", () => {
    let entriesResult: unknown;
    let symbolsResult: unknown;

    http.get("http://localhost:8080/api/entries").subscribe((res) => {
      entriesResult = res;
    });
    http.get("http://localhost:8080/api/symbols").subscribe((res) => {
      symbolsResult = res;
    });

    const firstEntriesReq = httpMock.expectOne("http://localhost:8080/api/entries");
    const firstSymbolsReq = httpMock.expectOne("http://localhost:8080/api/symbols");

    firstEntriesReq.flush({ message: "Expired" }, { status: 401, statusText: "Unauthorized" });
    firstSymbolsReq.flush({ message: "Expired" }, { status: 401, statusText: "Unauthorized" });

    const refreshReq = httpMock.expectOne("http://localhost:8080/api/auth/refresh");
    expect(refreshReq.request.method).toBe("POST");
    expect(refreshReq.request.withCredentials).toBe(true);
    refreshReq.flush({
      token: "rotated-fresh-token",
      tokenType: "Bearer",
      expiresIn: 900,
      user: {
        id: "u1",
        name: "Mateus",
        email: "mateus@oneiros.dev",
        preferredLanguage: "pt-BR",
      },
    });

    const retriedEntriesReq = httpMock.expectOne("http://localhost:8080/api/entries");
    const retriedSymbolsReq = httpMock.expectOne("http://localhost:8080/api/symbols");
    expect(retriedEntriesReq.request.headers.get("Authorization")).toBe("Bearer rotated-fresh-token");
    expect(retriedSymbolsReq.request.headers.get("Authorization")).toBe("Bearer rotated-fresh-token");

    retriedEntriesReq.flush(["entry-1"]);
    retriedSymbolsReq.flush(["symbol-1"]);

    expect(entriesResult).toEqual(["entry-1"]);
    expect(symbolsResult).toEqual(["symbol-1"]);
    expect(authService.token()).toBe("rotated-fresh-token");
  });

  it("deve limpar a sessão e redirecionar para login quando o refresh falhar após 401", () => {
    const navigateSpy = vi.spyOn(router, "navigate").mockResolvedValue(true);
    let capturedStatus = 0;

    http.get("http://localhost:8080/api/entries").subscribe({
      error: (error) => {
        capturedStatus = error.status;
      },
    });

    const req = httpMock.expectOne("http://localhost:8080/api/entries");
    req.flush({ message: "Unauthorized" }, { status: 401, statusText: "Unauthorized" });

    const refreshReq = httpMock.expectOne("http://localhost:8080/api/auth/refresh");
    refreshReq.flush({ message: "Invalid refresh" }, { status: 401, statusText: "Unauthorized" });

    expect(capturedStatus).toBe(401);
    expect(authService.isAuthenticated()).toBe(false);
    expect(authService.token()).toBeNull();
    expect(messageService.feedback()?.type).toBe("error");
    expect(navigateSpy).toHaveBeenCalledWith(["/login"]);
  });

  it("não deve tentar refresh nem redirecionar ao receber 401 do endpoint de login", () => {
    const navigateSpy = vi.spyOn(router, "navigate").mockResolvedValue(true);

    http.post("http://localhost:8080/api/auth/login", {}).subscribe({
      error: () => void 0,
    });

    const req = httpMock.expectOne("http://localhost:8080/api/auth/login");
    req.flush({ message: "Invalid credentials" }, { status: 401, statusText: "Unauthorized" });

    httpMock.expectNone("http://localhost:8080/api/auth/refresh");
    expect(navigateSpy).not.toHaveBeenCalled();
  });
});
