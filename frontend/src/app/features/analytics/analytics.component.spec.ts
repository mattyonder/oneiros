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
import { IAnalyticsSummaryDto, ICooccurrenceGraphDto } from "./models/analytics-dto";

class AnalyticsTranslocoLoader implements TranslocoLoader {
  getTranslation(): Observable<Translation> {
    return of({
      common: {
        loading: "Carregando...",
      },
      ui: {
        clear: "Limpar",
        close: "Fechar",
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

function criarGrafo(): ICooccurrenceGraphDto {
  return {
    nodes: [
      {
        referenceId: "sym-1",
        label: "Oceano",
        nodeType: "SYMBOL",
        occurrenceCount: 5,
        colorHex: null,
        categoryName: "Natureza",
      },
      {
        referenceId: "emo-1",
        label: "Serenidade",
        nodeType: "EMOTION",
        occurrenceCount: 4,
        colorHex: "#67C9B1",
        categoryName: null,
      },
    ],
    edges: [{ sourceNodeId: "sym-1", targetNodeId: "emo-1", sharedEntriesCount: 3 }],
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

    httpMock.expectOne("http://localhost:8080/api/analytics/summary?period=MONTH").flush(criarResumo());
    httpMock.expectOne("http://localhost:8080/api/analytics/graph").flush(criarGrafo());

    await fixture.whenStable();

    const element = fixture.nativeElement as HTMLElement;
    expect(element.querySelector("[data-testid='kpi-total-entries']")?.textContent?.trim()).toBe("10");
    expect(element.querySelector("[data-testid='kpi-dream-count']")?.textContent?.trim()).toBe("7");
    expect(element.querySelector("[data-testid='kpi-reflection-count']")?.textContent?.trim()).toBe("3");
    expect(element.querySelector("[data-testid='analytics-rankings']")?.textContent).toContain("Oceano");
    expect(element.querySelector("[data-testid='analytics-rankings']")?.textContent).toContain("Serenidade");
    expect(element.querySelector("[data-testid='analytics-rankings']")?.textContent).toContain("#Noturno");
    expect(element.querySelectorAll("[data-testid='timeline-point']").length).toBe(2);
    expect(element.querySelector("[data-testid='graph-inspector']")).toBeTruthy();
  });

  it("deve recarregar summary e graph ao filtrar por período e limpar o recorte de datas", async () => {
    const fixture = TestBed.createComponent(AnalyticsComponent);
    fixture.detectChanges();

    httpMock.expectOne("http://localhost:8080/api/analytics/summary?period=MONTH").flush(criarResumo());
    httpMock.expectOne("http://localhost:8080/api/analytics/graph").flush(criarGrafo());
    await fixture.whenStable();

    const component = fixture.componentInstance;
    component.analyticsFilterFg.patchValue({
      dateRange: { start: "2026-11-01", end: "2026-12-15" },
      period: "WEEK",
    });

    httpMock
      .expectOne("http://localhost:8080/api/analytics/summary?startDate=2026-11-01&endDate=2026-12-15&period=WEEK")
      .flush({ ...criarResumo(), timelinePeriod: "WEEK" });
    httpMock
      .expectOne("http://localhost:8080/api/analytics/graph?startDate=2026-11-01&endDate=2026-12-15")
      .flush(criarGrafo());

    await fixture.whenStable();
    expect(component.hasDateRange()).toBe(true);

    component.onClearPeriod();

    httpMock.expectOne("http://localhost:8080/api/analytics/summary?period=WEEK").flush({
      ...criarResumo(),
      timelinePeriod: "WEEK",
    });
    httpMock.expectOne("http://localhost:8080/api/analytics/graph").flush(criarGrafo());

    await fixture.whenStable();
    expect(component.hasDateRange()).toBe(false);
  });
});
