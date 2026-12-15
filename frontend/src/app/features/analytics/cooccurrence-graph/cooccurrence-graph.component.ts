import { NgClass } from "@angular/common";
import { Component, computed, DestroyRef, effect, ElementRef, inject, input, signal, viewChild } from "@angular/core";
import { TranslocoPipe } from "@jsverse/transloco";
import cytoscape, { Core, ElementDefinition } from "cytoscape";
import { GRAPH_NODE_TYPES, GraphNodeType, ICooccurrenceGraphDto, IGraphNodeDto } from "../models/analytics-dto";
import {
  calculateEdgeWidth,
  calculateNodeDiameter,
  filterGraphByNodeTypes,
  findNodeConnections,
  INodeConnection,
  resolveNodeColor,
} from "../utils/cooccurrence-graph.util";

@Component({
  selector: "oneiros-cooccurrence-graph",
  standalone: true,
  imports: [NgClass, TranslocoPipe],
  template: `
    <section class="flex flex-col gap-4 rounded-2xl border border-slate-800 bg-slate-900/70 p-5 sm:p-6">
      <div class="flex flex-col gap-3 sm:flex-row sm:items-start sm:justify-between">
        <div class="flex flex-col gap-1">
          <h2 class="text-lg font-semibold text-slate-100">{{ "analytics.graph" | transloco }}</h2>
          <p class="text-xs text-slate-400">{{ "analytics.graphSubtitle" | transloco }}</p>
        </div>

        <div class="flex flex-wrap items-center gap-2">
          <span class="text-xs text-slate-400">
            {{ "analytics.nodesCount" | transloco: { count: filteredGraph().nodes.length } }} ·
            {{ "analytics.edgesCount" | transloco: { count: filteredGraph().edges.length } }}
          </span>
          <button
            type="button"
            class="rounded-lg border border-slate-700 px-3 py-1.5 text-xs font-medium text-slate-200 transition-colors hover:bg-slate-800 disabled:cursor-not-allowed disabled:opacity-40"
            [disabled]="filteredGraph().nodes.length === 0"
            (click)="onFitGraph()">
            {{ "analytics.fitGraph" | transloco }}
          </button>
        </div>
      </div>

      <div class="flex flex-wrap items-center justify-between gap-3 border-t border-slate-800 pt-4">
        <div
          class="flex flex-wrap items-center gap-2"
          role="group"
          [attr.aria-label]="'analytics.filterNodeTypes' | transloco">
          @for (nodeType of nodeTypes; track nodeType) {
            <button
              type="button"
              [attr.data-testid]="'graph-filter-' + nodeType"
              class="inline-flex items-center gap-2 rounded-lg border px-3 py-1.5 text-xs font-medium transition-colors"
              [ngClass]="{
                'border-indigo-500 bg-indigo-600/20 text-indigo-100': isNodeTypeActive(nodeType),
                'border-slate-700 bg-slate-950 text-slate-400 hover:bg-slate-800': !isNodeTypeActive(nodeType),
              }"
              [attr.aria-pressed]="isNodeTypeActive(nodeType)"
              (click)="onToggleNodeType(nodeType)">
              <span
                class="h-2.5 w-2.5 shrink-0 rounded-full"
                [ngClass]="{
                  'bg-indigo-500': nodeType === 'SYMBOL',
                  'bg-slate-400': nodeType === 'EMOTION',
                  'bg-emerald-500': nodeType === 'TAG',
                }"></span>
              <span>{{ "analytics.nodeTypes." + nodeType | transloco }}</span>
            </button>
          }
        </div>

        @if (selectedNode()) {
          <button
            type="button"
            data-testid="graph-clear-selection"
            class="rounded-lg border border-slate-700 px-3 py-1.5 text-xs font-medium text-slate-300 transition-colors hover:bg-slate-800"
            (click)="onClearSelection()">
            {{ "analytics.clearSelection" | transloco }}
          </button>
        }
      </div>

      @if (loading()) {
        <p class="py-16 text-center text-sm text-slate-400">{{ "common.loading" | transloco }}</p>
      } @else if (filteredGraph().nodes.length === 0) {
        <p
          class="rounded-xl border border-dashed border-slate-800 py-14 text-center text-sm text-slate-400"
          data-testid="graph-empty-state">
          {{ "analytics.emptyGraph" | transloco }}
        </p>
      } @else {
        <div class="grid gap-4 lg:grid-cols-3">
          <div
            #graphContainer
            data-testid="cytoscape-canvas"
            class="h-[26rem] w-full rounded-xl border border-slate-800 bg-slate-950/90 lg:col-span-2"></div>

          <aside
            class="flex flex-col gap-4 rounded-xl border border-slate-800 bg-slate-950/70 p-4"
            data-testid="graph-inspector">
            <h3 class="text-sm font-semibold text-slate-100">{{ "analytics.inspectorTitle" | transloco }}</h3>

            @if (selectedNode(); as current) {
              <div class="flex flex-col gap-2 rounded-lg border border-indigo-900/60 bg-indigo-950/30 p-3">
                <div class="flex items-center gap-2">
                  <span class="h-3 w-3 shrink-0 rounded-full" [style.backgroundColor]="resolveColor(current)"></span>
                  <span class="min-w-0 flex-auto break-words text-sm font-semibold text-slate-100">
                    {{ current.label }}
                  </span>
                </div>
                <div class="flex flex-wrap items-center gap-2 text-xs text-slate-300">
                  <span class="rounded-md border border-slate-700 bg-slate-900 px-2 py-0.5">
                    {{ "analytics.nodeTypes." + current.nodeType | transloco }}
                  </span>
                  @if (current.categoryName) {
                    <span class="rounded-md border border-slate-800 bg-slate-900 px-2 py-0.5 text-slate-400">
                      {{ current.categoryName }}
                    </span>
                  }
                  <span class="text-slate-400">
                    {{ "analytics.occurrences" | transloco: { count: current.occurrenceCount } }}
                  </span>
                </div>
              </div>

              <div class="flex flex-col gap-2">
                <h4 class="text-xs font-semibold uppercase tracking-wide text-slate-400">
                  {{ "analytics.directConnections" | transloco }}
                </h4>
                <div class="flex max-h-56 flex-col gap-1.5 overflow-y-auto" data-testid="graph-connections-list">
                  @for (connection of selectedConnections(); track connection.node.referenceId) {
                    <button
                      type="button"
                      class="flex items-center justify-between gap-2 rounded-lg border border-slate-800 bg-slate-900/80 px-3 py-2 text-left text-xs transition-colors hover:border-indigo-500/70 hover:bg-slate-900"
                      (click)="onSelectNode(connection.node.referenceId)">
                      <span class="flex min-w-0 items-center gap-2">
                        <span
                          class="h-2.5 w-2.5 shrink-0 rounded-full"
                          [style.backgroundColor]="resolveColor(connection.node)"></span>
                        <span class="truncate font-medium text-slate-200">{{ connection.node.label }}</span>
                      </span>
                      <span class="shrink-0 text-indigo-300">
                        {{ "analytics.sharedEntries" | transloco: { count: connection.sharedEntriesCount } }}
                      </span>
                    </button>
                  } @empty {
                    <p class="text-xs text-slate-500">{{ "analytics.noConnections" | transloco }}</p>
                  }
                </div>
              </div>
            } @else {
              <p class="text-xs leading-relaxed text-slate-400">{{ "analytics.inspectorHint" | transloco }}</p>
            }

            <div class="flex flex-col gap-2 border-t border-slate-800 pt-3">
              <h4 class="text-xs font-semibold uppercase tracking-wide text-slate-400">
                {{ "analytics.visibleElements" | transloco }}
              </h4>
              <div class="flex max-h-40 flex-wrap gap-1.5 overflow-y-auto">
                @for (node of sortedVisibleNodes(); track node.referenceId) {
                  <button
                    type="button"
                    [attr.data-testid]="'graph-node-chip-' + node.referenceId"
                    class="inline-flex items-center gap-1.5 rounded-md border px-2.5 py-1 text-xs transition-colors"
                    [ngClass]="{
                      'border-indigo-500 bg-indigo-600 text-white': selectedNodeId() === node.referenceId,
                      'border-slate-800 bg-slate-900 text-slate-300 hover:bg-slate-800':
                        selectedNodeId() !== node.referenceId,
                    }"
                    (click)="onSelectNode(node.referenceId)">
                    <span class="h-2 w-2 shrink-0 rounded-full" [style.backgroundColor]="resolveColor(node)"></span>
                    <span>{{ node.label }}</span>
                    <span class="opacity-70">({{ node.occurrenceCount }})</span>
                  </button>
                }
              </div>
            </div>
          </aside>
        </div>
      }
    </section>
  `,
  host: {
    class: "block w-full",
  },
})
export class CooccurrenceGraphComponent {
  readonly nodeTypes = GRAPH_NODE_TYPES;

