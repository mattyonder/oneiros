import { provideHttpClient } from "@angular/common/http";
import { HttpTestingController, provideHttpClientTesting } from "@angular/common/http/testing";
import { provideZonelessChangeDetection } from "@angular/core";
import { TestBed } from "@angular/core/testing";
import { provideRouter } from "@angular/router";
import { provideTransloco, Translation, TranslocoLoader } from "@jsverse/transloco";
import { Observable, of } from "rxjs";
import { API_CONFIG } from "../../../core/config/api.config";
import { DEFAULT_LANGUAGE, SUPPORTED_LANGUAGES } from "../../../core/i18n/supported-language.type";
import { IConstellationEntryItemDto, IConstellationGraphDto } from "../models/analytics-dto";
import { DreamConstellationComponent } from "./dream-constellation.component";

class ConstellationTranslocoLoader implements TranslocoLoader {
  getTranslation(): Observable<Translation> {
    return of({
      common: { loading: "Carregando..." },
      ui: {
        clear: "Limpar",
        close: "Fechar",
        selectOption: "Selecione uma opção",
        searchOptions: "Buscar opções...",
        noOptions: "Nenhuma opção.",
      },
      entry: {
        dream: "Sonho",
        reflection: "Reflexão",
        untitledDream: "Sonho sem título",
        untitledReflection: "Reflexão sem título",
        statuses: { DRAFT: "Rascunho", PUBLISHED: "Publicado" },
      },
      emptyStates: {
        constellation: {
          title: "A constelação ainda está se formando",
          description: "Vincule símbolos e emoções.",
          action: "Explorar entradas",
        },
      },
      analytics: {
        nodesCount: "{{count}} nó(s)",
        edgesCount: "{{count}} conexão(ões)",
        clearSelection: "Limpar seleção",
        noConnections: "Sem coocorrências.",
        nodeTypes: {
          SYMBOL: "Símbolos",
          EMOTION: "Emoções",
          TAG: "Tags",
        },
        climate: {
          includeDrafts: "Incluir rascunhos",
        },
        constellation: {
          title: "Constelação centrada",
          subtitle: "Explore conexões ao redor de um nó.",
          centerLabel: "Elemento em foco",
          centerPlaceholder: "Escolher elemento",
          depthLabel: "Alcance orbital",
          depth1: "1º grau",
          depth2: "2º grau",
          minFrequencyLabel: "Frequência mínima",
          decreaseFrequency: "Reduzir frequência",
          increaseFrequency: "Aumentar frequência",
          historyLabel: "Histórico",
          previousFocus: "Voltar ao foco anterior",
          emptyTitle: "Constelação vazia",
          isolatedNotice: "Isolado em frequência {{minFrequency}}.",
          resetMinFrequency: "Reduzir frequência para 1",
          zoomOut: "Afastar",
          zoomIn: "Aproximar",
          recenter: "Recentralizar",
          canvasAria: "Constelação centrada em {{label}}",
          doubleClickHint: "Duplo toque para centralizar.",
          firstDegreeList: "Conexões de 1º grau",
          secondDegreeList: "Rede estendida de 2º grau",
          noSecondDegree: "Sem segundo grau.",
          focusShort: "Centralizar",
          centerOnNode: "Centralizar em {{label}}",
          centerEntriesLabel: "Entradas do elemento em foco",
          sharedEntriesLabel: "Entradas em comum",
          openInTimeline: "Ver na linha do tempo",
          noLinkedEntries: "Nenhuma entrada.",
          nodeAria: "{{label}}, {{type}}, grau {{degree}}, {{count}}",
          edgeAria: "{{source}} e {{target}}, {{weight}}",
        },
      },
      error: { unexpected: "Erro inesperado." },
    });
  }
}

function criarConstelacao(overrides: Partial<IConstellationGraphDto> = {}): IConstellationGraphDto {
  const farol = {
    id: "sym-1",
    referenceId: "sym-1",
    key: "SYMBOL:sym-1",
    type: "SYMBOL" as const,
    nodeType: "SYMBOL" as const,
    label: "Farol",
    occurrenceCount: 3,
    degree: 0,
    connectionWeight: 3,
    categoryName: "Lugares",
    colorHex: null,
    quadrant: null,
    glyph: null,
  };
  const serenidade = {
    id: "emo-1",
    referenceId: "emo-1",
    key: "EMOTION:emo-1",
    type: "EMOTION" as const,
    nodeType: "EMOTION" as const,
    label: "Serenidade",
    occurrenceCount: 2,
    degree: 1,
    connectionWeight: 2,
    categoryName: null,
    colorHex: "#67C9B1",
    quadrant: "LOW_ENERGY_POSITIVE" as const,
    glyph: "circle",
  };
  return {
    center: farol,
    depth: 1,
    minFrequency: 1,
    limit: 24,
    availableNodes: [farol, serenidade],
    nodes: [farol, serenidade],
    edges: [
      {
        sourceKey: "EMOTION:emo-1",
        targetKey: "SYMBOL:sym-1",
        sourceNodeId: "emo-1",
        targetNodeId: "sym-1",
        sourceType: "EMOTION",
        targetType: "SYMBOL",
        weight: 2,
        sharedEntriesCount: 2,
        degree: 1,
      },
    ],
    ...overrides,
  };
}

function criarEntradasVinculadas(): IConstellationEntryItemDto[] {
  return [
    {
      id: "entry-99",
      title: "Farol no horizonte",
      occurredAt: "2026-12-20",
      entryType: "DREAM",
      entryStatus: "PUBLISHED",
      excerpt: "Observava o farol sobre águas calmas.",
      symbols: ["Farol"],
      emotions: [
        {
          id: "emo-1",
          name: "Serenidade",
          colorHex: "#67C9B1",
          quadrant: "LOW_ENERGY_POSITIVE",
          glyph: "circle",
        },
      ],
      tags: [],
    },
  ];
}

