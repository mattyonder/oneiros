import { provideHttpClient } from "@angular/common/http";
import { HttpTestingController, provideHttpClientTesting } from "@angular/common/http/testing";
import { provideZonelessChangeDetection } from "@angular/core";
import { TestBed } from "@angular/core/testing";
import { provideRouter } from "@angular/router";
import { provideTransloco, Translation, TranslocoLoader } from "@jsverse/transloco";
import { Observable, of } from "rxjs";
import { API_CONFIG } from "../../../core/config/api.config";
import { DEFAULT_LANGUAGE, SUPPORTED_LANGUAGES } from "../../../core/i18n/supported-language.type";
import { EmotionFormComponent } from "./emotion-form/emotion-form.component";
import { EmotionListComponent } from "./emotion-list.component";

class EmotionTranslocoLoader implements TranslocoLoader {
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
        emotion: {
          searchPlaceholder: "Filtrar emoções...",
          add: "Nova emoção",
          createTitle: "Adicionar emoção",
          editTitle: "Editar emoção",
          name: "Nome",
          namePlaceholder: "Nome",
          colorHex: "Cor",
          colorPickerLabel: "Seletor visual",
          colorHint: "Padrão #64748B.",
          empty: "Nenhuma emoção cadastrada.",
          created: "Emoção cadastrada com sucesso.",
          updated: "Emoção atualizada com sucesso.",
          deleted: "Emoção removida com sucesso.",
        },
      },
      validation: {
        required: "Este campo é obrigatório.",
        invalidHexColor: "Informe uma cor hexadecimal no formato #RRGGBB.",
      },
      error: { unexpected: "Erro inesperado." },
    });
  }
}

describe("EmotionListComponent e EmotionFormComponent", () => {
  let httpMock: HttpTestingController;

  beforeEach(async () => {
    await TestBed.configureTestingModule({
      imports: [EmotionListComponent, EmotionFormComponent],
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
          loader: EmotionTranslocoLoader,
        }),
      ],
    }).compileComponents();

    httpMock = TestBed.inject(HttpTestingController);
  });

  afterEach(() => {
    httpMock.verify();
  });

  it("deve validar formato hexadecimal inválido no formulário de emoção", async () => {
    const fixture = TestBed.createComponent(EmotionFormComponent);
    await fixture.whenStable();

    fixture.componentInstance.emotionFg.setValue({
      name: "Serenidade",
      colorHex: "azul",
    });

    fixture.componentInstance.onSubmit();
    await fixture.whenStable();

    expect((fixture.nativeElement as HTMLElement).textContent).toContain(
      "Informe uma cor hexadecimal no formato #RRGGBB."
    );
    httpMock.expectNone("http://localhost:8080/api/emotions");
  });

  it("deve listar emoções e criar nova emoção normalizando cor hexadecimal para maiúsculo", async () => {
    const fixture = TestBed.createComponent(EmotionListComponent);
    fixture.detectChanges();

    httpMock.expectOne("http://localhost:8080/api/emotions?page=0&size=10&sort=name,asc").flush({
      content: [{ id: "emo-1", name: "Calma", colorHex: "#38BDF8", createdAt: "2026-12-15T10:00:00Z" }],
      page: 0,
      size: 10,
      totalElements: 1,
      totalPages: 1,
      first: true,
      last: true,
    });

    await fixture.whenStable();

    const element = fixture.nativeElement as HTMLElement;
    expect(element.textContent).toContain("Calma");
    expect(element.textContent).toContain("#38BDF8");

    fixture.componentInstance.openModal();
    await fixture.whenStable();

    const nameInput = element.querySelector("#emotion-name") as HTMLInputElement;
    nameInput.value = "Curiosidade";
    nameInput.dispatchEvent(new Event("input"));

    const colorInput = element.querySelector("#emotion-color-hex") as HTMLInputElement;
    colorInput.value = "#a855f7";
    colorInput.dispatchEvent(new Event("input"));

    const form = element.querySelector("form") as HTMLFormElement;
    form.dispatchEvent(new Event("submit"));

    const postReq = httpMock.expectOne("http://localhost:8080/api/emotions");
    expect(postReq.request.method).toBe("POST");
    expect(postReq.request.body).toEqual({ name: "Curiosidade", colorHex: "#A855F7" });
    postReq.flush({ id: "emo-2", name: "Curiosidade", colorHex: "#A855F7", createdAt: "2026-12-15T11:00:00Z" });

    httpMock
      .expectOne("http://localhost:8080/api/emotions?page=0&size=10&sort=name,asc")
      .flush({ content: [], page: 0, size: 10, totalElements: 0, totalPages: 0, first: true, last: true });
  });
});
