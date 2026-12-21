import { HttpHeaders, provideHttpClient } from "@angular/common/http";
import { HttpTestingController, provideHttpClientTesting } from "@angular/common/http/testing";
import { provideZonelessChangeDetection } from "@angular/core";
import { TestBed } from "@angular/core/testing";
import { provideRouter } from "@angular/router";
import { provideTransloco, Translation, TranslocoLoader } from "@jsverse/transloco";
import { Observable, of } from "rxjs";
import { vi } from "vitest";
import { API_CONFIG } from "../../../core/config/api.config";
import { FILE_DOWNLOAD_ADAPTER, IFileDownloadAdapter } from "../../../core/export/file-download.adapter";
import { DEFAULT_LANGUAGE, SUPPORTED_LANGUAGES } from "../../../core/i18n/supported-language.type";
import { IEntryDto } from "../models/entry-dto";
import { EntryListComponent } from "./entry-list.component";

class EntryListTranslocoLoader implements TranslocoLoader {
  getTranslation(): Observable<Translation> {
    return of({
      nav: {
        quickCapture: "Captura Liminar",
      },
      common: {
        search: "Buscar",
        edit: "Editar",
        delete: "Excluir",
        cancel: "Cancelar",
        close: "Fechar",
        loading: "Carregando...",
        previous: "Anterior",
        next: "Próxima",
        pageOf: "Página {{current}} de {{total}}",
      },
      ui: {
        clear: "Limpar",
        close: "Fechar",
        today: "Hoje",
        selectOption: "Selecione uma opção",
        searchOptions: "Buscar opções...",
        noOptions: "Nenhuma opção encontrada.",
        date: {
          rangePlaceholder: "Selecionar período",
          selectStart: "Data inicial",
          selectEnd: "Data final",
          invalidRange: "Intervalo inválido.",
          previousMonth: "Mês anterior",
          nextMonth: "Próximo mês",
          previousYear: "Ano anterior",
          nextYear: "Próximo ano",
        },
      },
      analytics: {
        periodFilter: "Recorte de período",
      },
      emptyStates: {
        timeline: {
          title: "Seu caderno aguarda o primeiro relato",
          description: "Registre fragmentos ou sonhos completos.",
          action: "Registrar primeira entrada",
        },
        search: {
          title: "Nenhuma passagem encontrada para esta busca",
          description: "Remova filtros ativos.",
          action: "Limpar filtros",
        },
      },
      entry: {
        timelineTitle: "Linha do tempo de entradas",
        timelineSubtitle: "Consulte seus sonhos e reflexões.",
        newEntry: "Nova entrada",
        searchPlaceholder: "Buscar...",
        toggleFilters: "Filtros combinados",
        clearFilters: "Limpar filtros",
        status: "Situação",
        statuses: {
          ALL: "Todos",
          DRAFT: "Rascunho",
          PUBLISHED: "Publicado",
        },
        untitledDream: "Sonho sem título",
        untitledReflection: "Reflexão sem título",
        filterEntryType: "Tipo de entrada",
        filterDreamSubtype: "Subtipo do sonho",
        filterCategory: "Categoria de símbolo",
        filterSymbol: "Símbolo",
        filterEmotion: "Emoção",
        filterTag: "Tag",
        allTypes: "Todos os tipos",
        allSubtypes: "Todos os subtipos",
        allCategories: "Todas as categorias",
        allSymbols: "Todos os símbolos",
        allEmotions: "Todas as emoções",
        allTags: "Todas as tags",
        dream: "Sonho",
        reflection: "Reflexão",
        subtypes: {
          COMMON: "Comum",
          RECURRENT: "Recorrente",
          LUCID: "Lúcido",
          NIGHTMARE: "Pesadelo",
          FRAGMENT: "Fragmento",
        },
        resultsCount: "{{total}} registro(s)",
        hasAssociations: "Com associações livres",
        clarityBadge: "Clareza {{level}}/5",
        viewDetails: "Ler detalhes",
        emptyTimeline: "Nenhuma entrada encontrada.",
        deleteConfirmTitle: "Excluir entrada",
        deleteConfirmMessage: "Excluir {{title}}?",
        deleted: "Entrada removida com sucesso.",
      },
      export: {
        exportFilteredMarkdown: "Exportar Markdown (.zip)",
        exporting: "Preparando arquivo...",
        markdownZipSuccess: "Pacote exportado.",
        downloadError: "Erro ao exportar.",
        dossier: {
          timelineShortcut: "Dossiê PDF",
          modalTitle: "Dossiê terapêutico em PDF",
          modalDescription: "Monte um documento editorial.",
          quickPeriod: "Atalhos de período",
          last30Days: "Últimos 30 dias",
          last90Days: "Últimos 90 dias",
          allTime: "Todo o período",
          periodLabel: "Recorte temporal",
          periodHint: "Opcional.",
          entryTypeLabel: "Tipos de registro",
          includeAssociationsLabel: "Incluir associações livres",
          includeAssociationsHint: "Separado do relato.",
          includeDraftsLabel: "Incluir rascunhos",
          includeDraftsHint: "Inclui rascunhos.",
          neutralityNote: "Sem interpretações automáticas.",
          generateAction: "Gerar dossiê em PDF",
          success: "Dossiê gerado.",
          error: "Erro no dossiê.",
        },
      },
      error: {
        unexpected: "Erro inesperado.",
      },
    });
  }
}