describe("DreamConstellationComponent", () => {
  let httpMock: HttpTestingController;

  beforeEach(async () => {
    await TestBed.configureTestingModule({
      imports: [DreamConstellationComponent],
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
          loader: ConstellationTranslocoLoader,
        }),
      ],
    }).compileComponents();

    httpMock = TestBed.inject(HttpTestingController);
  });

  afterEach(() => {
    httpMock.verify();
  });

  it("deve renderizar constelação orbital, alternar grau, ajustar minFrequency, focar vizinho e abrir rota de detalhe das entradas", async () => {
    const fixture = TestBed.createComponent(DreamConstellationComponent);
    fixture.detectChanges();

    const initialGraphReq = httpMock.expectOne((req) => req.url === "http://localhost:8080/api/analytics/graph");
    expect(initialGraphReq.request.params.get("depth")).toBe("1");
    expect(initialGraphReq.request.params.get("minFrequency")).toBe("1");
    initialGraphReq.flush(criarConstelacao());

    const initialEntriesReq = httpMock.expectOne(
      (req) => req.url === "http://localhost:8080/api/analytics/graph/entries"
    );
    expect(initialEntriesReq.request.params.get("nodeType")).toBe("SYMBOL");
    expect(initialEntriesReq.request.params.get("nodeId")).toBe("sym-1");
    initialEntriesReq.flush(criarEntradasVinculadas());
    await fixture.whenStable();

    const el = fixture.nativeElement as HTMLElement;
    expect(el.querySelector('[data-testid="constellation-svg"]')).not.toBeNull();
    expect(el.querySelector('[data-testid="constellation-legend"]')).not.toBeNull();
    expect(el.querySelector("oneiros-emotion-glyph")).not.toBeNull();

    const entryLink = el.querySelector('[data-testid="constellation-entry-link"]') as HTMLAnchorElement;
    expect(entryLink).not.toBeNull();
    expect(entryLink.getAttribute("href")).toBe("/entries/entry-99");

    const component = fixture.componentInstance;
    component.onChangeDepth(2);
    const depth2Req = httpMock.expectOne((req) => req.url === "http://localhost:8080/api/analytics/graph");
    expect(depth2Req.request.params.get("depth")).toBe("2");
    depth2Req.flush(criarConstelacao({ depth: 2 }));
    httpMock
      .expectOne((req) => req.url === "http://localhost:8080/api/analytics/graph/entries")
      .flush(criarEntradasVinculadas());
    await fixture.whenStable();

    (el.querySelector('[data-testid="constellation-min-freq-inc"]') as HTMLButtonElement).click();
    const minFreqReq = httpMock.expectOne((req) => req.url === "http://localhost:8080/api/analytics/graph");
    expect(minFreqReq.request.params.get("minFrequency")).toBe("2");
    minFreqReq.flush(
      criarConstelacao({
        minFrequency: 2,
        nodes: [criarConstelacao().center!],
        edges: [],
      })
    );
    httpMock
      .expectOne((req) => req.url === "http://localhost:8080/api/analytics/graph/entries")
      .flush(criarEntradasVinculadas());
    await fixture.whenStable();

    expect(el.querySelector('[data-testid="constellation-isolated-state"]')).not.toBeNull();
    (el.querySelector('[data-testid="constellation-reset-frequency"]') as HTMLButtonElement).click();
    const resetReq = httpMock.expectOne((req) => req.url === "http://localhost:8080/api/analytics/graph");
    expect(resetReq.request.params.get("minFrequency")).toBe("1");
    resetReq.flush(criarConstelacao());
    httpMock
      .expectOne((req) => req.url === "http://localhost:8080/api/analytics/graph/entries")
      .flush(criarEntradasVinculadas());
    await fixture.whenStable();

    (el.querySelector('[data-testid="constellation-center-neighbor-emo-1"]') as HTMLButtonElement).click();
    const recenterReq = httpMock.expectOne((req) => req.url === "http://localhost:8080/api/analytics/graph");
    expect(recenterReq.request.params.get("centerType")).toBe("EMOTION");
    expect(recenterReq.request.params.get("centerId")).toBe("emo-1");
    const emotionCenter = criarConstelacao().nodes[1];
    recenterReq.flush(
      criarConstelacao({
        center: { ...emotionCenter, degree: 0 },
        nodes: [{ ...emotionCenter, degree: 0 }],
        edges: [],
      })
    );
    httpMock
      .expectOne((req) => req.url === "http://localhost:8080/api/analytics/graph/entries")
      .flush(criarEntradasVinculadas());
    await fixture.whenStable();

    expect(el.querySelector('[data-testid="constellation-history"]')).not.toBeNull();
  });

  it("deve exibir estado vazio acolhedor quando o usuário ainda não possuir nós na constelação", async () => {
    const fixture = TestBed.createComponent(DreamConstellationComponent);
    fixture.detectChanges();

    httpMock
      .expectOne((req) => req.url === "http://localhost:8080/api/analytics/graph")
      .flush({
        center: null,
        depth: 1,
        minFrequency: 1,
        limit: 24,
        availableNodes: [],
        nodes: [],
        edges: [],
      });
    await fixture.whenStable();

    const el = fixture.nativeElement as HTMLElement;
    expect(el.querySelector('[data-testid="constellation-empty-state"]')).not.toBeNull();
  });
});
