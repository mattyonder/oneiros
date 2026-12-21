import { provideHttpClient } from "@angular/common/http";
import { HttpTestingController, provideHttpClientTesting } from "@angular/common/http/testing";
import { provideZonelessChangeDetection } from "@angular/core";
import { TestBed } from "@angular/core/testing";
import { provideRouter } from "@angular/router";
import { provideTransloco, Translation, TranslocoLoader } from "@jsverse/transloco";
import { Observable, of } from "rxjs";
import { API_CONFIG } from "../../../core/config/api.config";
import { DEFAULT_LANGUAGE, SUPPORTED_LANGUAGES } from "../../../core/i18n/supported-language.type";
import { SymbolListComponent } from "./symbol-list.component";

class SymbolTranslocoLoader implements TranslocoLoader {
  getTranslation(): Observable<Translation> {
    return of({
      common: {
        edit: "Editar",
        delete: "Excluir",
        save: "Salvar",
        cancel: "Cancelar",
        close: "Fechar",
        loading: "Carregando...",
      },
      ui: {
        clear: "Limpar",
        close: "Fechar",
        selectOption: "Selecione",
        searchOptions: "Buscar",
        noOptions: "Sem opções",
      },
      emptyStates: {
        taxonomy: { description: "Repertório pessoal." },
      },
      taxonomy: {
        symbol: {
          searchPlaceholder: "Filtrar símbolos...",
          filterCategory: "Categoria",
          allCategories: "Todas as categorias",
          add: "Novo símbolo",
          createTitle: "Adicionar símbolo",
          editTitle: "Editar símbolo",
          name: "Nome",
          namePlaceholder: "Nome",
          category: "Categoria",
          selectCategory: "Selecione uma categoria",
          noCategoriesHint: "Cadastre uma categoria antes.",
          personalNotes: "Anotações pessoais livres",
          personalNotesPlaceholder: "Notas livres",
          empty: "Nenhum símbolo cadastrado.",
          created: "Símbolo cadastrado com sucesso.",
          updated: "Símbolo atualizado com sucesso.",
          deleted: "Símbolo removido com sucesso.",
        },
      },
      validation: { required: "Este campo é obrigatório." },
      error: { unexpected: "Erro inesperado." },
    });
  }
}

describe("SymbolListComponent", () => {
  let httpMock: HttpTestingController;

  beforeEach(async () => {
    await TestBed.configureTestingModule({
      imports: [SymbolListComponent],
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
          loader: SymbolTranslocoLoader,
        }),
      ],
    }).compileComponents();

    httpMock = TestBed.inject(HttpTestingController);
  });

  afterEach(() => {
    httpMock.verify();
  });

  it("deve listar símbolos, filtrar por categoria e cadastrar símbolo com anotações pessoais livres", async () => {
    const fixture = TestBed.createComponent(SymbolListComponent);
    fixture.detectChanges();

    httpMock.expectOne("http://localhost:8080/api/symbol-categories?page=0&size=100&sort=name,asc").flush({
      content: [{ id: "cat-1", name: "Natureza", description: null, createdAt: "2026-12-15T10:00:00Z" }],
      page: 0,
      size: 100,
      totalElements: 1,
      totalPages: 1,
      first: true,
      last: true,
    });

    httpMock.expectOne("http://localhost:8080/api/symbols?page=0&size=10&sort=name,asc").flush({
      content: [
        {
          id: "sym-1",
          categoryId: "cat-1",
          categoryName: "Natureza",
          name: "Oceano",
          personalNotes: "Anotação livre sobre travessias.",
          createdAt: "2026-12-15T10:00:00Z",
          updatedAt: "2026-12-15T10:00:00Z",
        },
      ],
      page: 0,
      size: 10,
      totalElements: 1,
      totalPages: 1,
      first: true,
      last: true,
    });

    await fixture.whenStable();

    const element = fixture.nativeElement as HTMLElement;
    expect(element.textContent).toContain("Oceano");
    expect(element.textContent).toContain("Anotação livre sobre travessias.");

    fixture.componentInstance.categoryFilterControl.setValue("cat-1");
    httpMock
      .expectOne("http://localhost:8080/api/symbols?page=0&size=10&sort=name,asc&categoryId=cat-1")
      .flush({ content: [], page: 0, size: 10, totalElements: 0, totalPages: 0, first: true, last: true });

    await fixture.whenStable();

    fixture.componentInstance.openModal();
    await fixture.whenStable();

    const nameInput = element.querySelector("#symbol-name") as HTMLInputElement;
    nameInput.value = "Floresta";
    nameInput.dispatchEvent(new Event("input"));

    const categoryTrigger = element.querySelector("#symbol-category") as HTMLButtonElement;
    categoryTrigger.click();
    await fixture.whenStable();

    const categoryOption = document.querySelector('[role="option"]') as HTMLElement;
    categoryOption.click();
    await fixture.whenStable();

    const notesInput = element.querySelector("#symbol-notes") as HTMLTextAreaElement;
    notesInput.value = "Lembra trilhas silenciosas.";
    notesInput.dispatchEvent(new Event("input"));

    const form = element.querySelector("form") as HTMLFormElement;
    form.dispatchEvent(new Event("submit"));

    const postReq = httpMock.expectOne("http://localhost:8080/api/symbols");
    expect(postReq.request.method).toBe("POST");
    expect(postReq.request.body).toEqual({
      categoryId: "cat-1",
      name: "Floresta",
      personalNotes: "Lembra trilhas silenciosas.",
    });
    postReq.flush({
      id: "sym-2",
      categoryId: "cat-1",
      categoryName: "Natureza",
      name: "Floresta",
      personalNotes: "Lembra trilhas silenciosas.",
      createdAt: "2026-12-15T11:00:00Z",
      updatedAt: "2026-12-15T11:00:00Z",
    });

    httpMock
      .expectOne("http://localhost:8080/api/symbols?page=0&size=10&sort=name,asc&categoryId=cat-1")
      .flush({ content: [], page: 0, size: 10, totalElements: 0, totalPages: 0, first: true, last: true });
  });
});
