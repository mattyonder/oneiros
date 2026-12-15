import { provideHttpClient } from "@angular/common/http";
import { HttpTestingController, provideHttpClientTesting } from "@angular/common/http/testing";
import { provideZonelessChangeDetection } from "@angular/core";
import { TestBed } from "@angular/core/testing";
import { provideRouter } from "@angular/router";
import { provideTransloco, Translation, TranslocoLoader } from "@jsverse/transloco";
import { Observable, of } from "rxjs";
import { API_CONFIG } from "../../../core/config/api.config";
import { DEFAULT_LANGUAGE, SUPPORTED_LANGUAGES } from "../../../core/i18n/supported-language.type";
import { TagListComponent } from "./tag-list.component";

class TagTranslocoLoader implements TranslocoLoader {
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
      taxonomy: {
        tag: {
          searchPlaceholder: "Filtrar tags...",
          add: "Nova tag",
          createTitle: "Adicionar tag",
          editTitle: "Editar tag",
          name: "Nome",
          namePlaceholder: "Nome",
          empty: "Nenhuma tag cadastrada.",
          created: "Tag cadastrada com sucesso.",
          updated: "Tag atualizada com sucesso.",
          deleted: "Tag removida com sucesso.",
        },
      },
      validation: { required: "Este campo é obrigatório." },
      error: { unexpected: "Erro inesperado." },
    });
  }
}

describe("TagListComponent", () => {
  let httpMock: HttpTestingController;

  beforeEach(async () => {
    await TestBed.configureTestingModule({
      imports: [TagListComponent],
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
          loader: TagTranslocoLoader,
        }),
      ],
    }).compileComponents();

    httpMock = TestBed.inject(HttpTestingController);
  });

  afterEach(() => {
    httpMock.verify();
  });

  it("deve listar tags, editar via modal e recarregar listagem", async () => {
    const fixture = TestBed.createComponent(TagListComponent);
    fixture.detectChanges();

    const existingTag = { id: "tag-1", name: "Infância", createdAt: "2026-12-15T10:00:00Z" };
    httpMock
      .expectOne("http://localhost:8080/api/tags?page=0&size=10&sort=name,asc")
      .flush({ content: [existingTag], page: 0, size: 10, totalElements: 1, totalPages: 1, first: true, last: true });

    await fixture.whenStable();

    const element = fixture.nativeElement as HTMLElement;
    expect(element.textContent).toContain("Infância");

    fixture.componentInstance.openModal(existingTag);
    await fixture.whenStable();

    expect(element.querySelector("[role='dialog']")?.textContent).toContain("Editar tag");

    const nameInput = element.querySelector("#tag-name") as HTMLInputElement;
    nameInput.value = "Memórias";
    nameInput.dispatchEvent(new Event("input"));

    const form = element.querySelector("form") as HTMLFormElement;
    form.dispatchEvent(new Event("submit"));

    const putReq = httpMock.expectOne("http://localhost:8080/api/tags/tag-1");
    expect(putReq.request.method).toBe("PUT");
    expect(putReq.request.body).toEqual({ name: "Memórias" });
    putReq.flush({ id: "tag-1", name: "Memórias", createdAt: "2026-12-15T10:00:00Z" });

    httpMock.expectOne("http://localhost:8080/api/tags?page=0&size=10&sort=name,asc").flush({
      content: [{ id: "tag-1", name: "Memórias", createdAt: "2026-12-15T10:00:00Z" }],
      page: 0,
      size: 10,
      totalElements: 1,
      totalPages: 1,
      first: true,
      last: true,
    });

    await fixture.whenStable();

    expect(element.textContent).toContain("Memórias");
  });
});
