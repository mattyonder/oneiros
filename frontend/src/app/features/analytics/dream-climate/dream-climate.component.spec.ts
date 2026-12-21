import { provideHttpClient } from "@angular/common/http";
import { HttpTestingController, provideHttpClientTesting } from "@angular/common/http/testing";
import { provideZonelessChangeDetection } from "@angular/core";
import { TestBed } from "@angular/core/testing";
import { provideRouter } from "@angular/router";
import { provideTransloco, Translation, TranslocoLoader } from "@jsverse/transloco";
import { Observable, of } from "rxjs";
import { API_CONFIG } from "../../../core/config/api.config";
import { DEFAULT_LANGUAGE, SUPPORTED_LANGUAGES } from "../../../core/i18n/supported-language.type";
import { IDreamClimateDto } from "../models/analytics-dto";
import { DreamClimateComponent } from "./dream-climate.component";

class DreamClimateTranslocoLoader implements TranslocoLoader {
  getTranslation(): Observable<Translation> {
    return of({
      common: {
        loading: "Carregando...",
        close: "Fechar",
      },
      nav: {
        quickCapture: "Captura Liminar",
      },
      ui: {
        date: {
          previousMonth: "Mês anterior",
          nextMonth: "Próximo mês",
        },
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
      analytics: {
        climate: {
          title: "Clima onírico mensal",
          subtitle: "Distribuição emocional do mês.",
          currentMonth: "Mês atual",
          entriesCount: "{{count}} entrada(s)",
          activeDaysCount: "{{count}} dia(s) ativo(s)",
          recallLogsCount: "{{count}} dia(s) sem lembrança",
          includeDrafts: "Incluir rascunhos",
          emptyTitle: "Nenhum clima registrado neste mês",
          emptyDescription: "Registre sonhos para ver a tapeçaria.",
          legendTitle: "Legenda emocional do mês",
          noRecallLegend: "Não lembrei hoje",
          noEmotionLegend: "Entrada sem emoção vinculada",
          selectDayHint: "Toque em um dia com atividade.",
          dayEntryCount: "{{count}} entrada(s) neste dia",
          dayNoEmotions: "Sem emoções.",
          openDayEntries: "Abrir entradas deste dia",
          dayAriaWithQuadrant: "{{date}}, {{count}} entrada(s), quadrante {{quadrant}}, emoção {{emotion}}",
          dayAriaRecallOnly: "{{date}}, marcado como Não lembrei hoje",
          dayAriaEntriesOnly: "{{date}}, {{count}} entrada(s)",
          dayAriaEmpty: "{{date}}, sem registros",
        },
      },
      error: {
        unexpected: "Erro inesperado.",
      },
    });
  }
}

function criarClima(month: string, overrides: Partial<IDreamClimateDto> = {}): IDreamClimateDto {
  return {
    month,
    startDate: `${month}-01`,
    endDate: `${month}-28`,
    totalEntries: 2,
    totalDreamEntries: 2,
    totalReflectionEntries: 0,
    totalRecallLogs: 1,
    activeDays: 2,
    days: [
      {
        date: `${month}-10`,
        entryCount: 2,
        hasRecallLog: false,
        dominantQuadrant: "LOW_ENERGY_POSITIVE",
        dominantEmotion: {
          id: "emo-1",
          name: "Serenidade",
          colorHex: "#67C9B1",
          glyph: "circle",
          quadrant: "LOW_ENERGY_POSITIVE",
          occurrenceCount: 2,
        },
        quadrantCounts: {
          HIGH_ENERGY_POSITIVE: 0,
          HIGH_ENERGY_NEGATIVE: 0,
          LOW_ENERGY_NEGATIVE: 0,
          LOW_ENERGY_POSITIVE: 2,
        },
        emotions: [
          {
            id: "emo-1",
            name: "Serenidade",
            colorHex: "#67C9B1",
            glyph: "circle",
            quadrant: "LOW_ENERGY_POSITIVE",
            occurrenceCount: 2,
          },
        ],
      },
      {
        date: `${month}-12`,
        entryCount: 0,
        hasRecallLog: true,
        dominantQuadrant: null,
        dominantEmotion: null,
        quadrantCounts: {
          HIGH_ENERGY_POSITIVE: 0,
          HIGH_ENERGY_NEGATIVE: 0,
          LOW_ENERGY_NEGATIVE: 0,
          LOW_ENERGY_POSITIVE: 0,
        },
        emotions: [],
      },
    ],
    quadrantDistribution: [
      { quadrant: "HIGH_ENERGY_POSITIVE", occurrenceCount: 0, percentage: 0 },
      { quadrant: "HIGH_ENERGY_NEGATIVE", occurrenceCount: 0, percentage: 0 },
      { quadrant: "LOW_ENERGY_NEGATIVE", occurrenceCount: 0, percentage: 0 },
      { quadrant: "LOW_ENERGY_POSITIVE", occurrenceCount: 2, percentage: 100 },
    ],
    unassignedEmotionCount: 0,
    ...overrides,
  };
}

describe("DreamClimateComponent", () => {
  let httpMock: HttpTestingController;

  beforeEach(async () => {
    await TestBed.configureTestingModule({
      imports: [DreamClimateComponent],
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
          loader: DreamClimateTranslocoLoader,
        }),
      ],
    }).compileComponents();

    httpMock = TestBed.inject(HttpTestingController);
  });

  afterEach(() => {
    httpMock.verify();
  });

  it("deve renderizar grade mensal acessível com glifo, marcação de recall_logs, detalhe interativo do dia e troca de mês", async () => {
    const fixture = TestBed.createComponent(DreamClimateComponent);
    fixture.detectChanges();

    const initialReq = httpMock.expectOne((req) => req.url === "http://localhost:8080/api/analytics/climate");
    const currentMonth = initialReq.request.params.get("month")!;
    initialReq.flush(criarClima(currentMonth));
    await fixture.whenStable();

    const el = fixture.nativeElement as HTMLElement;
    const activeDays = el.querySelectorAll('[data-testid="climate-active-day"]');
    expect(activeDays.length).toBe(2);

    const emotionDayBtn = el.querySelector(`[data-date="${currentMonth}-10"]`) as HTMLButtonElement;
    expect(emotionDayBtn).not.toBeNull();
    expect(emotionDayBtn.querySelector("oneiros-emotion-glyph")).not.toBeNull();
    expect(emotionDayBtn.getAttribute("aria-label")).toContain("Serenidade");

    const recallDayBtn = el.querySelector(`[data-date="${currentMonth}-12"]`) as HTMLButtonElement;
    expect(recallDayBtn.querySelector('[data-testid="climate-recall-marker"]')).not.toBeNull();
    expect(recallDayBtn.getAttribute("aria-label")).toContain("Não lembrei hoje");

    emotionDayBtn.click();
    await fixture.whenStable();

    const detailPanel = el.querySelector('[data-testid="climate-day-detail"]');
    expect(detailPanel?.textContent).toContain("Serenidade");
    const timelineLink = el.querySelector('[data-testid="climate-day-timeline-link"]') as HTMLAnchorElement;
    expect(timelineLink.getAttribute("href")).toContain(`startDate=${currentMonth}-10`);
    expect(timelineLink.getAttribute("href")).toContain(`endDate=${currentMonth}-10`);

    (el.querySelector('[data-testid="climate-prev-month"]') as HTMLButtonElement).click();
    const prevReq = httpMock.expectOne((req) => req.url === "http://localhost:8080/api/analytics/climate");
    expect(prevReq.request.params.get("month")).not.toBe(currentMonth);
    prevReq.flush(
      criarClima(prevReq.request.params.get("month")!, {
        totalEntries: 0,
        totalDreamEntries: 0,
        totalRecallLogs: 0,
        activeDays: 0,
        days: [],
      })
    );
    await fixture.whenStable();

    expect(el.querySelector('[data-testid="climate-empty-state"]')).not.toBeNull();
  });
});
