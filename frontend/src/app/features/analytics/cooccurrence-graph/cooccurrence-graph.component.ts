import { NgClass } from "@angular/common";
import { Component, computed, DestroyRef, effect, ElementRef, inject, input, signal, viewChild } from "@angular/core";
import { Router } from "@angular/router";
import { TranslocoPipe } from "@jsverse/transloco";
import cytoscape, { Core, ElementDefinition } from "cytoscape";
import { ThemeService } from "../../../core/theme/theme.service";
import { ResolvedTheme } from "../../../core/theme/theme.type";
import { EmptyStateComponent } from "../../../shared/ui";
import { GRAPH_NODE_TYPES, GraphNodeType, ICooccurrenceGraphDto, IGraphNodeDto } from "../models/analytics-dto";
import {
  calculateEdgeWidth,
  calculateNodeDiameter,
  filterGraphByNodeTypes,
  findNodeConnections,
  INodeConnection,
  resolveNodeColor,
} from "../utils/cooccurrence-graph.util";

interface IGraphThemePalette {
  labelColor: string;
  nodeBorder: string;
  selectedBorder: string;
  edgeColor: string;
  edgeHighlight: string;
  symbolColor: string;
  tagColor: string;
}

const GRAPH_THEME_PALETTES: Record<ResolvedTheme, IGraphThemePalette> = {
  nocturne: {
    labelColor: "#E5E1D9",
    nodeBorder: "#0D0F19",
    selectedBorder: "#E7B369",
    edgeColor: "#6B6F85",
    edgeHighlight: "#A6A3F4",
    symbolColor: "#A6A3F4",
    tagColor: "#E7B369",
  },
  liminar: {
    labelColor: "#E7BF92",
    nodeBorder: "#0E0705",
    selectedBorder: "#E7BF92",
    edgeColor: "#6B5040",
    edgeHighlight: "#E1985E",
    symbolColor: "#E1985E",
    tagColor: "#DD7E61",
  },
  pergaminho: {
    labelColor: "#271D16",
    nodeBorder: "#FDFAF4",
    selectedBorder: "#494E9C",
    edgeColor: "#9B9084",
    edgeHighlight: "#494E9C",
    symbolColor: "#494E9C",
    tagColor: "#A9531E",
  },
};

