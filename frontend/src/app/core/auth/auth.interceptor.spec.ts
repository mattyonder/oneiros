import { HttpClient, provideHttpClient, withInterceptors } from "@angular/common/http";
import { HttpTestingController, provideHttpClientTesting } from "@angular/common/http/testing";
import { provideZonelessChangeDetection } from "@angular/core";
import { TestBed } from "@angular/core/testing";
import { provideRouter, Router } from "@angular/router";
import { provideTransloco, Translation, TranslocoLoader, TranslocoService } from "@jsverse/transloco";
import { Observable, of } from "rxjs";
import { vi } from "vitest";
import { MessageService } from "../../shared/services/message.service";
import { API_CONFIG, AUTH_TOKEN_STORAGE_KEY } from "../config/api.config";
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
    localStorage.setItem(AUTH_TOKEN_STORAGE_KEY, "valid-session-token");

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
  });

  afterEach(() => {
    httpMock.verify();
    localStorage.clear();
  });

  it("deve anexar o cabeçalho Authorization Bearer nas requisições protegidas da API", () => {
    http.get("http://localhost:8080/api/entries").subscribe();

    const req = httpMock.expectOne("http://localhost:8080/api/entries");
    expect(req.request.headers.get("Authorization")).toBe("Bearer valid-session-token");
    req.flush([]);
  });

  it("não deve anexar Authorization em rotas públicas de login ou assets estáticos", () => {
    http.post("http://localhost:8080/api/auth/login", {}).subscribe();
    const loginReq = httpMock.expectOne("http://localhost:8080/api/auth/login");
    expect(loginReq.request.headers.has("Authorization")).toBe(false);
    loginReq.flush({});

    http.get("/i18n/pt-BR.json").subscribe();
    const assetReq = httpMock.expectOne("/i18n/pt-BR.json");
    expect(assetReq.request.headers.has("Authorization")).toBe(false);
    assetReq.flush({});
  });

  it("deve limpar a sessão e redirecionar para login ao receber 401 de rota protegida", () => {
    const navigateSpy = vi.spyOn(router, "navigate").mockResolvedValue(true);
    let capturedStatus = 0;

    http.get("http://localhost:8080/api/entries").subscribe({
      error: (error) => {
        capturedStatus = error.status;
      },
    });

    const req = httpMock.expectOne("http://localhost:8080/api/entries");
    req.flush({ message: "Unauthorized" }, { status: 401, statusText: "Unauthorized" });

    expect(capturedStatus).toBe(401);
    expect(authService.isAuthenticated()).toBe(false);
    expect(localStorage.getItem(AUTH_TOKEN_STORAGE_KEY)).toBeNull();
    expect(messageService.feedback()?.type).toBe("error");
    expect(navigateSpy).toHaveBeenCalledWith(["/login"]);
  });

  it("não deve redirecionar ao receber 401 do endpoint de login", () => {
    const navigateSpy = vi.spyOn(router, "navigate").mockResolvedValue(true);

    http.post("http://localhost:8080/api/auth/login", {}).subscribe({
      error: () => void 0,
    });

    const req = httpMock.expectOne("http://localhost:8080/api/auth/login");
    req.flush({ message: "Invalid credentials" }, { status: 401, statusText: "Unauthorized" });

    expect(navigateSpy).not.toHaveBeenCalled();
  });
});
