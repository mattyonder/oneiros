import { HttpHeaders, provideHttpClient } from "@angular/common/http";
import { HttpTestingController, provideHttpClientTesting } from "@angular/common/http/testing";
import { provideZonelessChangeDetection } from "@angular/core";
import { TestBed } from "@angular/core/testing";
import { ActivatedRoute, convertToParamMap, provideRouter, Router } from "@angular/router";
import { provideTransloco, Translation, TranslocoLoader } from "@jsverse/transloco";
import { Observable, of } from "rxjs";
import { vi } from "vitest";
import { API_CONFIG } from "../../../core/config/api.config";
import { FILE_DOWNLOAD_ADAPTER, IFileDownloadAdapter } from "../../../core/export/file-download.adapter";
import { DEFAULT_LANGUAGE, SUPPORTED_LANGUAGES } from "../../../core/i18n/supported-language.type";
import { IEntryDto } from "../models/entry-dto";
import { EntryDetailComponent } from "./entry-detail.component";

class EntryDetailTranslocoLoader implements TranslocoLoader {
  getTranslation(): Observable<Translation> {
    return of({
      common: {
        back: "Voltar",
        edit: "Editar",
        delete: "Excluir",
        save: "Salvar",
        cancel: "Cancelar",
        close: "Fechar",
        loading: "Carregando...",
      },
      ui: {
        close: "Fechar",
        selectOption: "Selecione uma opção",
        searchOptions: "Buscar...",
        noOptions: "Nenhuma opção.",
      },
      domain: {
        promoter: {
          title: "Promover termo em símbolo",
          selectedTerm: "Termo selecionado",
          expandSelection: "Expandir",
          shrinkSelection: "Reduzir",
          matchingSymbols: "Símbolos",
          noMatches: "Nenhum símbolo encontrado.",
          linkSymbol: 'Vincular "{{name}}"',
          alreadyLinked: "Já vinculado",
          createNew: 'Criar novo símbolo "{{term}}"',
        },
      },
      emptyStates: {
        search: { description: "Remova filtros." },
      },
      entry: {
        dream: "Sonho",
        reflection: "Reflexão",
        untitledDream: "Sonho sem título",
        untitledReflection: "Reflexão sem título",
        statuses: { DRAFT: "Rascunho", PUBLISHED: "Publicado" },
        publishDraft: "Publicar entrada",
        publishedSuccess: "Entrada publicada com sucesso.",
        draftBanner: "Esta entrada está salva como rascunho.",
        editAssociations: "Editar associações",
        saveAssociations: "Salvar associações",
        associationsUpdated: "Associações atualizadas.",
        inlineSymbolLinked: 'Símbolo "{{name}}" vinculado.',
        inlineSymbolCreated: 'Símbolo "{{name}}" criado e vinculado.',
        inlinePromoteHint: "Toque em palavras para promover.",
        inlineAddCategory: "Nova categoria",
        subtypes: {
          COMMON: "Comum",
          RECURRENT: "Recorrente",
          LUCID: "Lúcido",
          NIGHTMARE: "Pesadelo",
          FRAGMENT: "Fragmento",
        },
        detailSubtitle: "Leitura focada.",
        clarityBadge: "Clareza {{level}}/5",
        rawNarrative: "Relato descritivo",
        rawNarrativeHint: "Relato bruto.",
        freeAssociations: "Associações livres",
        freeAssociationsHint: "Notas posteriores.",
        freeAssociationsPlaceholder: "Associações",
        noFreeAssociations: "Nenhuma nota de associação livre registrada para esta entrada.",
        taxonomySection: "Vínculos taxonômicos",
        noLinkedSymbols: "Nenhum símbolo vinculado.",
        noLinkedEmotions: "Nenhuma emoção vinculada.",
        noLinkedTags: "Nenhuma tag vinculada.",
        deleteConfirmTitle: "Excluir entrada",
        deleteConfirmMessage: "Excluir {{title}}?",
        deleted: "Entrada removida com sucesso.",
        notFound: "Entrada não encontrada.",
      },
      taxonomy: {
        symbols: "Símbolos",
        emotions: "Emoções",
        tags: "Tags",
        categories: { createTitle: "Nova categoria" },
        symbol: {
          createTitle: "Adicionar símbolo",
          name: "Nome",
          namePlaceholder: "Nome",
          category: "Categoria",
          selectCategory: "Selecione",
          noCategoriesHint: "Cadastre categoria",
          personalNotes: "Notas",
          personalNotesPlaceholder: "Notas",
          created: "Símbolo criado.",
        },
      },
      validation: { required: "Obrigatório." },
      export: {
        exportMarkdown: "Exportar Markdown",
        exporting: "Preparando arquivo...",
        markdownSuccess: "Arquivo Markdown exportado com sucesso.",
        downloadError: "Erro ao exportar.",
      },
      error: {
        unexpected: "Erro inesperado.",
      },
    });
  }
}

