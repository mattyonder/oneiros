import { provideHttpClient, withInterceptors } from "@angular/common/http";
import { HttpTestingController, provideHttpClientTesting } from "@angular/common/http/testing";
import { DOCUMENT, provideZonelessChangeDetection } from "@angular/core";
import { TestBed } from "@angular/core/testing";
import { provideTransloco, Translation, TranslocoLoader, TranslocoService } from "@jsverse/transloco";
import { Observable, of } from "rxjs";
import { AuthSessionStore } from "../auth/auth-session.store";
import { API_CONFIG, LANGUAGE_STORAGE_KEY } from "../config/api.config";
import { languageInterceptor } from "./language.interceptor";
import { LanguageService } from "./language.service";
import { DEFAULT_LANGUAGE, SUPPORTED_LANGUAGES } from "./supported-language.type";

class InMemoryTranslocoLoader implements TranslocoLoader {
  readonly #translations: Record<string, Translation> = {
    "pt-BR": { app: { name: "Oneiros" } },
    "en-US": { app: { name: "Oneiros" } },
  };

  getTranslation(lang: string): Observable<Translation> {
    return of(this.#translations[lang] ?? {});
  }
}

describe("LanguageService", () => {
  let service: LanguageService;
  let httpMock: HttpTestingController;
  let transloco: TranslocoService;
  let doc: Document;

  beforeEach(() => {
    localStorage.clear();

    TestBed.configureTestingModule({
      providers: [
        provideZonelessChangeDetection(),
        provideHttpClient(withInterceptors([languageInterceptor])),
        provideHttpClientTesting(),
        { provide: API_CONFIG, useValue: { apiUrl: "http://localhost:8080/api" } },
        provideTransloco({
          config: {
            availableLangs: [...SUPPORTED_LANGUAGES],
            defaultLang: DEFAULT_LANGUAGE,
            reRenderOnLangChange: true,
          },
          loader: InMemoryTranslocoLoader,
        }),
      ],
    });

    service = TestBed.inject(LanguageService);
    httpMock = TestBed.inject(HttpTestingController);
    transloco = TestBed.inject(TranslocoService);
    doc = TestBed.inject(DOCUMENT);
  });

  afterEach(() => {
    httpMock.verify();
    localStorage.clear();
  });

  it("deve restaurar o idioma salvo no localStorage ao inicializar", () => {
    localStorage.setItem(LANGUAGE_STORAGE_KEY, "en-US");

    service.init$().subscribe();

    expect(service.currentLanguage()).toBe("en-US");
    expect(transloco.getActiveLang()).toBe("en-US");
    expect(doc.documentElement.lang).toBe("en-US");
  });

  it("deve persistir a troca de idioma sem chamar a API quando não houver usuário autenticado", () => {
    let completed = false;

    service.changeLanguage$("en-US").subscribe({
      next: () => {
        completed = true;
      },
    });

    expect(completed).toBe(true);
    expect(service.currentLanguage()).toBe("en-US");
    expect(transloco.getActiveLang()).toBe("en-US");
    expect(localStorage.getItem(LANGUAGE_STORAGE_KEY)).toBe("en-US");
    expect(doc.documentElement.lang).toBe("en-US");
    httpMock.expectNone("http://localhost:8080/api/users/me");
  });

  it("deve sincronizar o idioma preferido via PATCH /api/users/me quando houver token JWT", () => {
    TestBed.inject(AuthSessionStore).setSession("jwt-token-123", null);
    let completed = false;

    service.changeLanguage$("en-US").subscribe({
      next: () => {
        completed = true;
      },
    });

    expect(service.syncing()).toBe(true);

    const req = httpMock.expectOne("http://localhost:8080/api/users/me");
    expect(req.request.method).toBe("PATCH");
    expect(req.request.body).toEqual({ preferredLanguage: "en-US" });
    expect(req.request.headers.get("Authorization")).toBe("Bearer jwt-token-123");
    expect(req.request.headers.get("Accept-Language")).toBe("en-US");

    req.flush({ preferredLanguage: "en-US" });

    expect(completed).toBe(true);
    expect(service.syncing()).toBe(false);
    expect(localStorage.getItem(LANGUAGE_STORAGE_KEY)).toBe("en-US");
  });

  it("deve aplicar o idioma do perfil autenticado sem disparar requisição PATCH", () => {
    TestBed.inject(AuthSessionStore).setSession("jwt-token-123", null);

    service.applyAuthenticatedLanguage("en-US");

    expect(service.currentLanguage()).toBe("en-US");
    expect(transloco.getActiveLang()).toBe("en-US");
    expect(localStorage.getItem(LANGUAGE_STORAGE_KEY)).toBe("en-US");
    httpMock.expectNone("http://localhost:8080/api/users/me");
  });
});
