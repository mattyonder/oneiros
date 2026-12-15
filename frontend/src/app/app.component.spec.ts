import { provideHttpClient, withInterceptors } from "@angular/common/http";
import { provideHttpClientTesting } from "@angular/common/http/testing";
import { provideZonelessChangeDetection } from "@angular/core";
import { TestBed } from "@angular/core/testing";
import { provideRouter } from "@angular/router";
import { provideTransloco, Translation, TranslocoLoader } from "@jsverse/transloco";
import { Observable, of } from "rxjs";
import { AppComponent } from "./app.component";
import { AuthService } from "./core/auth/auth.service";
import { AUTH_TOKEN_STORAGE_KEY, AUTH_USER_STORAGE_KEY } from "./core/config/api.config";
import { languageInterceptor } from "./core/i18n/language.interceptor";
import { DEFAULT_LANGUAGE, SUPPORTED_LANGUAGES } from "./core/i18n/supported-language.type";

class AppTranslocoLoader implements TranslocoLoader {
  readonly #translations: Record<string, Translation> = {
    "pt-BR": {
      app: {
        name: "Oneiros",
      },
      nav: {
        entries: "Entradas",
        taxonomy: "Taxonomia",
        analytics: "Cartografia",
      },
      auth: {
        login: "Entrar",
        register: "Criar conta",
        logout: "Sair",
      },
      common: {
        close: "Fechar",
      },
      language: {
        ariaLabel: "Selecionar idioma da interface",
        ptBR: "Português",
        enUS: "Inglês",
        shortPt: "PT",
        shortEn: "EN",
      },
    },
    "en-US": {
      app: {
        name: "Oneiros",
      },
      nav: {
        entries: "Entries",
        taxonomy: "Taxonomy",
        analytics: "Cartography",
      },
      auth: {
        login: "Sign in",
        register: "Create account",
        logout: "Sign out",
      },
      common: {
        close: "Close",
      },
      language: {
        ariaLabel: "Select interface language",
        ptBR: "Portuguese",
        enUS: "English",
        shortPt: "PT",
        shortEn: "EN",
      },
    },
  };

  getTranslation(lang: string): Observable<Translation> {
    return of(this.#translations[lang] ?? {});
  }
}

describe("AppComponent", () => {
  beforeEach(async () => {
    localStorage.clear();

    await TestBed.configureTestingModule({
      imports: [AppComponent],
      providers: [
        provideZonelessChangeDetection(),
        provideRouter([]),
        provideHttpClient(withInterceptors([languageInterceptor])),
        provideHttpClientTesting(),
        provideTransloco({
          config: {
            availableLangs: [...SUPPORTED_LANGUAGES],
            defaultLang: DEFAULT_LANGUAGE,
            reRenderOnLangChange: true,
          },
          loader: AppTranslocoLoader,
        }),
      ],
    }).compileComponents();
  });

  afterEach(() => {
    localStorage.clear();
  });

  it("deve criar a aplicação", () => {
    const fixture = TestBed.createComponent(AppComponent);
    const app = fixture.componentInstance;

    expect(app).toBeTruthy();
  });

  it("deve traduzir cabeçalho de autenticação dinamicamente sem recarregar a página", async () => {
    const fixture = TestBed.createComponent(AppComponent);
    await fixture.whenStable();

    const compiled = fixture.nativeElement as HTMLElement;

    expect(compiled.textContent).toContain("Oneiros");
    expect(compiled.textContent).toContain("Entrar");
    expect(compiled.textContent).toContain("Criar conta");

    const englishButton = compiled.querySelectorAll("oneiros-language-selector button")[1] as HTMLButtonElement;
    englishButton.click();
    await fixture.whenStable();

    expect(compiled.textContent).toContain("Sign in");
    expect(compiled.textContent).toContain("Create account");
  });

  it("deve exibir menu de navegação e botão de saída quando autenticado", async () => {
    localStorage.setItem(AUTH_TOKEN_STORAGE_KEY, "session-token");
    localStorage.setItem(
      AUTH_USER_STORAGE_KEY,
      JSON.stringify({ id: "u1", name: "Mateus", email: "mateus@oneiros.dev", preferredLanguage: "pt-BR" })
    );
    TestBed.inject(AuthService).restoreSession();

    const fixture = TestBed.createComponent(AppComponent);
    await fixture.whenStable();

    const compiled = fixture.nativeElement as HTMLElement;
    expect(compiled.querySelector("nav")?.textContent).toContain("Entradas");
    expect(compiled.textContent).toContain("Mateus");
    expect(compiled.textContent).toContain("Sair");
  });
});
