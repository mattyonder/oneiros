import { provideHttpClient } from "@angular/common/http";
import { HttpTestingController, provideHttpClientTesting } from "@angular/common/http/testing";
import { provideZonelessChangeDetection } from "@angular/core";
import { TestBed } from "@angular/core/testing";
import { provideRouter } from "@angular/router";
import { provideTransloco, Translation, TranslocoLoader } from "@jsverse/transloco";
import { Observable, of } from "rxjs";
import { API_CONFIG } from "../../../core/config/api.config";
import { DEFAULT_LANGUAGE, SUPPORTED_LANGUAGES } from "../../../core/i18n/supported-language.type";
import { SymbolCategoryListComponent } from "./symbol-category-list.component";

class CategoryTranslocoLoader implements TranslocoLoader {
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
      ui: { clear: "Limpar" },
      emptyStates: {
        taxonomy: { description: "Repertório pessoal." },
      },
      taxonomy: {
        categories: {
          searchPlaceholder: "Filtrar categorias...",
          add: "Nova categoria",
          createTitle: "Adicionar categoria de símbolo",
          editTitle: "Editar categoria de símbolo",
          name: "Nome",
          namePlaceholder: "Nome",
          description: "Descrição",
          descriptionPlaceholder: "Descrição",
          empty: "Nenhuma categoria cadastrada.",
          created: "Categoria cadastrada com sucesso.",
          updated: "Categoria atualizada com sucesso.",
          deleted: "Categoria removida com sucesso.",
        },
      },
      validation: { required: "Este campo é obrigatório." },
      error: { unexpected: "Erro inesperado." },
    });
  }
}

describe("SymbolCategoryListComponent", () => {
  let httpMock: HttpTestingController;

  beforeEach(async () => {
    await TestBed.configureTestingModule({
      imports: [SymbolCategoryListComponent],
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
          loader: CategoryTranslocoLoader,
        }),
      ],
    }).compileComponents();

    httpMock = TestBed.inject(HttpTestingController);
  });

  afterEach(() => {
    httpMock.verify();
  });

  it("deve listar categorias, abrir modal de criação e recarregar após salvar", async () => {
    const fixture = TestBed.createComponent(SymbolCategoryListComponent);
    fixture.detectChanges();

    const listReq = httpMock.expectOne("http://localhost:8080/api/symbol-categories?page=0&size=10&sort=name,asc");
    listReq.flush({
      content: [
        { id: "cat-1", name: "Natureza", description: "Elementos naturais", createdAt: "2026-12-15T10:00:00Z" },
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
    expect(element.textContent).toContain("Natureza");

    fixture.componentInstance.openModal();
    await fixture.whenStable();

    expect(element.querySelector("[role='dialog']")?.textContent).toContain("Adicionar categoria de símbolo");

    const nameInput = element.querySelector("#category-name") as HTMLInputElement;
    nameInput.value = "Lugares";
    nameInput.dispatchEvent(new Event("input"));

    const form = element.querySelector("form") as HTMLFormElement;
    form.dispatchEvent(new Event("submit"));

    const postReq = httpMock.expectOne("http://localhost:8080/api/symbol-categories");
    expect(postReq.request.method).toBe("POST");
    expect(postReq.request.body).toEqual({ name: "Lugares", description: null });
    postReq.flush({ id: "cat-2", name: "Lugares", description: null, createdAt: "2026-12-15T11:00:00Z" });

    const reloadReq = httpMock.expectOne("http://localhost:8080/api/symbol-categories?page=0&size=10&sort=name,asc");
    reloadReq.flush({
      content: [
        { id: "cat-2", name: "Lugares", description: null, createdAt: "2026-12-15T11:00:00Z" },
        { id: "cat-1", name: "Natureza", description: "Elementos naturais", createdAt: "2026-12-15T10:00:00Z" },
      ],
      page: 0,
      size: 10,
      totalElements: 2,
      totalPages: 1,
      first: true,
      last: true,
    });

    await fixture.whenStable();

    expect(fixture.componentInstance.modalOpen()).toBe(false);
    expect(element.textContent).toContain("Lugares");
  });

  it("deve excluir categoria e recarregar a listagem", async () => {
    const fixture = TestBed.createComponent(SymbolCategoryListComponent);
    fixture.detectChanges();

    const initialCategory = { id: "cat-1", name: "Objetos", description: null, createdAt: "2026-12-15T10:00:00Z" };
    httpMock.expectOne("http://localhost:8080/api/symbol-categories?page=0&size=10&sort=name,asc").flush({
      content: [initialCategory],
      page: 0,
      size: 10,
      totalElements: 1,
      totalPages: 1,
      first: true,
      last: true,
    });

    await fixture.whenStable();

    fixture.componentInstance.onDelete(initialCategory);

    const deleteReq = httpMock.expectOne("http://localhost:8080/api/symbol-categories/cat-1");
    expect(deleteReq.request.method).toBe("DELETE");
    deleteReq.flush(null);

    httpMock
      .expectOne("http://localhost:8080/api/symbol-categories?page=0&size=10&sort=name,asc")
      .flush({ content: [], page: 0, size: 10, totalElements: 0, totalPages: 0, first: true, last: true });

    await fixture.whenStable();

    expect((fixture.nativeElement as HTMLElement).textContent).toContain("Nenhuma categoria cadastrada.");
  });
});
