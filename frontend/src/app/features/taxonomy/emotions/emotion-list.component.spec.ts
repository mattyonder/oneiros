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
      ui: {
        clear: "Limpar",
      },
      emptyStates: {
        taxonomy: { description: "Repertório pessoal." },
      },
      domain: {
        emotions: {
          quadrants: {
            HIGH_ENERGY_POSITIVE: { title: "Alta energia · Positiva", description: "" },
            HIGH_ENERGY_NEGATIVE: { title: "Alta energia · Negativa", description: "" },
            LOW_ENERGY_NEGATIVE: { title: "Baixa energia · Negativa", description: "" },
            LOW_ENERGY_POSITIVE: { title: "Baixa energia · Positiva", description: "" },
          },
          glyphs: {
            star: "Estrela",
            sun: "Sol",
            triangle: "Triângulo",
            diamond: "Losango",
            droplet: "Gota",
            wave: "Onda",
            circle: "Círculo",
            leaf: "Folha",
          },
          colorGlyph: {
            quadrantLabel: "Quadrante",
            noQuadrant: "Livre",
            colorLabel: "Cor",
            customHexLabel: "Hex",
            invalidHex: "Hex inválido",
            glyphLabel: "Glifo",
            noGlyph: "Sem glifo",
            previewLabel: "Prévia",
            previewFallback: "Nome",
          },
        },
      },
      taxonomy: {
        emotion: {
          searchPlaceholder: "Filtrar emoções...",
          add: "Nova emoção",
          presetsAction: "Presets calibrados",
          presetsModalTitle: "Presets emocionais calibrados",
          presetsModalDescription: "Importação opcional.",
          importPresets: "Importar presets faltantes",
          presetsImported: "Presets emocionais importados com sucesso.",
          presetsEmpty: "Sem presets.",
          createTitle: "Adicionar emoção",
          editTitle: "Editar emoção",
          name: "Nome",
          namePlaceholder: "Nome",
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

  it("deve integrar ColorGlyphPicker enviando quadrant, glyph e colorHex normalizado", async () => {
    const fixture = TestBed.createComponent(EmotionFormComponent);
    await fixture.whenStable();

    const component = fixture.componentInstance;
    component.emotionFg.patchValue({
      name: "Assombro",
      colorHex: "#ecbc5e",
      colorGlyph: {
        quadrant: "HIGH_ENERGY_POSITIVE",
        colorHex: "#ecbc5e",
        glyph: "star",
      },
    });

    component.onSubmit();

    const postReq = httpMock.expectOne("http://localhost:8080/api/emotions");
    expect(postReq.request.method).toBe("POST");
    expect(postReq.request.body).toEqual({
      name: "Assombro",
      colorHex: "#ECBC5E",
      quadrant: "HIGH_ENERGY_POSITIVE",
      glyph: "star",
    });
    postReq.flush({
      id: "emo-2",
      name: "Assombro",
      colorHex: "#ECBC5E",
      quadrant: "HIGH_ENERGY_POSITIVE",
      glyph: "star",
      createdAt: "2026-12-21T10:00:00Z",
    });
  });

  it("deve listar emoções com glifo e quadrante e permitir consultar e importar presets calibrados", async () => {
    const fixture = TestBed.createComponent(EmotionListComponent);
    fixture.detectChanges();

    httpMock.expectOne("http://localhost:8080/api/emotions?page=0&size=10&sort=name,asc").flush({
      content: [
        {
          id: "emo-1",
          name: "Serenidade",
          colorHex: "#67C9B1",
          quadrant: "LOW_ENERGY_POSITIVE",
          glyph: "circle",
          createdAt: "2026-12-15T10:00:00Z",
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
    expect(element.textContent).toContain("Serenidade");
    expect(element.textContent).toContain("Baixa energia · Positiva");
    expect(element.querySelector("oneiros-emotion-glyph")).not.toBeNull();

    (element.querySelector('[data-testid="open-emotion-presets"]') as HTMLButtonElement).click();

    const presetsReq = httpMock.expectOne("http://localhost:8080/api/emotions/presets");
    expect(presetsReq.request.method).toBe("GET");
    presetsReq.flush([
      { name: "Êxtase", colorHex: "#ECBC5E", quadrant: "HIGH_ENERGY_POSITIVE", glyph: "star" },
      { name: "Serenidade", colorHex: "#67C9B1", quadrant: "LOW_ENERGY_POSITIVE", glyph: "circle" },
    ]);
    await fixture.whenStable();

    expect(element.querySelector('[data-testid="emotion-presets-modal"]')?.textContent).toContain("Êxtase");

    (element.querySelector('[data-testid="import-emotion-presets"]') as HTMLButtonElement).click();

    const importReq = httpMock.expectOne("http://localhost:8080/api/emotions/presets/import");
    expect(importReq.request.method).toBe("POST");
    importReq.flush([
      {
        id: "emo-3",
        name: "Êxtase",
        colorHex: "#ECBC5E",
        quadrant: "HIGH_ENERGY_POSITIVE",
        glyph: "star",
        createdAt: "2026-12-21T10:00:00Z",
      },
    ]);

    httpMock
      .expectOne("http://localhost:8080/api/emotions?page=0&size=10&sort=name,asc")
      .flush({ content: [], page: 0, size: 10, totalElements: 0, totalPages: 0, first: true, last: true });
  });
});