function criarEntrada(overrides: Partial<IEntryDto> = {}): IEntryDto {
  return {
    id: "entry-1",
    title: "Travessia no cais",
    entryType: "DREAM",
    dreamSubtype: "LUCID",
    clarityLevel: 4,
    entryStatus: "PUBLISHED",
    version: 1,
    occurredAt: "2026-12-15",
    rawNarrative: "Caminhava sobre um píer silencioso observando a maré.",
    freeAssociations: "Lembra uma viagem de infância.",
    symbols: [{ id: "sym-1", categoryId: "cat-1", categoryName: "Natureza", name: "Oceano" }],
    emotions: [{ id: "emo-1", name: "Serenidade", colorHex: "#67C9B1", glyph: "circle" }],
    tags: [{ id: "tag-1", name: "Noturno" }],
    createdAt: "2026-12-15T10:00:00Z",
    updatedAt: "2026-12-15T10:00:00Z",
    ...overrides,
  };
}

describe("EntryListComponent", () => {
  let httpMock: HttpTestingController;
  let downloadAdapter: { download: ReturnType<typeof vi.fn> };

  beforeEach(() => {
    downloadAdapter = { download: vi.fn() };
    TestBed.configureTestingModule({
      imports: [EntryListComponent],
      providers: [
        provideZonelessChangeDetection(),
        provideRouter([]),
        provideHttpClient(),
        provideHttpClientTesting(),
        { provide: API_CONFIG, useValue: { apiUrl: "http://localhost:8080/api" } },
        { provide: FILE_DOWNLOAD_ADAPTER, useValue: downloadAdapter as unknown as IFileDownloadAdapter },
        provideTransloco({
          config: {
            availableLangs: [...SUPPORTED_LANGUAGES],
            defaultLang: DEFAULT_LANGUAGE,
          },
          loader: EntryListTranslocoLoader,
        }),
      ],
    });

    httpMock = TestBed.inject(HttpTestingController);
  });

  afterEach(() => {
    httpMock.verify();
  });

  function responderCatalogosIniciais(): void {
    httpMock.expectOne("http://localhost:8080/api/symbol-categories?page=0&size=100&sort=name,asc").flush({
      content: [
        { id: "cat-1", name: "Natureza", description: null, createdAt: "2026-12-15T10:00:00Z" },
        { id: "cat-2", name: "Arquitetura", description: null, createdAt: "2026-12-15T10:00:00Z" },
      ],
      page: 0,
      size: 100,
      totalElements: 2,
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
        {
          id: "sym-2",
          categoryId: "cat-2",
          categoryName: "Arquitetura",
          name: "Ponte",
          personalNotes: null,
          createdAt: "2026-12-15T10:00:00Z",
          updatedAt: "2026-12-15T10:00:00Z",
        },
      ],
      page: 0,
      size: 100,
      totalElements: 2,
      totalPages: 1,
      first: true,
      last: true,
    });
    httpMock.expectOne("http://localhost:8080/api/emotions?page=0&size=100&sort=name,asc").flush({
      content: [
        { id: "emo-1", name: "Serenidade", colorHex: "#67C9B1", glyph: "circle", createdAt: "2026-12-15T10:00:00Z" },
      ],
      page: 0,
      size: 100,
      totalElements: 1,
      totalPages: 1,
      first: true,
      last: true,
    });
    httpMock.expectOne("http://localhost:8080/api/tags?page=0&size=100&sort=name,asc").flush({
      content: [{ id: "tag-1", name: "Noturno", createdAt: "2026-12-15T10:00:00Z" }],
      page: 0,
      size: 100,
      totalElements: 1,
      totalPages: 1,
      first: true,
      last: true,
    });
  }

  function responderPaginaEntradas(
    content: IEntryDto[],
    page = 0,
    totalPages = 1,
    totalElements = content.length
  ): void {
    const req = httpMock.expectOne((request) => request.url === "http://localhost:8080/api/entries");
    req.flush({
      content,
      page,
      size: 10,
      totalElements,
      totalPages,
      first: page === 0,
      last: page >= totalPages - 1,
    });
  }

  it("deve exibir entrada sem título com fallback localizado, badge de rascunho e EmptyState quando vazio", async () => {
    const fixture = TestBed.createComponent(EntryListComponent);
    fixture.detectChanges();

    responderCatalogosIniciais();
    const initialReq = httpMock.expectOne("http://localhost:8080/api/entries?page=0&size=10&sort=occurredAt,desc");
    initialReq.flush({
      content: [
        criarEntrada({
          id: "entry-draft",
          title: null,
          entryStatus: "DRAFT",
        }),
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
    expect(element.textContent).toContain("Sonho sem título");
    expect(element.querySelector('[data-testid="entry-draft-badge"]')?.textContent).toContain("Rascunho");
    expect(element.textContent).toContain("Oceano");
    expect(element.textContent).toContain("Serenidade");

    fixture.componentInstance.onSelectStatusFilter("DRAFT");
    const draftFilterReq = httpMock.expectOne(
      "http://localhost:8080/api/entries?page=0&size=10&sort=occurredAt,desc&status=DRAFT"
    );
    draftFilterReq.flush({
      content: [],
      page: 0,
      size: 10,
      totalElements: 0,
      totalPages: 0,
      first: true,
      last: true,
    });
    await fixture.whenStable();

    expect(element.querySelector('[data-testid="timeline-search-empty-state"]')).not.toBeNull();

    fixture.componentInstance.onClearFilters();
    const emptyJournalReq = httpMock.expectOne("http://localhost:8080/api/entries?page=0&size=10&sort=occurredAt,desc");
    emptyJournalReq.flush({
      content: [],
      page: 0,
      size: 10,
      totalElements: 0,
      totalPages: 0,
      first: true,
      last: true,
    });
    await fixture.whenStable();

    expect(element.querySelector('[data-testid="timeline-empty-state"]')).not.toBeNull();
  });

  it("deve combinar busca textual com filtros V2 (status e dateRange) e limpar todos os critérios", async () => {
    const fixture = TestBed.createComponent(EntryListComponent);
    fixture.detectChanges();

    responderCatalogosIniciais();
    responderPaginaEntradas([criarEntrada()]);
    await fixture.whenStable();

    const component = fixture.componentInstance;

    component.entryFilterFg.controls.query.setValue("oceano");
    responderPaginaEntradas([criarEntrada()]);

    component.entryFilterFg.controls.status.setValue("PUBLISHED");
    responderPaginaEntradas([criarEntrada()]);

    component.entryFilterFg.controls.entryType.setValue("DREAM");
    responderPaginaEntradas([criarEntrada()]);

    component.entryFilterFg.controls.dreamSubtype.setValue("LUCID");
    responderPaginaEntradas([criarEntrada()]);

    component.entryFilterFg.controls.categoryId.setValue("cat-1");
    responderPaginaEntradas([criarEntrada()]);
    expect(component.filteredSymbols().map((symbol) => symbol.id)).toEqual(["sym-1"]);

    component.entryFilterFg.controls.symbolId.setValue("sym-1");
    responderPaginaEntradas([criarEntrada()]);

    component.entryFilterFg.controls.emotionId.setValue("emo-1");
    responderPaginaEntradas([criarEntrada()]);

    component.entryFilterFg.controls.tagId.setValue("tag-1");
    responderPaginaEntradas([criarEntrada()]);

    component.entryFilterFg.controls.dateRange.setValue({ start: "2026-12-01", end: "2026-12-31" });
    const combinedReq = httpMock.expectOne((req) => req.url === "http://localhost:8080/api/entries");
    expect(combinedReq.request.params.get("query")).toBe("oceano");
    expect(combinedReq.request.params.get("status")).toBe("PUBLISHED");
    expect(combinedReq.request.params.get("entryType")).toBe("DREAM");
    expect(combinedReq.request.params.get("dreamSubtype")).toBe("LUCID");
    expect(combinedReq.request.params.get("categoryId")).toBe("cat-1");
    expect(combinedReq.request.params.get("symbolId")).toBe("sym-1");
    expect(combinedReq.request.params.get("emotionId")).toBe("emo-1");
    expect(combinedReq.request.params.get("tagId")).toBe("tag-1");
    expect(combinedReq.request.params.get("startDate")).toBe("2026-12-01");
    expect(combinedReq.request.params.get("endDate")).toBe("2026-12-31");
    combinedReq.flush({
      content: [],
      page: 0,
      size: 10,
      totalElements: 0,
      totalPages: 0,
      first: true,
      last: true,
    });

    expect(component.activeFiltersCount()).toBe(10);

    component.onClearFilters();
    const resetReq = httpMock.expectOne("http://localhost:8080/api/entries?page=0&size=10&sort=occurredAt,desc");
    resetReq.flush({
      content: [criarEntrada()],
      page: 0,
      size: 10,
      totalElements: 1,
      totalPages: 1,
      first: true,
      last: true,
    });

    expect(component.activeFiltersCount()).toBe(0);
  });

  it("deve paginar resultados da linha do tempo e excluir entrada após confirmação no modal", async () => {
    const fixture = TestBed.createComponent(EntryListComponent);
    fixture.detectChanges();

    responderCatalogosIniciais();
    responderPaginaEntradas([criarEntrada()], 0, 2, 15);
    await fixture.whenStable();

    const component = fixture.componentInstance;
    component.onChangePage(1);

    const page2Req = httpMock.expectOne("http://localhost:8080/api/entries?page=1&size=10&sort=occurredAt,desc");
    page2Req.flush({
      content: [criarEntrada({ id: "entry-2", title: "Reflexão noturna", entryType: "REFLECTION" })],
      page: 1,
      size: 10,
      totalElements: 15,
      totalPages: 2,
      first: false,
      last: true,
    });
    await fixture.whenStable();

    component.openDeleteModal(criarEntrada({ id: "entry-2", title: "Reflexão noturna" }));
    await fixture.whenStable();

    const confirmButton = (fixture.nativeElement as HTMLElement).querySelector(
      "[data-testid='confirm-delete-entry']"
    ) as HTMLButtonElement;
    confirmButton.click();

    const deleteReq = httpMock.expectOne("http://localhost:8080/api/entries/entry-2");
    expect(deleteReq.request.method).toBe("DELETE");
    deleteReq.flush(null);

    const reloadReq = httpMock.expectOne("http://localhost:8080/api/entries?page=1&size=10&sort=occurredAt,desc");
    reloadReq.flush({
      content: [],
      page: 1,
      size: 10,
      totalElements: 14,
      totalPages: 2,
      first: false,
      last: true,
    });

    await fixture.whenStable();
    expect(component.deleteModalOpen()).toBe(false);
  });

  it("deve exportar em lote (.zip) enviando os filtros ativos da linha do tempo", async () => {
    const fixture = TestBed.createComponent(EntryListComponent);
    fixture.detectChanges();

    responderCatalogosIniciais();
    responderPaginaEntradas([criarEntrada()]);
    await fixture.whenStable();

    const component = fixture.componentInstance;
    component.entryFilterFg.controls.query.setValue("oceano");
    responderPaginaEntradas([criarEntrada()]);

    component.onSelectStatusFilter("PUBLISHED");
    responderPaginaEntradas([criarEntrada()]);
    await fixture.whenStable();

    const exportBtn = (fixture.nativeElement as HTMLElement).querySelector(
      '[data-testid="timeline-export-zip-button"]'
    ) as HTMLButtonElement;
    expect(exportBtn).not.toBeNull();
    expect(exportBtn.disabled).toBe(false);

    exportBtn.click();

    const exportReq = httpMock.expectOne((req) => req.url === "http://localhost:8080/api/exports/entries/markdown");
    expect(exportReq.request.method).toBe("GET");
    expect(exportReq.request.responseType).toBe("blob");
    expect(exportReq.request.params.get("q")).toBe("oceano");
    expect(exportReq.request.params.get("entryStatus")).toBe("PUBLISHED");

    const blob = new Blob(["zip-bytes"], { type: "application/zip" });
    exportReq.flush(blob, {
      headers: new HttpHeaders({
        "Content-Disposition": 'attachment; filename="oneiros-obsidian-2026-12-21.zip"',
      }),
    });
    await fixture.whenStable();

    expect(downloadAdapter.download).toHaveBeenCalledWith(blob, "oneiros-obsidian-2026-12-21.zip");
    expect(component.exportingZip()).toBe(false);

    component.entryFilterFg.controls.dateRange.setValue({ start: "2026-12-01", end: "2026-12-21" });
    responderPaginaEntradas([criarEntrada()]);
    await fixture.whenStable();

    const dossierShortcutBtn = (fixture.nativeElement as HTMLElement).querySelector(
      '[data-testid="timeline-export-dossier-button"]'
    ) as HTMLButtonElement;
    dossierShortcutBtn.click();
    await fixture.whenStable();

    expect(component.dossierModalOpen()).toBe(true);
    const dossierSubmit = (fixture.nativeElement as HTMLElement).querySelector(
      '[data-testid="dossier-submit-button"]'
    ) as HTMLButtonElement;
    dossierSubmit.click();

    const dossierReq = httpMock.expectOne((req) => req.url === "http://localhost:8080/api/exports/dossier/pdf");
    expect(dossierReq.request.params.get("startDate")).toBe("2026-12-01");
    expect(dossierReq.request.params.get("endDate")).toBe("2026-12-21");
    const pdfBlob = new Blob(["%PDF-1.4"], { type: "application/pdf" });
    dossierReq.flush(pdfBlob, {
      headers: new HttpHeaders({
        "Content-Disposition": 'attachment; filename="oneiros-dossie-2026-12-21.pdf"',
      }),
    });
    await fixture.whenStable();

    expect(downloadAdapter.download).toHaveBeenCalledWith(pdfBlob, "oneiros-dossie-2026-12-21.pdf");
  });
});
