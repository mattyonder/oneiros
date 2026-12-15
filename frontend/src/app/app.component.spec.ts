import { provideHttpClient, withInterceptors } from "@angular/common/http";
import { provideHttpClientTesting } from "@angular/common/http/testing";
import { provideZonelessChangeDetection } from "@angular/core";
import { TestBed } from "@angular/core/testing";
import { provideTransloco, Translation, TranslocoLoader } from "@jsverse/transloco";
import { Observable, of } from "rxjs";
import { AppComponent } from "./app.component";
import { languageInterceptor } from "./core/i18n/language.interceptor";
import { DEFAULT_LANGUAGE, SUPPORTED_LANGUAGES } from "./core/i18n/supported-language.type";

class AppTranslocoLoader implements TranslocoLoader {
  readonly #translations: Record<string, Translation> = {
    "pt-BR": {
      app: {
        name: "Oneiros",
        tagline: "Cartografia pessoal de sonhos, símbolos e reflexões",
        subtitle: "Espelho neutro para registrar relatos descritivos.",
      },
      nav: {
        entries: "Entradas",
        taxonomy: "Taxonomia",
        analytics: "Cartografia",
        profile: "Perfil",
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
        tagline: "Personal cartography of dreams, symbols, and reflections",
        subtitle: "A neutral mirror for recording descriptive narratives.",
      },
      nav: {
        entries: "Entries",
        taxonomy: "Taxonomy",
        analytics: "Cartography",
        profile: "Profile",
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

  it("deve traduzir menus e textos dinamicamente sem recarregar a página", async () => {
    const fixture = TestBed.createComponent(AppComponent);
    await fixture.whenStable();

    const compiled = fixture.nativeElement as HTMLElement;

    expect(compiled.querySelector("h1")?.textContent).toContain("Oneiros");
    expect(compiled.querySelector("nav")?.textContent).toContain("Entradas");
    expect(compiled.textContent).toContain("Cartografia pessoal de sonhos, símbolos e reflexões");

    const englishButton = compiled.querySelectorAll("oneiros-language-selector button")[1] as HTMLButtonElement;
    englishButton.click();
    await fixture.whenStable();

    expect(compiled.querySelector("nav")?.textContent).toContain("Entries");
    expect(compiled.textContent).toContain("Personal cartography of dreams, symbols, and reflections");
  });
});
