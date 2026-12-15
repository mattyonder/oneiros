import { HttpClient, provideHttpClient, withInterceptors } from "@angular/common/http";
import { HttpTestingController, provideHttpClientTesting } from "@angular/common/http/testing";
import { provideZonelessChangeDetection } from "@angular/core";
import { TestBed } from "@angular/core/testing";
import { provideTransloco, Translation, TranslocoLoader } from "@jsverse/transloco";
import { Observable, of } from "rxjs";
import { languageInterceptor } from "./language.interceptor";
import { LanguageService } from "./language.service";
import { DEFAULT_LANGUAGE, SUPPORTED_LANGUAGES } from "./supported-language.type";

class EmptyTranslocoLoader implements TranslocoLoader {
  getTranslation(): Observable<Translation> {
    return of({});
  }
}

describe("languageInterceptor", () => {
  let http: HttpClient;
  let httpMock: HttpTestingController;
  let languageService: LanguageService;

  beforeEach(() => {
    localStorage.clear();

    TestBed.configureTestingModule({
      providers: [
        provideZonelessChangeDetection(),
        provideHttpClient(withInterceptors([languageInterceptor])),
        provideHttpClientTesting(),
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

    http = TestBed.inject(HttpClient);
    httpMock = TestBed.inject(HttpTestingController);
    languageService = TestBed.inject(LanguageService);
  });

  afterEach(() => {
    httpMock.verify();
    localStorage.clear();
  });

  it("deve enviar o cabeçalho Accept-Language correspondente ao idioma ativo", () => {
    http.get("/api/entries").subscribe();
    const firstReq = httpMock.expectOne("/api/entries");
    expect(firstReq.request.headers.get("Accept-Language")).toBe("pt-BR");
    firstReq.flush({});

    languageService.changeLanguage$("en-US").subscribe();

    http.get("/api/entries").subscribe();
    const secondReq = httpMock.expectOne("/api/entries");
    expect(secondReq.request.headers.get("Accept-Language")).toBe("en-US");
    secondReq.flush({});
  });
});