function criarEntradaDetalhe(overrides: Partial<IEntryDto> = {}): IEntryDto {
  return {
    id: "entry-42",
    title: "Escada em espiral",
    entryType: "DREAM",
    dreamSubtype: "RECURRENT",
    clarityLevel: 5,
    entryStatus: "PUBLISHED",
    version: 2,
    occurredAt: "2026-12-14",
    rawNarrative: "Subia uma escada estreita cercada por lanternas.",
    freeAssociations: "Lembrou a arquitetura da biblioteca antiga.",
    symbols: [{ id: "sym-1", categoryId: "cat-1", categoryName: "Arquitetura", name: "Escada" }],
    emotions: [{ id: "emo-1", name: "Curiosidade", colorHex: "#F4A16D", glyph: "sun" }],
    tags: [{ id: "tag-1", name: "Recorrente" }],
    createdAt: "2026-12-14T08:00:00Z",
    updatedAt: "2026-12-14T08:30:00Z",
    ...overrides,
  };
}

describe("EntryDetailComponent", () => {
  let httpMock: HttpTestingController;
  let router: Router;
  let downloadAdapter: { download: ReturnType<typeof vi.fn> };

  function configurarModulo(entryId = "entry-42"): void {
    downloadAdapter = { download: vi.fn() };
    TestBed.configureTestingModule({
      imports: [EntryDetailComponent],
      providers: [
        provideZonelessChangeDetection(),
        provideRouter([]),
        provideHttpClient(),
        provideHttpClientTesting(),
        { provide: API_CONFIG, useValue: { apiUrl: "http://localhost:8080/api" } },
        { provide: FILE_DOWNLOAD_ADAPTER, useValue: downloadAdapter as unknown as IFileDownloadAdapter },
        {
          provide: ActivatedRoute,
          useValue: {
            paramMap: of(convertToParamMap({ id: entryId })),
          },
        },
        provideTransloco({
          config: {
            availableLangs: [...SUPPORTED_LANGUAGES],
            defaultLang: DEFAULT_LANGUAGE,
          },
          loader: EntryDetailTranslocoLoader,
        }),
      ],
    });

    httpMock = TestBed.inject(HttpTestingController);
    router = TestBed.inject(Router);
  }

  function responderCatalogoSimbolos(): void {
    httpMock.expectOne("http://localhost:8080/api/symbol-categories?page=0&size=100&sort=name,asc").flush({
      content: [{ id: "cat-1", name: "Arquitetura", description: null, createdAt: "2026-12-14T08:00:00Z" }],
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
          categoryName: "Arquitetura",
          name: "Escada",
          personalNotes: null,
          createdAt: "2026-12-14T08:00:00Z",
          updatedAt: "2026-12-14T08:00:00Z",
        },
        {
          id: "sym-2",
          categoryId: "cat-1",
          categoryName: "Arquitetura",
          name: "Lanternas",
          personalNotes: null,
          createdAt: "2026-12-14T08:00:00Z",
          updatedAt: "2026-12-14T08:00:00Z",
        },
      ],
      page: 0,
      size: 100,
      totalElements: 2,
      totalPages: 1,
      first: true,
      last: true,
    });
  }

  afterEach(() => {
    httpMock.verify();
  });

  it("deve renderizar relato com InlineWordPromoter, vincular símbolo existente e criar novo símbolo inline", async () => {
    configurarModulo("entry-42");
    const fixture = TestBed.createComponent(EntryDetailComponent);
    fixture.detectChanges();

    httpMock.expectOne("http://localhost:8080/api/entries/entry-42").flush(criarEntradaDetalhe());
    responderCatalogoSimbolos();
    await fixture.whenStable();

    const component = fixture.componentInstance;
    const element = fixture.nativeElement as HTMLElement;

    expect(element.querySelector("oneiros-inline-word-promoter")).not.toBeNull();
    expect(element.querySelector("[data-testid='detail-raw-narrative']")?.textContent).toContain("escada");
    expect(element.querySelector("[data-testid='detail-free-associations']")?.textContent).toContain(
      "Lembrou a arquitetura da biblioteca antiga."
    );

    component.onLinkPromotedSymbol({ id: "sym-2", name: "Lanternas", categoryName: "Arquitetura" });

    const patchLinkReq = httpMock.expectOne("http://localhost:8080/api/entries/entry-42");
    expect(patchLinkReq.request.method).toBe("PATCH");
    expect(patchLinkReq.request.body).toEqual({
      symbolIds: ["sym-1", "sym-2"],
      version: 2,
    });
    patchLinkReq.flush(
      criarEntradaDetalhe({
        version: 3,
        symbols: [
          { id: "sym-1", categoryId: "cat-1", categoryName: "Arquitetura", name: "Escada" },
          { id: "sym-2", categoryId: "cat-1", categoryName: "Arquitetura", name: "Lanternas" },
        ],
      })
    );
    await fixture.whenStable();

    component.onOpenCreatePromotedSymbol("Estreita");
    await fixture.whenStable();
    expect(component.promoteSymbolModalOpen()).toBe(true);
    expect(component.promotedTerm()).toBe("Estreita");

    component.onPromotedSymbolCreated({
      id: "sym-3",
      categoryId: "cat-1",
      categoryName: "Arquitetura",
      name: "Estreita",
      personalNotes: null,
      createdAt: "2026-12-14T09:00:00Z",
      updatedAt: "2026-12-14T09:00:00Z",
    });

    const patchNewSymReq = httpMock.expectOne("http://localhost:8080/api/entries/entry-42");
    expect(patchNewSymReq.request.method).toBe("PATCH");
    expect(patchNewSymReq.request.body).toEqual({
      symbolIds: ["sym-1", "sym-2", "sym-3"],
      version: 3,
    });
    patchNewSymReq.flush(
      criarEntradaDetalhe({
        version: 4,
        symbols: [
          { id: "sym-1", categoryId: "cat-1", categoryName: "Arquitetura", name: "Escada" },
          { id: "sym-2", categoryId: "cat-1", categoryName: "Arquitetura", name: "Lanternas" },
          { id: "sym-3", categoryId: "cat-1", categoryName: "Arquitetura", name: "Estreita" },
        ],
      })
    );
    await fixture.whenStable();

    expect(component.entry()?.symbols.length).toBe(3);
  });

  it("deve exibir ação de publicar quando a entrada estiver em rascunho e atualizar status via PATCH", async () => {
    configurarModulo("entry-draft");
    const fixture = TestBed.createComponent(EntryDetailComponent);
    fixture.detectChanges();

    httpMock.expectOne("http://localhost:8080/api/entries/entry-draft").flush(
      criarEntradaDetalhe({
        id: "entry-draft",
        title: null,
        entryStatus: "DRAFT",
        version: 0,
      })
    );
    responderCatalogoSimbolos();
    await fixture.whenStable();

    const element = fixture.nativeElement as HTMLElement;
    expect(element.textContent).toContain("Sonho sem título");
    const publishBtn = element.querySelector('[data-testid="detail-publish-button"]') as HTMLButtonElement;
    expect(publishBtn).not.toBeNull();

    publishBtn.click();

    const patchReq = httpMock.expectOne("http://localhost:8080/api/entries/entry-draft");
    expect(patchReq.request.method).toBe("PATCH");
    expect(patchReq.request.body).toEqual({ entryStatus: "PUBLISHED", version: 0 });
    patchReq.flush(
      criarEntradaDetalhe({
        id: "entry-draft",
        title: null,
        entryStatus: "PUBLISHED",
        version: 1,
      })
    );
    await fixture.whenStable();

    expect(element.querySelector('[data-testid="detail-publish-button"]')).toBeNull();
  });

  it("deve excluir a entrada após confirmação no modal e redirecionar para a linha do tempo", async () => {
    configurarModulo("entry-42");
    const navigateSpy = vi.spyOn(router, "navigateByUrl").mockResolvedValue(true);
    const fixture = TestBed.createComponent(EntryDetailComponent);
    fixture.detectChanges();

    httpMock.expectOne("http://localhost:8080/api/entries/entry-42").flush(criarEntradaDetalhe());
    responderCatalogoSimbolos();
    await fixture.whenStable();

    const element = fixture.nativeElement as HTMLElement;
    (element.querySelector("[data-testid='detail-delete-button']") as HTMLButtonElement).click();
    await fixture.whenStable();

    (element.querySelector("[data-testid='confirm-delete-entry']") as HTMLButtonElement).click();

    const deleteReq = httpMock.expectOne("http://localhost:8080/api/entries/entry-42");
    expect(deleteReq.request.method).toBe("DELETE");
    deleteReq.flush(null);

    await fixture.whenStable();
    expect(navigateSpy).toHaveBeenCalledWith("/entries");
  });

  it("deve acionar exportação individual em Markdown a partir da tela de leitura detalhada", async () => {
    configurarModulo("entry-42");
    const fixture = TestBed.createComponent(EntryDetailComponent);
    fixture.detectChanges();

    httpMock.expectOne("http://localhost:8080/api/entries/entry-42").flush(criarEntradaDetalhe());
    responderCatalogoSimbolos();
    await fixture.whenStable();

    const element = fixture.nativeElement as HTMLElement;
    const exportButton = element.querySelector('[data-testid="detail-export-markdown-button"]') as HTMLButtonElement;
    expect(exportButton).not.toBeNull();

    exportButton.click();

    const exportReq = httpMock.expectOne("http://localhost:8080/api/exports/entries/entry-42/markdown");
    expect(exportReq.request.method).toBe("GET");
    expect(exportReq.request.responseType).toBe("blob");
    const blob = new Blob(["# Escada em espiral"], { type: "text/markdown;charset=UTF-8" });
    exportReq.flush(blob, {
      headers: new HttpHeaders({
        "Content-Disposition": 'attachment; filename="2026-12-14-escada-em-espiral.md"',
      }),
    });
    await fixture.whenStable();

    expect(downloadAdapter.download).toHaveBeenCalledWith(blob, "2026-12-14-escada-em-espiral.md");
    expect(fixture.componentInstance.exportingMarkdown()).toBe(false);
  });
});
