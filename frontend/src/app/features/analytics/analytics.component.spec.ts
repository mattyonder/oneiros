import { provideHttpClient } from "@angular/common/http";
import { HttpTestingController, provideHttpClientTesting } from "@angular/common/http/testing";
import { provideZonelessChangeDetection } from "@angular/core";
import { TestBed } from "@angular/core/testing";
import { provideRouter } from "@angular/router";
import { provideTransloco, Translation, TranslocoLoader } from "@jsverse/transloco";
import { Observable, of } from "rxjs";
import { API_CONFIG } from "../../core/config/api.config";
import { DEFAULT_LANGUAGE, SUPPORTED_LANGUAGES } from "../../core/i18n/supported-language.type";
import { AnalyticsComponent } from "./analytics.component";
import { IAnalyticsSummaryDto, IConstellationGraphDto } from "./models/analytics-dto";

class AnalyticsTranslocoLoader implements TranslocoLoader {
  getTranslation(): Observable<Translation> {
    return of({
      common: {
        loading: "Carregando...",
        close: "Fechar",
      },
      nav: {
        quickCapture: "Captura Liminar",
      },
      domain: {
        emotions: {
          quadrants: {
            HIGH_ENERGY_POSITIVE: { title: "Alta energia · Positiva" },
            HIGH_ENERGY_NEGATIVE: { title: "Alta energia · Negativa" },
            LOW_ENERGY_NEGATIVE: { title: "Baixa energia · Negativa" },
            LOW_ENERGY_POSITIVE: { title: "Baixa energia · Positiva" },
          },
        },
      },
      ui: {
        clear: "Limpar",
        close: "Fechar",
        selectOption: "Selecione uma opção",
        searchOptions: "Buscar...",
        noOptions: "Sem opções",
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
      emptyStates: {
        constellation: {
          title: "A constelação ainda está se formando",
          description: "Vincule símbolos.",
          action: "Explorar entradas",
        },
      },
      entry: {
        dream: "Sonho",
        reflection: "Reflexão",
        untitledDream: "Sonho sem título",
        untitledReflection: "Reflexão sem título",
        statuses: { DRAFT: "Rascunho", PUBLISHED: "Publicado" },
      },
      analytics: {
        title: "Cartografia pessoal",
        subtitle: "Painel objetivo de recorrências.",
        periodFilter: "Recorte de período",
        granularity: "Agrupamento",
        periods: {
          MONTH: "Mensal",
          WEEK: "Semanal",
        },
        clearPeriod: "Limpar período",
        totalEntries: "Total de entradas",
        dreams: "Sonhos",
        reflections: "Reflexões",
        distribution: "Distribuição por tipo",
        distributionRatio: "{{dreams}}% sonhos · {{reflections}}% reflexões",
        topSymbols: "Símbolos mais recorrentes",
        topEmotions: "Emoções mais recorrentes",
        topTags: "Tags mais recorrentes",
        occurrences: "{{count}} ocorrência(s)",
        emptySummary: "Nenhum registro encontrado.",
        emptyRanking: "Sem ocorrências.",
        timeline: "Evolução temporal",
        emptyTimeline: "Sem registros.",
        timelineEntries: "{{total}} entrada(s) ({{dreams}} sonhos · {{reflections}} reflexões)",
        graph: "Grafo de coocorrência",
        graphSubtitle: "Nós e arestas.",
        nodesCount: "{{count}} nó(s)",
        edgesCount: "{{count}} conexão(ões)",
        fitGraph: "Centralizar grafo",
        filterNodeTypes: "Filtrar tipos de nós",
        nodeTypes: {
          SYMBOL: "Símbolos",
          EMOTION: "Emoções",
          TAG: "Tags",
        },
        clearSelection: "Limpar seleção",
        emptyGraph: "Nenhum elemento encontrado.",
        inspectorTitle: "Inspeção de conexões",
        inspectorHint: "Selecione um nó.",
        directConnections: "Conexões diretas",
        sharedEntries: "{{count}} entrada(s) em comum",
        noConnections: "Sem coocorrências.",
        visibleElements: "Elementos visíveis",
        climate: {
          title: "Clima onírico mensal",
          subtitle: "Distribuição emocional.",
          currentMonth: "Mês atual",
          entriesCount: "{{count}} entrada(s)",
          activeDaysCount: "{{count}} dia(s)",
          recallLogsCount: "{{count}} sem lembrança",
          includeDrafts: "Incluir rascunhos",
          emptyTitle: "Sem clima",
          emptyDescription: "Sem registros.",
          legendTitle: "Legenda",
          noRecallLegend: "Não lembrei hoje",
          noEmotionLegend: "Sem emoção",
          selectDayHint: "Selecione um dia.",
          dayEntryCount: "{{count}} entrada(s)",
          dayNoEmotions: "Sem emoções.",
          openDayEntries: "Abrir entradas",
          dayAriaWithQuadrant: "{{date}}",
          dayAriaRecallOnly: "{{date}}",
          dayAriaEntriesOnly: "{{date}}",
          dayAriaEmpty: "{{date}}",
        },
        weekly: {
          title: "Resumo semanal objetivo",
          subtitle: "Panorama factual.",
          previousWeek: "Semana anterior",
          nextWeek: "Próxima semana",
          currentWeek: "Semana atual",
          emptyTitle: "Semana vazia",
          emptyDescription: "Sem registros.",
          synthesisBase: "{{entries}} entradas, {{activeDays}} dias.",
          synthesisTopSymbol: "{{name}} ({{count}})",
          synthesisTopEmotion: "{{name}} ({{count}})",
          entries: "Entradas",
          typeBreakdown: "{{dreams}}/{{reflections}}",
          consistency: "Constância",
          recallIncluded: "{{count}} sem lembrança",
          averageClarity: "Clareza",
          clarityHint: "Média",
          recurrencesTitle: "Recorrências",
          recurrencesHint: "2+ entradas",
          topSymbols: "Símbolos",
          topEmotions: "Emoções",
          quadrantShare: "Quadrantes",
          detectedRecurrences: "Recorrências",
          entriesCountShort: "{{count}}",
        },
        constellation: {
          title: "Constelação centrada",
          subtitle: "Explore conexões.",
          centerLabel: "Elemento em foco",
          centerPlaceholder: "Escolher",
          depthLabel: "Alcance",
          depth1: "1º grau",
          depth2: "2º grau",
          minFrequencyLabel: "Frequência mínima",
          decreaseFrequency: "Reduzir",
          increaseFrequency: "Aumentar",
          historyLabel: "Histórico",
          previousFocus: "Voltar",
          emptyTitle: "Sem conexões",
          isolatedNotice: "Isolado.",
          resetMinFrequency: "Reduzir para 1",
          zoomOut: "Afastar",
          zoomIn: "Aproximar",
          recenter: "Recentralizar",
          canvasAria: "Constelação",
          doubleClickHint: "Duplo toque.",
          firstDegreeList: "1º grau",
          secondDegreeList: "2º grau",
          noSecondDegree: "Sem segundo grau.",
          focusShort: "Centralizar",
          centerOnNode: "Centralizar em {{label}}",
          centerEntriesLabel: "Entradas",
          sharedEntriesLabel: "Entradas em comum",
          openInTimeline: "Ver na linha do tempo",
          noLinkedEntries: "Sem entradas.",
          nodeAria: "{{label}}",
          edgeAria: "{{source}} {{target}}",
        },
      },
      error: {
        unexpected: "Erro inesperado.",
      },
    });
  }
}

function criarResumo(): IAnalyticsSummaryDto {
  return {
    totalEntries: 10,
    dreamCount: 7,
    reflectionCount: 3,
    dreamPercentage: 70,
    reflectionPercentage: 30,
    topSymbols: [{ id: "sym-1", name: "Oceano", occurrenceCount: 5, colorHex: null, categoryName: "Natureza" }],
    topEmotions: [{ id: "emo-1", name: "Serenidade", occurrenceCount: 4, colorHex: "#67C9B1", categoryName: null }],
    topTags: [{ id: "tag-1", name: "Noturno", occurrenceCount: 3, colorHex: null, categoryName: null }],
    timelinePeriod: "MONTH",
    timeline: [
      { periodStart: "2026-11-01", totalEntries: 4, dreamCount: 3, reflectionCount: 1 },
      { periodStart: "2026-12-01", totalEntries: 6, dreamCount: 4, reflectionCount: 2 },
    ],
  };
}

function criarGrafo(): IConstellationGraphDto {
  const ocean = {
    id: "sym-1",
    referenceId: "sym-1",
    key: "SYMBOL:sym-1",
    type: "SYMBOL" as const,
    nodeType: "SYMBOL" as const,
    label: "Oceano",
    occurrenceCount: 5,
    degree: 0,
    connectionWeight: 5,
    categoryName: "Natureza",
    colorHex: null,
    quadrant: null,
    glyph: null,
  };
  const serenity = {
    id: "emo-1",
    referenceId: "emo-1",
    key: "EMOTION:emo-1",
    type: "EMOTION" as const,
    nodeType: "EMOTION" as const,
    label: "Serenidade",
    occurrenceCount: 4,
    degree: 1,
    connectionWeight: 3,
    categoryName: null,
    colorHex: "#67C9B1",
    quadrant: "LOW_ENERGY_POSITIVE" as const,
    glyph: "circle",
  };
  return {
    center: ocean,
    depth: 1,
    minFrequency: 1,
    limit: 24,
    availableNodes: [ocean, serenity],
    nodes: [ocean, serenity],
    edges: [
      {
        sourceKey: "EMOTION:emo-1",
        targetKey: "SYMBOL:sym-1",
        sourceNodeId: "emo-1",
        targetNodeId: "sym-1",
        sourceType: "EMOTION",
        targetType: "SYMBOL",
        weight: 3,
        sharedEntriesCount: 3,
        degree: 1,
      },
    ],
  };
}

describe("AnalyticsComponent", () => {
  let httpMock: HttpTestingController;

  beforeEach(() => {
    TestBed.configureTestingModule({
      imports: [AnalyticsComponent],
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
          loader: AnalyticsTranslocoLoader,
        }),
      ],
    });

    httpMock = TestBed.inject(HttpTestingController);
  });

  afterEach(() => {
    httpMock.verify();
  });

  it("deve carregar indicadores, rankings, evolução temporal e grafo de coocorrência", async () => {
    const fixture = TestBed.createComponent(AnalyticsComponent);
    fixture.detectChanges();

    httpMock
      .expectOne((req) => req.url === "http://localhost:8080/api/analytics/weekly-summary")
      .flush({
        startDate: "2026-12-14",
        endDate: "2026-12-20",
        totalEntries: 0,
        dreamCount: 0,
        reflectionCount: 0,
        draftCount: 0,
        recallLogCount: 0,
        activeDaysCount: 0,
        averageClarity: null,
        previousWeekTotalEntries: 0,
        entriesDelta: 0,
        previousWeekActiveDays: 0,
        previousWeekRecallLogs: 0,
        topSymbols: [],
        topEmotions: [],
        topTags: [],
        quadrants: [],
        unassignedEmotionCount: 0,
        recurrences: [],
      });
    httpMock
      .expectOne((req) => req.url === "http://localhost:8080/api/analytics/climate")
      .flush({
        month: "2026-12",
        startDate: "2026-12-01",
        endDate: "2026-12-31",
        totalEntries: 0,
        totalDreamEntries: 0,
        totalReflectionEntries: 0,
        totalRecallLogs: 0,
        activeDays: 0,
        days: [],
        quadrantDistribution: [],
        unassignedEmotionCount: 0,
      });
    httpMock.expectOne("http://localhost:8080/api/analytics/summary?period=MONTH").flush(criarResumo());
    httpMock.expectOne((req) => req.url === "http://localhost:8080/api/analytics/graph").flush(criarGrafo());
    httpMock.expectOne((req) => req.url === "http://localhost:8080/api/analytics/graph/entries").flush([]);

    await fixture.whenStable();

    const element = fixture.nativeElement as HTMLElement;
    expect(element.querySelector("[data-testid='weekly-summary-section']")).not.toBeNull();
    expect(element.querySelector("[data-testid='dream-climate-section']")).not.toBeNull();
    expect(element.querySelector("[data-testid='dream-constellation-section']")).not.toBeNull();
    expect(element.querySelector("[data-testid='kpi-total-entries']")?.textContent?.trim()).toBe("10");
    expect(element.querySelector("[data-testid='kpi-dream-count']")?.textContent?.trim()).toBe("7");
    expect(element.querySelector("[data-testid='kpi-reflection-count']")?.textContent?.trim()).toBe("3");
    expect(element.querySelector("[data-testid='analytics-rankings']")?.textContent).toContain("Oceano");
    expect(element.querySelector("[data-testid='analytics-rankings']")?.textContent).toContain("Serenidade");
    expect(element.querySelector("[data-testid='analytics-rankings']")?.textContent).toContain("#Noturno");
    expect(element.querySelectorAll("[data-testid='timeline-point']").length).toBe(2);
    expect(element.querySelector("[data-testid='constellation-entries-panel']")).toBeTruthy();
  });

  it("deve recarregar summary e graph ao filtrar por período e limpar o recorte de datas", async () => {
    const fixture = TestBed.createComponent(AnalyticsComponent);
    fixture.detectChanges();

    httpMock
      .expectOne((req) => req.url === "http://localhost:8080/api/analytics/weekly-summary")
      .flush({
        startDate: "2026-12-14",
        endDate: "2026-12-20",
        totalEntries: 0,
        dreamCount: 0,
        reflectionCount: 0,
        draftCount: 0,
        recallLogCount: 0,
        activeDaysCount: 0,
        averageClarity: null,
        previousWeekTotalEntries: 0,
        entriesDelta: 0,
        previousWeekActiveDays: 0,
        previousWeekRecallLogs: 0,
        topSymbols: [],
        topEmotions: [],
        topTags: [],
        quadrants: [],
        unassignedEmotionCount: 0,
        recurrences: [],
      });
    httpMock
      .expectOne((req) => req.url === "http://localhost:8080/api/analytics/climate")
      .flush({
        month: "2026-12",
        startDate: "2026-12-01",
        endDate: "2026-12-31",
        totalEntries: 0,
        totalDreamEntries: 0,
        totalReflectionEntries: 0,
        totalRecallLogs: 0,
        activeDays: 0,
        days: [],
        quadrantDistribution: [],
        unassignedEmotionCount: 0,
      });
    httpMock.expectOne("http://localhost:8080/api/analytics/summary?period=MONTH").flush(criarResumo());
    httpMock.expectOne((req) => req.url === "http://localhost:8080/api/analytics/graph").flush(criarGrafo());
    httpMock.expectOne((req) => req.url === "http://localhost:8080/api/analytics/graph/entries").flush([]);
    await fixture.whenStable();

    const component = fixture.componentInstance;
    component.analyticsFilterFg.patchValue({
      dateRange: { start: "2026-11-01", end: "2026-12-15" },
      period: "WEEK",
    });

    httpMock
      .expectOne("http://localhost:8080/api/analytics/summary?startDate=2026-11-01&endDate=2026-12-15&period=WEEK")
      .flush({ ...criarResumo(), timelinePeriod: "WEEK" });
    await fixture.whenStable();

    const filteredGraphReq = httpMock.expectOne((req) => req.url === "http://localhost:8080/api/analytics/graph");
    expect(filteredGraphReq.request.params.get("startDate")).toBe("2026-11-01");
    expect(filteredGraphReq.request.params.get("endDate")).toBe("2026-12-15");
    filteredGraphReq.flush(criarGrafo());
    httpMock.expectOne((req) => req.url === "http://localhost:8080/api/analytics/graph/entries").flush([]);

    await fixture.whenStable();
    expect(component.hasDateRange()).toBe(true);

    component.onClearPeriod();

    httpMock.expectOne("http://localhost:8080/api/analytics/summary?period=WEEK").flush({
      ...criarResumo(),
      timelinePeriod: "WEEK",
    });
    await fixture.whenStable();

    httpMock.expectOne((req) => req.url === "http://localhost:8080/api/analytics/graph").flush(criarGrafo());
    httpMock.expectOne((req) => req.url === "http://localhost:8080/api/analytics/graph/entries").flush([]);

    await fixture.whenStable();
    expect(component.hasDateRange()).toBe(false);
  });
});
