import { provideHttpClient } from "@angular/common/http";
import { HttpTestingController, provideHttpClientTesting } from "@angular/common/http/testing";
import { provideZonelessChangeDetection } from "@angular/core";
import { TestBed } from "@angular/core/testing";
import { provideRouter } from "@angular/router";
import { provideTransloco, Translation, TranslocoLoader } from "@jsverse/transloco";
import { Observable, of } from "rxjs";
import { API_CONFIG } from "../../core/config/api.config";
import { DEFAULT_LANGUAGE, SUPPORTED_LANGUAGES } from "../../core/i18n/supported-language.type";
import { TaxonomyComponent } from "./taxonomy.component";

class TaxonomyTranslocoLoader implements TranslocoLoader {
  getTranslation(): Observable<Translation> {
    return of({
      common: { loading: "Carregando..." },
      emptyStates: {
        taxonomy: { description: "Repertório pessoal." },
      },
      taxonomy: {
        title: "Taxonomia pessoal",
        subtitle: "Organize seu repertório.",
        symbolCategories: "Categorias de símbolos",
        symbols: "Símbolos",
        emotions: "Emoções",
        tags: "Tags",
        categories: { searchPlaceholder: "Filtrar...", add: "Nova categoria", empty: "Vazio" },
        symbol: {
          searchPlaceholder: "Filtrar...",
          filterCategory: "Categoria",
          allCategories: "Todas",
          add: "Novo",
          empty: "Vazio",
        },
        emotion: { searchPlaceholder: "Filtrar...", add: "Nova emoção", presetsAction: "Presets", empty: "Vazio" },
        tag: { searchPlaceholder: "Filtrar...", add: "Nova tag", empty: "Vazio" },
      },
    });
  }
}

describe("TaxonomyComponent", () => {
  let httpMock: HttpTestingController;

  beforeEach(async () => {
    await TestBed.configureTestingModule({
      imports: [TaxonomyComponent],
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
          },
          loader: TaxonomyTranslocoLoader,
        }),
      ],
    }).compileComponents();

    httpMock = TestBed.inject(HttpTestingController);
  });

  afterEach(() => {
    httpMock.verify();
  });

  it("deve alternar entre as abas de categorias, símbolos, emoções e tags", async () => {
    const emptyPage = { content: [], page: 0, size: 10, totalElements: 0, totalPages: 0, first: true, last: true };
    const fixture = TestBed.createComponent(TaxonomyComponent);
    fixture.detectChanges();

    httpMock.expectOne("http://localhost:8080/api/symbol-categories?page=0&size=10&sort=name,asc").flush(emptyPage);
    await fixture.whenStable();

    const element = fixture.nativeElement as HTMLElement;
    const tabs = element.querySelectorAll("[role='tab']");
    expect(tabs.length).toBe(4);
    expect(tabs[0].getAttribute("aria-selected")).toBe("true");

    (tabs[2] as HTMLButtonElement).click();
    fixture.detectChanges();

    httpMock.expectOne("http://localhost:8080/api/emotions?page=0&size=10&sort=name,asc").flush(emptyPage);
    await fixture.whenStable();

    expect(fixture.componentInstance.activeTab()).toBe("emotions");
    expect(tabs[2].getAttribute("aria-selected")).toBe("true");

    (tabs[3] as HTMLButtonElement).click();
    fixture.detectChanges();

    httpMock.expectOne("http://localhost:8080/api/tags?page=0&size=10&sort=name,asc").flush(emptyPage);
    await fixture.whenStable();

    expect(fixture.componentInstance.activeTab()).toBe("tags");
  });
});
