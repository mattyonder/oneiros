import { provideZonelessChangeDetection } from "@angular/core";
import { TestBed } from "@angular/core/testing";
import { provideTransloco, Translation, TranslocoLoader } from "@jsverse/transloco";
import { Observable, of } from "rxjs";
import { DEFAULT_LANGUAGE, SUPPORTED_LANGUAGES } from "../../../core/i18n/supported-language.type";
import { ICooccurrenceGraphDto } from "../models/analytics-dto";
import { CooccurrenceGraphComponent } from "./cooccurrence-graph.component";

class GraphTranslocoLoader implements TranslocoLoader {
  getTranslation(): Observable<Translation> {
    return of({
      common: {
        loading: "Carregando...",
      },
      analytics: {
        graph: "Grafo de coocorrência",
        graphSubtitle: "Nós dimensionados pela frequência.",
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
        occurrences: "{{count}} ocorrência(s)",
        directConnections: "Conexões diretas",
        sharedEntries: "{{count}} entrada(s) em comum",
        noConnections: "Sem coocorrências.",
        visibleElements: "Elementos visíveis",
      },
    });
  }
}

function criarGrafoExemplo(): ICooccurrenceGraphDto {
  return {
    nodes: [
      {
        referenceId: "sym-1",
        label: "Oceano",
        nodeType: "SYMBOL",
        occurrenceCount: 6,
        colorHex: null,
        categoryName: "Natureza",
      },
      {
        referenceId: "emo-1",
        label: "Serenidade",
        nodeType: "EMOTION",
        occurrenceCount: 3,
        colorHex: "#38BDF8",
        categoryName: null,
      },
      {
        referenceId: "tag-1",
        label: "Noturno",
        nodeType: "TAG",
        occurrenceCount: 1,
        colorHex: null,
        categoryName: null,
      },
    ],
    edges: [
      { sourceNodeId: "sym-1", targetNodeId: "emo-1", sharedEntriesCount: 4 },
      { sourceNodeId: "sym-1", targetNodeId: "tag-1", sharedEntriesCount: 1 },
    ],
  };
}

describe("CooccurrenceGraphComponent", () => {
  beforeEach(() => {
    TestBed.configureTestingModule({
      imports: [CooccurrenceGraphComponent],
      providers: [
        provideZonelessChangeDetection(),
        provideTransloco({
          config: {
            availableLangs: [...SUPPORTED_LANGUAGES],
            defaultLang: DEFAULT_LANGUAGE,
          },
          loader: GraphTranslocoLoader,
        }),
      ],
    });
  });

  it("deve dimensionar nós pela frequência e arestas pelo peso de coocorrência no Cytoscape", async () => {
    const fixture = TestBed.createComponent(CooccurrenceGraphComponent);
    fixture.componentRef.setInput("graph", criarGrafoExemplo());
    await fixture.whenStable();

    const cy = fixture.componentInstance.getCytoscapeInstance();
    expect(cy).toBeTruthy();

    const oceanSize = cy!.getElementById("sym-1").data("size") as number;
    const tagSize = cy!.getElementById("tag-1").data("size") as number;
    const strongEdgeWidth = cy!.getElementById("sym-1__emo-1").data("width") as number;
    const weakEdgeWidth = cy!.getElementById("sym-1__tag-1").data("width") as number;

    expect(oceanSize).toBeGreaterThan(tagSize);
    expect(strongEdgeWidth).toBeGreaterThan(weakEdgeWidth);
  });

  it("deve filtrar por tipo de nó e inspecionar conexões ao selecionar um elemento", async () => {
    const fixture = TestBed.createComponent(CooccurrenceGraphComponent);
    fixture.componentRef.setInput("graph", criarGrafoExemplo());
    await fixture.whenStable();

    const element = fixture.nativeElement as HTMLElement;
    (element.querySelector("[data-testid='graph-node-chip-sym-1']") as HTMLButtonElement).click();
    await fixture.whenStable();

    const connectionsList = element.querySelector("[data-testid='graph-connections-list']") as HTMLElement;
    expect(connectionsList.textContent).toContain("Serenidade");
    expect(connectionsList.textContent).toContain("4 entrada(s) em comum");
    expect(connectionsList.textContent).toContain("Noturno");

    const cy = fixture.componentInstance.getCytoscapeInstance()!;
    expect(cy.getElementById("sym-1").hasClass("selected-node")).toBe(true);
    expect(cy.getElementById("sym-1__emo-1").hasClass("highlighted")).toBe(true);

    (element.querySelector("[data-testid='graph-filter-TAG']") as HTMLButtonElement).click();
    await fixture.whenStable();

    expect(fixture.componentInstance.filteredGraph().nodes.map((node) => node.referenceId)).toEqual(["sym-1", "emo-1"]);
    expect(element.querySelector("[data-testid='graph-connections-list']")?.textContent).not.toContain("Noturno");
  });
});