  graph = input<ICooccurrenceGraphDto | null>(null);
  loading = input<boolean>(false);

  graphContainer = viewChild<ElementRef<HTMLDivElement>>("graphContainer");

  activeNodeTypes = signal<GraphNodeType[]>([...GRAPH_NODE_TYPES]);
  selectedNodeId = signal<string | null>(null);

  filteredGraph = computed<ICooccurrenceGraphDto>(() => {
    const current = this.graph();
    if (!current) return { nodes: [], edges: [] };

    return filterGraphByNodeTypes(current, this.activeNodeTypes());
  });

  selectedNode = computed<IGraphNodeDto | null>(() => {
    const nodeId = this.selectedNodeId();
    if (!nodeId) return null;

    return this.filteredGraph().nodes.find((node) => node.referenceId === nodeId) ?? null;
  });

  selectedConnections = computed<INodeConnection[]>(() => {
    const node = this.selectedNode();
    if (!node) return [];

    const current = this.filteredGraph();

    return findNodeConnections(node.referenceId, current.nodes, current.edges);
  });

  sortedVisibleNodes = computed<IGraphNodeDto[]>(() =>
    [...this.filteredGraph().nodes].sort(
      (a, b) => b.occurrenceCount - a.occurrenceCount || a.label.localeCompare(b.label)
    )
  );

