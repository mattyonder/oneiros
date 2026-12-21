import { provideHttpClient } from "@angular/common/http";
import { HttpTestingController, provideHttpClientTesting } from "@angular/common/http/testing";
import { provideZonelessChangeDetection } from "@angular/core";
import { TestBed } from "@angular/core/testing";
import { ActivatedRoute, convertToParamMap, provideRouter, Router } from "@angular/router";
import { provideTransloco, Translation, TranslocoLoader } from "@jsverse/transloco";
import { Observable, of } from "rxjs";
import { vi } from "vitest";
import { API_CONFIG } from "../../../core/config/api.config";
import { DEFAULT_LANGUAGE, SUPPORTED_LANGUAGES } from "../../../core/i18n/supported-language.type";
import { EntryFormComponent } from "./entry-form.component";

class EntryFormTranslocoLoader implements TranslocoLoader {
  getTranslation(): Observable<Translation> {
    return of({
      common: {
        back: "Voltar",
        cancel: "Cancelar",
        save: "Salvar",
        close: "Fechar",
        loading: "Carregando...",
      },
      ui: {
        clear: "Limpar",
        close: "Fechar",
        today: "Hoje",
        selectOption: "Selecione",
        selectOptions: "Selecionar",
        searchOptions: "Buscar",
        noOptions: "Sem opções",
        createOption: 'Criar "{{value}}"',
        removeItem: "Remover {{label}}",
        date: {
          placeholder: "dd/mm/aaaa",
          openCalendar: "Abrir calendário",
          previousMonth: "Anterior",
          nextMonth: "Próximo",
          previousYear: "Ano anterior",
          nextYear: "Próximo ano",
        },
      },
      domain: {
        emotions: {
          quadrants: {
            HIGH_ENERGY_POSITIVE: { title: "Q1", description: "Q1" },
            HIGH_ENERGY_NEGATIVE: { title: "Q2", description: "Q2" },
            LOW_ENERGY_NEGATIVE: { title: "Q3", description: "Q3" },
            LOW_ENERGY_POSITIVE: { title: "Q4", description: "Q4" },
          },
          picker: {
            title: "Emoções",
            subtitle: "Escolha",
            selectedCount: "{{count}}",
            uncategorized: "Sem quadrante",
            emptyQuadrant: "Vazio",
            quickCreate: "Criar",
            importPresets: "Importar presets",
          },
        },
      },
      entry: {
        createTitle: "Nova entrada",
        editTitle: "Editar entrada",
        formSubtitle: "Subtítulo",
        title: "Título",
        titleOptional: "Título (opcional)",
        titlePlaceholder: "Título",
        status: "Situação",
        statuses: { DRAFT: "Rascunho", PUBLISHED: "Publicado" },
        versionConflictTitle: "Conflito de atualização detectado",
        versionConflictDescription: "Esta entrada foi alterada em outra sessão.",
        reloadLatest: "Recarregar dados mais recentes",
        entryType: "Tipo",
        dream: "Sonho",
        reflection: "Reflexão",
        occurredAt: "Data",
        dreamSubtype: "Subtipo",
        selectDreamSubtype: "Não especificado",
        subtypes: {
          COMMON: "Comum",
          RECURRENT: "Recorrente",
          LUCID: "Lúcido",
          NIGHTMARE: "Pesadelo",
          FRAGMENT: "Fragmento",
        },
        clarityLevel: "Clareza",
        clarityScaleHint: "1 a 5",
        rawNarrative: "Relato descritivo",
        rawNarrativeHint: "Relato bruto",
        rawNarrativePlaceholder: "Relato",
        freeAssociations: "Associações livres",
        freeAssociationsHint: "Notas posteriores",
        freeAssociationsPlaceholder: "Associações",
        taxonomySection: "Vínculos",
        taxonomySectionHint: "Selecione itens",
        inlineAddCategory: "Nova categoria",
        created: "Entrada registrada com sucesso.",
        updated: "Entrada atualizada com sucesso.",
      },
      taxonomy: {
        symbols: "Símbolos",
        emotions: "Emoções",
        tags: "Tags",
        categories: {
          createTitle: "Adicionar categoria",
          name: "Nome",
          namePlaceholder: "Nome",
          description: "Desc",
          descriptionPlaceholder: "Desc",
          created: "Criada",
        },
        symbol: {
          createTitle: "Adicionar símbolo",
          searchPlaceholder: "Buscar símbolos",
          name: "Nome",
          namePlaceholder: "Nome",
          category: "Cat",
          selectCategory: "Sel",
          noCategoriesHint: "Sem cat",
          personalNotes: "Notas",
          personalNotesPlaceholder: "Notas",
          created: "Criado",
        },
        emotion: {
          createTitle: "Adicionar emoção",
          presetsImported: "Presets importados.",
          name: "Nome",
          namePlaceholder: "Nome",
          created: "Criada",
        },
        tag: {
          createTitle: "Adicionar tag",
          searchPlaceholder: "Buscar tags",
          name: "Nome",
          namePlaceholder: "Nome",
          created: "Tag criada",
        },
      },
      validation: {
        required: "Este campo é obrigatório.",
        min: "Mínimo {{min}}.",
        max: "Máximo {{max}}.",
      },
      error: { unexpected: "Erro inesperado." },
    });
  }
}

