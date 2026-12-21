import { provideHttpClient } from "@angular/common/http";
import { HttpTestingController, provideHttpClientTesting } from "@angular/common/http/testing";
import { provideZonelessChangeDetection } from "@angular/core";
import { TestBed } from "@angular/core/testing";
import { provideRouter } from "@angular/router";
import { provideTransloco, Translation, TranslocoLoader } from "@jsverse/transloco";
import { Observable, of } from "rxjs";
import { API_CONFIG } from "../../../core/config/api.config";
import { DEFAULT_LANGUAGE, SUPPORTED_LANGUAGES } from "../../../core/i18n/supported-language.type";
import { IWeeklySummaryDto } from "../models/analytics-dto";
import { WeeklySummaryComponent } from "./weekly-summary.component";

class WeeklySummaryTranslocoLoader implements TranslocoLoader {
  getTranslation(): Observable<Translation> {
    return of({
      common: { loading: "Carregando..." },
      nav: { quickCapture: "Captura Liminar" },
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
      analytics: {
        occurrences: "{{count}} ocorrência(s)",
        emptyRanking: "Sem ocorrências.",
        climate: {
          includeDrafts: "Incluir rascunhos",
        },
        weekly: {
          title: "Resumo semanal objetivo",
          subtitle: "Panorama factual da semana.",
          previousWeek: "Semana anterior",
          nextWeek: "Próxima semana",
          currentWeek: "Semana atual",
          emptyTitle: "Semana ainda sem registros",
          emptyDescription: "Registre sonhos para acompanhar sua constância.",
          synthesisBase:
            "Nesta semana você registrou {{entries}} entrada(s) e manteve {{activeDays}} dia(s) de constância.",
          synthesisTopSymbol: "O símbolo mais frequente foi {{name}} ({{count}} registro(s)).",
          synthesisTopEmotion: "A emoção mais presente foi {{name}} ({{count}} registro(s)).",
          entries: "Entradas na semana",
          typeBreakdown: "{{dreams}} sonho(s) · {{reflections}} reflexão(ões)",
          consistency: "Dias de prática",
          recallIncluded: "Inclui {{count}} dia(s) sem lembrança",
          averageClarity: "Média de clareza",
          clarityHint: "Entre sonhos com clareza informada",
          recurrencesTitle: "Recorrências",
          recurrencesHint: "Elementos em duas ou mais entradas",
          topSymbols: "Símbolos da semana",
          topEmotions: "Emoções da semana",
          quadrantShare: "Distribuição por quadrante",
          detectedRecurrences: "Recorrências objetivas da semana",
          entriesCountShort: "{{count}} entrada(s)",
        },
      },
      error: { unexpected: "Erro inesperado." },
    });
  }
}

function criarResumoSemanal(overrides: Partial<IWeeklySummaryDto> = {}): IWeeklySummaryDto {
  return {
    startDate: "2026-12-14",
    endDate: "2026-12-20",
    totalEntries: 4,
    dreamCount: 3,
    reflectionCount: 1,
    draftCount: 0,
    recallLogCount: 1,
    activeDaysCount: 5,
    averageClarity: 4.3,
    previousWeekTotalEntries: 2,
    entriesDelta: 2,
    previousWeekActiveDays: 3,
    previousWeekRecallLogs: 0,
    topSymbols: [{ id: "sym-1", name: "Oceano", categoryName: "Natureza", occurrenceCount: 3 }],
    topEmotions: [
      {
        id: "emo-1",
        name: "Serenidade",
        colorHex: "#67C9B1",
        glyph: "circle",
        quadrant: "LOW_ENERGY_POSITIVE",
        occurrenceCount: 2,
      },
    ],
    topTags: [{ id: "tag-1", name: "Noturno", occurrenceCount: 2 }],
    quadrants: [
      { quadrant: "HIGH_ENERGY_POSITIVE", occurrenceCount: 0, percentage: 0 },
      { quadrant: "HIGH_ENERGY_NEGATIVE", occurrenceCount: 0, percentage: 0 },
      { quadrant: "LOW_ENERGY_NEGATIVE", occurrenceCount: 0, percentage: 0 },
      { quadrant: "LOW_ENERGY_POSITIVE", occurrenceCount: 2, percentage: 100 },
    ],
    unassignedEmotionCount: 0,
    recurrences: [
      {
        itemType: "SYMBOL",
        referenceId: "sym-1",
        name: "Oceano",
        categoryName: "Natureza",
        colorHex: null,
        glyph: null,
        quadrant: null,
        occurrenceCount: 3,
      },
    ],
    ...overrides,
  };
}

describe("WeeklySummaryComponent", () => {
  let httpMock: HttpTestingController;

  beforeEach(async () => {
    await TestBed.configureTestingModule({
      imports: [WeeklySummaryComponent],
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
          loader: WeeklySummaryTranslocoLoader,
        }),
      ],
    }).compileComponents();

    httpMock = TestBed.inject(HttpTestingController);
  });

  afterEach(() => {
    httpMock.verify();
  });

  it("deve exibir métricas objetivas, variação numérica, recorrências, síntese factual e navegar entre semanas até estado vazio", async () => {
    const fixture = TestBed.createComponent(WeeklySummaryComponent);
    fixture.detectChanges();

    const initialReq = httpMock.expectOne((req) => req.url === "http://localhost:8080/api/analytics/weekly-summary");
    const currentWeekStart = initialReq.request.params.get("weekStart")!;
    initialReq.flush(criarResumoSemanal());
    await fixture.whenStable();

    const el = fixture.nativeElement as HTMLElement;
    expect(el.querySelector('[data-testid="weekly-total-entries"]')?.textContent?.trim()).toBe("4");
    expect(el.querySelector('[data-testid="weekly-entries-delta"]')?.textContent?.trim()).toBe("+2");
    expect(el.querySelector('[data-testid="weekly-active-days"]')?.textContent?.trim()).toBe("5/7");
    expect(el.querySelector('[data-testid="weekly-factual-synthesis"]')?.textContent).toContain("Oceano");
    expect(el.querySelector('[data-testid="weekly-recurrences-list"]')?.textContent).toContain("Oceano");
    expect(el.querySelector("oneiros-emotion-glyph")).not.toBeNull();

    (el.querySelector('[data-testid="weekly-prev-button"]') as HTMLButtonElement).click();
    const prevReq = httpMock.expectOne((req) => req.url === "http://localhost:8080/api/analytics/weekly-summary");
    expect(prevReq.request.params.get("weekStart")).not.toBe(currentWeekStart);
    prevReq.flush(
      criarResumoSemanal({
        totalEntries: 0,
        dreamCount: 0,
        reflectionCount: 0,
        recallLogCount: 0,
        activeDaysCount: 0,
        averageClarity: null,
        topSymbols: [],
        topEmotions: [],
        topTags: [],
        recurrences: [],
      })
    );
    await fixture.whenStable();

    expect(el.querySelector('[data-testid="weekly-empty-state"]')).not.toBeNull();
  });
});