  #cy: Core | null = null;
  readonly #destroyRef = inject(DestroyRef);

  constructor() {
    this.#destroyRef.onDestroy(() => this.#destroyGraph());

    effect(() => {
      const container = this.graphContainer()?.nativeElement ?? null;
      const currentGraph = this.filteredGraph();
      const isLoading = this.loading();

      if (isLoading || currentGraph.nodes.length === 0) {
        this.#destroyGraph();
        return;
      }

      this.#renderGraph(container, currentGraph);
      this.#applySelectionHighlight(this.selectedNodeId());
    });

    effect(() => {
      this.#applySelectionHighlight(this.selectedNodeId());
    });
  }

  isNodeTypeActive(nodeType: GraphNodeType): boolean {
    return this.activeNodeTypes().includes(nodeType);
  }

  onToggleNodeType(nodeType: GraphNodeType): void {
    this.activeNodeTypes.update((current) =>
      current.includes(nodeType) ? current.filter((item) => item !== nodeType) : [...current, nodeType]
    );

    const selected = this.selectedNodeId();
    if (selected && !this.filteredGraph().nodes.some((node) => node.referenceId === selected)) {
      this.selectedNodeId.set(null);
    }
  }

  onSelectNode(nodeId: string): void {
    this.selectedNodeId.set(nodeId);
  }

  onClearSelection(): void {
    this.selectedNodeId.set(null);
  }

  onFitGraph(): void {
    this.#cy?.fit(undefined, 24);
  }