@Component({
  selector: "oneiros-cooccurrence-graph",
  standalone: true,
  imports: [NgClass, TranslocoPipe, EmptyStateComponent],
  template: `
    <section class="flex flex-col gap-4 rounded-organic-lg border border-border-subtle bg-surface p-5 sm:p-6">
      <div class="flex flex-col gap-3 sm:flex-row sm:items-start sm:justify-between">
        <div class="flex flex-col gap-1">
          <h2 class="oneiros-prose-title text-lg font-semibold text-primary">{{ "analytics.graph" | transloco }}</h2>
          <p class="text-xs text-secondary">{{ "analytics.graphSubtitle" | transloco }}</p>
        </div>

        <div class="flex flex-wrap items-center gap-2">
          <span class="text-xs text-secondary">
            {{ "analytics.nodesCount" | transloco: { count: filteredGraph().nodes.length } }} ·
            {{ "analytics.edgesCount" | transloco: { count: filteredGraph().edges.length } }}
          </span>
          <button
            type="button"
            class="min-h-11 rounded-organic-sm border border-border-subtle bg-elevated px-3.5 py-2 text-xs font-medium text-primary transition-colors hover:border-accent-primary/60 disabled:cursor-not-allowed disabled:opacity-40"
            [disabled]="filteredGraph().nodes.length === 0"
            (click)="onFitGraph()">
            {{ "analytics.fitGraph" | transloco }}
          </button>
        </div>
      </div>

      <div class="flex flex-wrap items-center justify-between gap-3 border-t border-border-subtle/70 pt-4">
        <div
          class="flex flex-wrap items-center gap-2"
          role="group"
          [attr.aria-label]="'analytics.filterNodeTypes' | transloco">
          @for (nodeType of nodeTypes; track nodeType) {
            <button
              type="button"
              [attr.data-testid]="'graph-filter-' + nodeType"
              class="inline-flex min-h-11 items-center gap-2 rounded-organic-sm border px-3.5 py-2 text-xs font-medium transition-colors"
              [ngClass]="{
                'border-accent-primary bg-accent-primary/15 text-primary': isNodeTypeActive(nodeType),
                'border-border-subtle bg-elevated/60 text-secondary hover:bg-elevated': !isNodeTypeActive(nodeType),
              }"
              [attr.aria-pressed]="isNodeTypeActive(nodeType)"
              (click)="onToggleNodeType(nodeType)">
              <span
                class="h-2.5 w-2.5 shrink-0 rounded-full"
                [ngClass]="{
                  'bg-accent-primary': nodeType === 'SYMBOL',
                  'bg-secondary': nodeType === 'EMOTION',
                  'bg-accent-warm': nodeType === 'TAG',
                }"></span>
              <span>{{ "analytics.nodeTypes." + nodeType | transloco }}</span>
            </button>
          }
        </div>

        @if (selectedNode()) {
          <button
            type="button"
            data-testid="graph-clear-selection"
            class="min-h-11 rounded-organic-sm border border-border-subtle bg-elevated px-3.5 py-2 text-xs font-medium text-secondary transition-colors hover:text-primary"
            (click)="onClearSelection()">
            {{ "analytics.clearSelection" | transloco }}
          </button>
        }
      </div>

      @if (loading()) {
        <p class="py-16 text-center text-sm text-secondary">{{ "common.loading" | transloco }}</p>
      } @else if (filteredGraph().nodes.length === 0) {
        <div data-testid="graph-empty-state">
          <oneiros-empty-state
            illustration="constellation"
            [title]="'analytics.emptyGraph' | transloco"
            [description]="'emptyStates.constellation.description' | transloco"
            [actionLabel]="'emptyStates.constellation.action' | transloco"
            (actionClick)="onExploreEntries()" />
        </div>
      } @else {
        <div class="grid gap-4 lg:grid-cols-3">
          <div
            #graphContainer
            data-testid="cytoscape-canvas"
            class="h-[26rem] w-full rounded-organic-md border border-border-subtle bg-canvas lg:col-span-2"></div>

          <aside
            class="flex flex-col gap-4 rounded-organic-md border border-border-subtle bg-elevated/50 p-4"
            data-testid="graph-inspector">
            <h3 class="text-sm font-semibold text-primary">{{ "analytics.inspectorTitle" | transloco }}</h3>

            @if (selectedNode(); as current) {
              <div class="flex flex-col gap-2 rounded-organic-sm border border-accent-primary/40 bg-surface p-3">
                <div class="flex items-center gap-2">
                  <span class="h-3 w-3 shrink-0 rounded-full" [style.backgroundColor]="resolveColor(current)"></span>
                  <span class="min-w-0 flex-auto break-words text-sm font-semibold text-primary">
                    {{ current.label }}
                  </span>
                </div>
                <div class="flex flex-wrap items-center gap-2 text-xs text-secondary">
                  <span class="rounded-organic-pill border border-border-subtle bg-elevated px-2.5 py-0.5">
                    {{ "analytics.nodeTypes." + current.nodeType | transloco }}
                  </span>
                  @if (current.categoryName) {
                    <span class="rounded-organic-pill border border-border-subtle bg-elevated px-2.5 py-0.5">
                      {{ current.categoryName }}
                    </span>
                  }
                  <span>
                    {{ "analytics.occurrences" | transloco: { count: current.occurrenceCount } }}
                  </span>
                </div>
              </div>

              <div class="flex flex-col gap-2">
                <h4 class="text-xs font-semibold uppercase tracking-wide text-secondary">
                  {{ "analytics.directConnections" | transloco }}
                </h4>
                <div class="flex max-h-56 flex-col gap-1.5 overflow-y-auto" data-testid="graph-connections-list">
                  @for (connection of selectedConnections(); track connection.node.referenceId) {
                    <button
                      type="button"
                      class="flex min-h-11 items-center justify-between gap-2 rounded-organic-sm border border-border-subtle bg-surface px-3 py-2 text-left text-xs transition-colors hover:border-accent-primary/70"
                      (click)="onSelectNode(connection.node.referenceId)">
                      <span class="flex min-w-0 items-center gap-2">
                        <span
                          class="h-2.5 w-2.5 shrink-0 rounded-full"
                          [style.backgroundColor]="resolveColor(connection.node)"></span>
                        <span class="truncate font-medium text-primary">{{ connection.node.label }}</span>
                      </span>
                      <span class="shrink-0 text-accent-primary">
                        {{ "analytics.sharedEntries" | transloco: { count: connection.sharedEntriesCount } }}
                      </span>
                    </button>
                  } @empty {
                    <p class="text-xs text-secondary">{{ "analytics.noConnections" | transloco }}</p>
                  }
                </div>
              </div>
            } @else {
              <p class="text-xs leading-relaxed text-secondary">{{ "analytics.inspectorHint" | transloco }}</p>
            }

            <div class="flex flex-col gap-2 border-t border-border-subtle/70 pt-3">
              <h4 class="text-xs font-semibold uppercase tracking-wide text-secondary">
                {{ "analytics.visibleElements" | transloco }}
              </h4>
              <div class="flex max-h-40 flex-wrap gap-1.5 overflow-y-auto">
                @for (node of sortedVisibleNodes(); track node.referenceId) {
                  <button
                    type="button"
                    [attr.data-testid]="'graph-node-chip-' + node.referenceId"
                    class="inline-flex min-h-11 items-center gap-1.5 rounded-organic-pill border px-3 py-1.5 text-xs transition-colors"
                    [ngClass]="{
                      'border-accent-primary bg-accent-primary text-canvas font-semibold':
                        selectedNodeId() === node.referenceId,
                      'border-border-subtle bg-surface text-primary hover:bg-elevated':
                        selectedNodeId() !== node.referenceId,
                    }"
                    (click)="onSelectNode(node.referenceId)">
                    <span class="h-2 w-2 shrink-0 rounded-full" [style.backgroundColor]="resolveColor(node)"></span>
                    <span>{{ node.label }}</span>
                    <span class="opacity-75">({{ node.occurrenceCount }})</span>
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

  readonly #themeService = inject(ThemeService);
  readonly #router = inject(Router);
  readonly #destroyRef = inject(DestroyRef);

  activePalette = computed<IGraphThemePalette>(() => GRAPH_THEME_PALETTES[this.#themeService.resolvedTheme()]);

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

  constructor() {
    this.#destroyRef.onDestroy(() => this.#destroyGraph());

    effect(() => {
      const container = this.graphContainer()?.nativeElement ?? null;
      const currentGraph = this.filteredGraph();
      const isLoading = this.loading();
      const palette = this.activePalette();

      if (isLoading || currentGraph.nodes.length === 0) {
        this.#destroyGraph();
        return;
      }

      this.#renderGraph(container, currentGraph, palette);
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

  onExploreEntries(): void {
    this.#router.navigateByUrl("/entries");
  }

  resolveColor(node: IGraphNodeDto): string {
    const palette = this.activePalette();
    if (node.nodeType === "SYMBOL") return palette.symbolColor;
    if (node.nodeType === "TAG") return palette.tagColor;

    return resolveNodeColor(node);
  }

  getCytoscapeInstance(): Core | null {
    return this.#cy;
  }

  #renderGraph(container: HTMLDivElement | null, graph: ICooccurrenceGraphDto, palette: IGraphThemePalette): void {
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
        color: this.resolveColor(node),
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
            color: palette.labelColor,
            "font-size": 11,
            "text-valign": "bottom",
            "text-halign": "center",
            "text-margin-y": 6,
            "border-width": 2,
            "border-color": palette.nodeBorder,
          },
        },
        {
          selector: "node.selected-node",
          style: {
            "border-width": 3,
            "border-color": palette.selectedBorder,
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
            "line-color": palette.edgeColor,
            opacity: 0.55,
            "curve-style": "bezier",
          },
        },
        {
          selector: "edge.highlighted",
          style: {
            "line-color": palette.edgeHighlight,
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
