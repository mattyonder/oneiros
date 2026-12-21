import { provideHttpClient, withInterceptors } from "@angular/common/http";
import { HttpTestingController, provideHttpClientTesting } from "@angular/common/http/testing";
import { provideZonelessChangeDetection } from "@angular/core";
import { TestBed } from "@angular/core/testing";
import { provideTransloco, Translation, TranslocoLoader } from "@jsverse/transloco";
import { Observable, of } from "rxjs";
import { AuthSessionStore } from "../../../core/auth/auth-session.store";
import { API_CONFIG } from "../../../core/config/api.config";
import { languageInterceptor } from "../../../core/i18n/language.interceptor";
import { DEFAULT_LANGUAGE, SUPPORTED_LANGUAGES } from "../../../core/i18n/supported-language.type";
import { LanguageSelectorComponent } from "./language-selector.component";

class SelectorTranslocoLoader implements TranslocoLoader {
  readonly #translations: Record<string, Translation> = {
    "pt-BR": {
      language: {
        ariaLabel: "Selecionar idioma da interface",
        ptBR: "Português",
        enUS: "Inglês",
        shortPt: "PT",
        shortEn: "EN",
        syncError: "Não foi possível sincronizar o idioma preferido com sua conta.",
      },
    },
    "en-US": {
      language: {
        ariaLabel: "Select interface language",
        ptBR: "Portuguese",
        enUS: "English",
        shortPt: "PT",
        shortEn: "EN",
        syncError: "Could not sync your preferred language with your account.",
      },
    },
  };

  getTranslation(lang: string): Observable<Translation> {
    return of(this.#translations[lang] ?? {});
  }
}

describe("LanguageSelectorComponent", () => {
  let httpMock: HttpTestingController;

  beforeEach(async () => {
    localStorage.clear();

    await TestBed.configureTestingModule({
      imports: [LanguageSelectorComponent],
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
          loader: SelectorTranslocoLoader,
        }),
      ],
    }).compileComponents();

    httpMock = TestBed.inject(HttpTestingController);
  });

  afterEach(() => {
    httpMock.verify();
    localStorage.clear();
  });

  it("deve alternar o idioma dinamicamente na interface ao clicar em EN", async () => {
    const fixture = TestBed.createComponent(LanguageSelectorComponent);
    await fixture.whenStable();

    const element = fixture.nativeElement as HTMLElement;
    const buttons = element.querySelectorAll("button");

    expect(buttons.length).toBe(2);
    expect(buttons[0].getAttribute("aria-pressed")).toBe("true");
    expect(element.querySelector("[role='group']")?.getAttribute("aria-label")).toBe("Selecionar idioma da interface");

    buttons[1].click();
    await fixture.whenStable();

    expect(buttons[1].getAttribute("aria-pressed")).toBe("true");
    expect(element.querySelector("[role='group']")?.getAttribute("aria-label")).toBe("Select interface language");
  });

  it("deve exibir mensagem de erro traduzida caso a sincronização com o backend falhe", async () => {
    TestBed.inject(AuthSessionStore).setSession("jwt-token-abc", null);

    const fixture = TestBed.createComponent(LanguageSelectorComponent);
    await fixture.whenStable();

    const element = fixture.nativeElement as HTMLElement;
    const englishButton = element.querySelectorAll("button")[1];

    englishButton.click();

    const req = httpMock.expectOne("http://localhost:8080/api/users/me");
    req.flush({ message: "error" }, { status: 500, statusText: "Server Error" });

    await fixture.whenStable();

    expect(element.querySelector("[role='alert']")?.textContent).toContain(
      "Could not sync your preferred language with your account."
    );
  });
});
