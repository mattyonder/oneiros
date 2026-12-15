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
      entry: {
        createTitle: "Nova entrada",
        editTitle: "Editar entrada",
        formSubtitle: "Subtítulo",
        title: "Título",
        titlePlaceholder: "Título",
        entryType: "Tipo",
        dream: "Sonho",
        reflection: "Reflexão",
        occurredAt: "Data",
        language: "Idioma",
        languages: { PT: "PT", EN: "EN" },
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
        clearClarity: "Limpar",
        rawNarrative: "Relato descritivo",
        rawNarrativeHint: "Relato bruto",
        rawNarrativePlaceholder: "Relato",
        freeAssociations: "Associações livres",
        freeAssociationsHint: "Notas posteriores",
        freeAssociationsPlaceholder: "Associações",
        taxonomySection: "Vínculos",
        taxonomySectionHint: "Selecione itens",
        inlineAddCategory: "Nova categoria",
        inlineAddSymbol: "Novo símbolo",
        inlineAddEmotion: "Nova emoção",
        inlineAddTag: "Nova tag",
        noSymbols: "Sem símbolos",
        noEmotions: "Sem emoções",
        noTags: "Sem tags",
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
          name: "Nome",
          namePlaceholder: "Nome",
          colorHex: "Cor",
          colorPickerLabel: "Cor",
          colorHint: "Hint",
          created: "Criada",
        },
        tag: { createTitle: "Adicionar tag", name: "Nome", namePlaceholder: "Nome", created: "Tag criada" },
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
      content: [{ id: "emo-1", name: "Calma", colorHex: "#38BDF8", createdAt: "2026-12-15T10:00:00Z" }],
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

  it("deve exibir dreamSubtype e clarityLevel apenas para DREAM, ocultar e limpar ao trocar para REFLECTION e manter blocos separados", async () => {
    configurarModulo();
    const fixture = TestBed.createComponent(EntryFormComponent);
    fixture.detectChanges();
    responderCatalogosIniciais();
    await fixture.whenStable();

    const element = fixture.nativeElement as HTMLElement;
    expect(element.querySelector("[data-testid='dream-subtype-field']")).toBeTruthy();
    expect(element.querySelector("[data-testid='clarity-level-field']")).toBeTruthy();
    expect(element.querySelector("[data-testid='raw-narrative-block']")).toBeTruthy();
    expect(element.querySelector("[data-testid='free-associations-block']")).toBeTruthy();

    fixture.componentInstance.entryFg.controls.dreamSubtype.setValue("LUCID");
    fixture.componentInstance.onSelectClarityLevel(5);
    expect(fixture.componentInstance.entryFg.controls.clarityLevel.value).toBe(5);

    (element.querySelector("[data-testid='entry-type-reflection']") as HTMLButtonElement).click();
    await fixture.whenStable();

    expect(element.querySelector("[data-testid='dream-subtype-field']")).toBeNull();
    expect(element.querySelector("[data-testid='clarity-level-field']")).toBeNull();
    expect(fixture.componentInstance.entryFg.controls.dreamSubtype.value).toBeNull();
    expect(fixture.componentInstance.entryFg.controls.clarityLevel.value).toBeNull();
  });

  it("deve permitir criação inline de tag via modal sem perder o conteúdo preenchido no formulário", async () => {
    configurarModulo();
    const navigateSpy = vi.spyOn(router, "navigateByUrl").mockResolvedValue(true);
    const fixture = TestBed.createComponent(EntryFormComponent);
    fixture.detectChanges();
    responderCatalogosIniciais();
    await fixture.whenStable();

    const component = fixture.componentInstance;
    component.entryFg.patchValue({
      title: "Sonho da travessia",
      entryType: "DREAM",
      dreamSubtype: "LUCID",
      clarityLevel: 4,
      occurredAt: "2026-12-15",
      rawNarrative: "Atravessava um canal silencioso.",
      freeAssociations: "Lembra uma viagem recente.",
    });
    component.onToggleSymbol("sym-1");
    component.onToggleEmotion("emo-1");

    const element = fixture.nativeElement as HTMLElement;
    (element.querySelector("[data-testid='inline-add-tag']") as HTMLButtonElement).click();
    await fixture.whenStable();

    const tagNameInput = element.querySelector("#tag-name") as HTMLInputElement;
    tagNameInput.value = "Noturno";
    tagNameInput.dispatchEvent(new Event("input"));

    const modalForm = element.querySelector("[role='dialog'] form") as HTMLFormElement;
    modalForm.dispatchEvent(new Event("submit"));

    const postTagReq = httpMock.expectOne("http://localhost:8080/api/tags");
    expect(postTagReq.request.method).toBe("POST");
    postTagReq.flush({ id: "tag-2", name: "Noturno", createdAt: "2026-12-15T12:00:00Z" });

    await fixture.whenStable();

    expect(component.inlineModalOpen()).toBe(false);
    expect(component.entryFg.controls.title.value).toBe("Sonho da travessia");
    expect(component.entryFg.controls.rawNarrative.value).toBe("Atravessava um canal silencioso.");
    expect(component.entryFg.controls.freeAssociations.value).toBe("Lembra uma viagem recente.");
    expect(component.isTagSelected("tag-2")).toBe(true);

    component.onSubmit();

    const postEntryReq = httpMock.expectOne("http://localhost:8080/api/entries");
    expect(postEntryReq.request.method).toBe("POST");
    expect(postEntryReq.request.body).toEqual({
      title: "Sonho da travessia",
      entryType: "DREAM",
      dreamSubtype: "LUCID",
      clarityLevel: 4,
      language: "PT",
      occurredAt: "2026-12-15",
      rawNarrative: "Atravessava um canal silencioso.",
      freeAssociations: "Lembra uma viagem recente.",
      symbolIds: ["sym-1"],
      emotionIds: ["emo-1"],
      tagIds: ["tag-2"],
    });
    postEntryReq.flush({
      id: "entry-1",
      ...postEntryReq.request.body,
      symbols: [],
      emotions: [],
      tags: [],
      createdAt: "",
      updatedAt: "",
    });

    expect(navigateSpy).toHaveBeenCalledWith("/entries");
  });

  it("deve carregar entrada existente no modo de edição e enviar PUT /api/entries/:id", async () => {
    configurarModulo("entry-99");
    const navigateSpy = vi.spyOn(router, "navigateByUrl").mockResolvedValue(true);
    const fixture = TestBed.createComponent(EntryFormComponent);
    fixture.detectChanges();
    responderCatalogosIniciais();

    httpMock.expectOne("http://localhost:8080/api/entries/entry-99").flush({
      id: "entry-99",
      title: "Reflexão inicial",
      entryType: "REFLECTION",
      dreamSubtype: null,
      clarityLevel: null,
      language: "EN",
      occurredAt: "2026-12-10",
      rawNarrative: "Morning descriptive text.",
      freeAssociations: "Subsequent notes.",
      symbols: [{ id: "sym-1", categoryId: "cat-1", categoryName: "Natureza", name: "Oceano" }],
      emotions: [{ id: "emo-1", name: "Calma", colorHex: "#38BDF8" }],
      tags: [{ id: "tag-1", name: "Travessia" }],
      createdAt: "2026-12-10T08:00:00Z",
      updatedAt: "2026-12-10T08:00:00Z",
    });

    await fixture.whenStable();

    const component = fixture.componentInstance;
    expect(component.isEditMode()).toBe(true);
    expect(component.isDream()).toBe(false);
    expect(component.isSymbolSelected("sym-1")).toBe(true);
    expect(component.entryFg.controls.title.value).toBe("Reflexão inicial");

    component.entryFg.controls.title.setValue("Reflexão revisada");
    component.onSubmit();

    const putReq = httpMock.expectOne("http://localhost:8080/api/entries/entry-99");
    expect(putReq.request.method).toBe("PUT");
    expect(putReq.request.body.title).toBe("Reflexão revisada");
    expect(putReq.request.body.dreamSubtype).toBeNull();
    expect(putReq.request.body.clarityLevel).toBeNull();
    putReq.flush({
      id: "entry-99",
      ...putReq.request.body,
      symbols: [],
      emotions: [],
      tags: [],
      createdAt: "",
      updatedAt: "",
    });

    expect(navigateSpy).toHaveBeenCalledWith("/entries");
  });
});