describe("EntryFormComponent", () => {
  let httpMock: HttpTestingController;
  let router: Router;

  function configurarModulo(routeEntryId: string | null = null): void {
    TestBed.configureTestingModule({
      imports: [EntryFormComponent],
      providers: [
        provideZonelessChangeDetection(),
        provideRouter([]),
        provideHttpClient(),
        provideHttpClientTesting(),
        { provide: API_CONFIG, useValue: { apiUrl: "http://localhost:8080/api" } },
        {
          provide: ActivatedRoute,
          useValue: {
            snapshot: {
              paramMap: convertToParamMap(routeEntryId ? { id: routeEntryId } : {}),
            },
          },
        },
        provideTransloco({
          config: {
            availableLangs: [...SUPPORTED_LANGUAGES],
            defaultLang: DEFAULT_LANGUAGE,
          },
          loader: EntryFormTranslocoLoader,
        }),
      ],
    });

    httpMock = TestBed.inject(HttpTestingController);
    router = TestBed.inject(Router);
  }

  function responderCatalogosIniciais(): void {
    httpMock.expectOne("http://localhost:8080/api/symbol-categories?page=0&size=100&sort=name,asc").flush({
      content: [{ id: "cat-1", name: "Natureza", description: null, createdAt: "2026-12-15T10:00:00Z" }],
      page: 0,
      size: 100,
      totalElements: 1,
      totalPages: 1,
      first: true,
      last: true,
    });
    httpMock.expectOne("http://localhost:8080/api/symbols?page=0&size=100&sort=name,asc").flush({
      content: [
        {
          id: "sym-1",
          categoryId: "cat-1",
          categoryName: "Natureza",
          name: "Oceano",
          personalNotes: null,
          createdAt: "2026-12-15T10:00:00Z",
          updatedAt: "2026-12-15T10:00:00Z",
        },
      ],
      page: 0,
      size: 100,
      totalElements: 1,
      totalPages: 1,
      first: true,
      last: true,
    });
    httpMock.expectOne("http://localhost:8080/api/emotions?page=0&size=100&sort=name,asc").flush({
      content: [
        {
          id: "emo-1",
          name: "Calma",
          colorHex: "#67C9B1",
          quadrant: "LOW_ENERGY_POSITIVE",
          glyph: "circle",
          createdAt: "2026-12-15T10:00:00Z",
        },
      ],
      page: 0,
      size: 100,
      totalElements: 1,
      totalPages: 1,
      first: true,
      last: true,
    });
    httpMock.expectOne("http://localhost:8080/api/tags?page=0&size=100&sort=name,asc").flush({
      content: [{ id: "tag-1", name: "Travessia", createdAt: "2026-12-15T10:00:00Z" }],
      page: 0,
      size: 100,
      totalElements: 1,
      totalPages: 1,
      first: true,
      last: true,
    });
  }

  afterEach(() => {
    httpMock.verify();
  });

  it("deve ocultar campos exclusivos de sonho ao trocar para REFLECTION e permitir criar entrada com título opcional", async () => {
    configurarModulo();
    const navigateSpy = vi.spyOn(router, "navigateByUrl").mockResolvedValue(true);
    const fixture = TestBed.createComponent(EntryFormComponent);
    fixture.detectChanges();
    responderCatalogosIniciais();
    await fixture.whenStable();

    const element = fixture.nativeElement as HTMLElement;
    const component = fixture.componentInstance;

    expect(element.querySelector('[data-testid="dream-only-fields"]')).not.toBeNull();
    component.entryFg.controls.dreamSubtype.setValue("LUCID");
    component.entryFg.controls.clarityLevel.setValue(5);

    component.entryFg.controls.entryType.setValue("REFLECTION");
    await fixture.whenStable();

    expect(element.querySelector('[data-testid="dream-only-fields"]')).toBeNull();
    expect(component.entryFg.controls.dreamSubtype.value).toBeNull();
    expect(component.entryFg.controls.clarityLevel.value).toBeNull();

    component.entryFg.patchValue({
      title: "",
      entryStatus: "DRAFT",
      occurredAt: "2026-12-21",
      rawNarrative: "Reflexão matinal sem título.",
      freeAssociations: "Associação separada.",
    });
    component.onSubmit();

    const postReq = httpMock.expectOne("http://localhost:8080/api/entries");
    expect(postReq.request.method).toBe("POST");
    expect(postReq.request.body).toEqual({
      title: null,
      entryType: "REFLECTION",
      dreamSubtype: null,
      clarityLevel: null,
      entryStatus: "DRAFT",
      version: undefined,
      occurredAt: "2026-12-21",
      rawNarrative: "Reflexão matinal sem título.",
      freeAssociations: "Associação separada.",
      symbolIds: [],
      emotionIds: [],
      tagIds: [],
    });
    postReq.flush({ id: "entry-new" });
    expect(navigateSpy).toHaveBeenCalledWith("/entries");
  });

  it("deve enviar version ao atualizar e exibir alerta com recarregamento quando ocorrer conflito HTTP 409", async () => {
    configurarModulo("entry-99");
    const fixture = TestBed.createComponent(EntryFormComponent);
    fixture.detectChanges();
    responderCatalogosIniciais();

    httpMock.expectOne("http://localhost:8080/api/entries/entry-99").flush({
      id: "entry-99",
      title: "Reflexão inicial",
      entryType: "REFLECTION",
      dreamSubtype: null,
      clarityLevel: null,
      entryStatus: "PUBLISHED",
      version: 3,
      occurredAt: "2026-12-10",
      rawNarrative: "Morning descriptive text.",
      freeAssociations: "Subsequent notes.",
      symbols: [{ id: "sym-1", categoryId: "cat-1", categoryName: "Natureza", name: "Oceano" }],
      emotions: [{ id: "emo-1", name: "Calma", colorHex: "#67C9B1", glyph: "circle" }],
      tags: [{ id: "tag-1", name: "Travessia" }],
      createdAt: "2026-12-10T08:00:00Z",
      updatedAt: "2026-12-10T08:00:00Z",
    });

    await fixture.whenStable();

    const component = fixture.componentInstance;
    expect(component.entryVersion()).toBe(3);

    component.entryFg.controls.title.setValue("Reflexão revisada");
    component.onSubmit();

    const putReq = httpMock.expectOne("http://localhost:8080/api/entries/entry-99");
    expect(putReq.request.method).toBe("PUT");
    expect(putReq.request.body.version).toBe(3);
    expect(putReq.request.body.title).toBe("Reflexão revisada");
    putReq.flush({ message: "Version conflict" }, { status: 409, statusText: "Conflict" });

    await fixture.whenStable();

    const element = fixture.nativeElement as HTMLElement;
    const conflictAlert = element.querySelector('[data-testid="entry-version-conflict-alert"]') as HTMLElement;
    expect(conflictAlert).not.toBeNull();
    expect(conflictAlert.textContent).toContain("Conflito de atualização detectado");

    (element.querySelector('[data-testid="reload-latest-entry"]') as HTMLButtonElement).click();

    const reloadReq = httpMock.expectOne("http://localhost:8080/api/entries/entry-99");
    expect(reloadReq.request.method).toBe("GET");
    reloadReq.flush({
      id: "entry-99",
      title: "Versão mais recente",
      entryType: "REFLECTION",
      dreamSubtype: null,
      clarityLevel: null,
      entryStatus: "PUBLISHED",
      version: 4,
      occurredAt: "2026-12-10",
      rawNarrative: "Updated narrative.",
      freeAssociations: null,
      symbols: [],
      emotions: [],
      tags: [],
      createdAt: "2026-12-10T08:00:00Z",
      updatedAt: "2026-12-10T09:00:00Z",
    });

    await fixture.whenStable();

    expect(component.versionConflict()).toBe(false);
    expect(component.entryVersion()).toBe(4);
    expect(component.entryFg.controls.title.value).toBe("Versão mais recente");
  });
});