  resolveColor(node: IGraphNodeDto): string {
    return resolveNodeColor(node);
  }

  getCytoscapeInstance(): Core | null {
    return this.#cy;
  }

  #renderGraph(container: HTMLDivElement | null, graph: ICooccurrenceGraphDto): void {
    this.#destroyGraph();

    const maxOccurrence = Math.max(1, ...graph.nodes.map((node) => node.occurrenceCount));
    const maxShared = Math.max(1, ...graph.edges.map((edge) => edge.sharedEntriesCount));

    const nodeElements: ElementDefinition[] = graph.nodes.map((node) => ({
      data: {
        id: node.referenceId,
        label: node.label,
        nodeType: node.nodeType,
        occurrenceCount: node.occurrenceCount,
        size: calculateNodeDiameter(node.occurrenceCount, maxOccurrence),
        color: resolveNodeColor(node),
      },
    }));

    const edgeElements: ElementDefinition[] = graph.edges.map((edge) => ({
      data: {
        id: `${edge.sourceNodeId}__${edge.targetNodeId}`,
        source: edge.sourceNodeId,
        target: edge.targetNodeId,
        sharedEntriesCount: edge.sharedEntriesCount,
        width: calculateEdgeWidth(edge.sharedEntriesCount, maxShared),
      },
    }));

    const canMountCanvas = Boolean(container) && this.#supportsCanvas();

    this.#cy = cytoscape({
      container: canMountCanvas ? container : undefined,
      headless: !canMountCanvas,
      elements: [...nodeElements, ...edgeElements],
      style: [
        {
          selector: "node",
          style: {
            width: "data(size)",
            height: "data(size)",
            "background-color": "data(color)",
            label: "data(label)",
            color: "#e2e8f0",
            "font-size": 11,
            "text-valign": "bottom",
            "text-halign": "center",
            "text-margin-y": 6,
            "border-width": 2,
            "border-color": "#0f172a",
          },
        },
        {
          selector: "node.selected-node",
          style: {
            "border-width": 3,
            "border-color": "#f8fafc",
          },
        },
        {
          selector: "node.dimmed",
          style: {
            opacity: 0.25,
          },
        },
        {
          selector: "edge",
          style: {
            width: "data(width)",
            "line-color": "#64748b",
            opacity: 0.55,
            "curve-style": "bezier",
          },
        },
        {
          selector: "edge.highlighted",
          style: {
            "line-color": "#818cf8",
            opacity: 0.95,
          },
        },
        {
          selector: "edge.dimmed",
          style: {
            opacity: 0.12,
          },
        },
      ],
      layout: {
        name: graph.edges.length > 0 ? "cose" : "circle",
        animate: false,
        padding: 24,
      },
    });

    this.#cy.on("tap", "node", (event) => {
      this.onSelectNode(event.target.id());
    });

    this.#cy.on("tap", (event) => {
      if (event.target === this.#cy) {
        this.onClearSelection();
      }
    });
  }

  #applySelectionHighlight(selectedId: string | null): void {
    if (!this.#cy) return;

    this.#cy.elements().removeClass("dimmed highlighted selected-node");
    if (!selectedId) return;

    const target = this.#cy.getElementById(selectedId);
    if (target.empty()) return;

    const neighborhood = target.closedNeighborhood();
    this.#cy.elements().difference(neighborhood).addClass("dimmed");
    target.connectedEdges().addClass("highlighted");
    target.addClass("selected-node");
  }

  #destroyGraph(): void {
    if (!this.#cy) return;
    this.#cy.destroy();
    this.#cy = null;
  }

  #supportsCanvas(): boolean {
    if (typeof document === "undefined") return false;
    if (typeof navigator !== "undefined" && /jsdom/i.test(navigator.userAgent)) return false;
    const canvas = document.createElement("canvas");

    return typeof canvas.getContext === "function" && Boolean(canvas.getContext("2d"));
  }
}
