import { DatePipe, NgClass } from "@angular/common";
import { Component, computed, DestroyRef, effect, inject, input, OnInit, signal } from "@angular/core";
import { takeUntilDestroyed, toSignal } from "@angular/core/rxjs-interop";
import { RouterLink } from "@angular/router";
import { TranslocoPipe, TranslocoService } from "@jsverse/transloco";
import { BehaviorSubject, EMPTY, finalize, switchMap, tap } from "rxjs";
import { BaseComponent } from "../../../shared/base.component";
import { EmotionGlyphComponent } from "../../../shared/ui/emotion-glyph/emotion-glyph.component";
import { EmptyStateComponent } from "../../../shared/ui/empty-state/empty-state.component";
import { EmotionQuadrant } from "../../../shared/ui/models/domain-ui.types";
import { ISegmentedOption, ISelectOption } from "../../../shared/ui/models/ui-input.types";
import { SegmentedControlComponent } from "../../../shared/ui/segmented-control/segmented-control.component";
import { SelectDropdownComponent } from "../../../shared/ui/select-dropdown/select-dropdown.component";
import { ToggleSwitchComponent } from "../../../shared/ui/toggle-switch/toggle-switch.component";
import { QUADRANT_META } from "../../../shared/ui/utils/emotion-palette.util";
import { AnalyticsService } from "../analytics.service";
import {
  GraphNodeType,
  IConstellationEdgeDto,
  IConstellationEntryItemDto,
  IConstellationGraphDto,
  IConstellationNodeDto,
} from "../models/analytics-dto";
import { IConstellationEntriesFilter, IConstellationGraphFilter } from "../models/analytics-filter";
import {
  computeOrbitalLayout,
  CONSTELLATION_CENTER_X,
  CONSTELLATION_CENTER_Y,
  CONSTELLATION_VIEWBOX_HEIGHT,
  CONSTELLATION_VIEWBOX_WIDTH,
  INNER_ORBIT_RADIUS,
  IOrbitalLayoutResult,
  OUTER_ORBIT_RADIUS,
} from "./dream-constellation.util";

interface IConstellationFocusRef {
  type: GraphNodeType;
  id: string;
  key: string;
  label: string;
}

type DepthOption = 1 | 2;

const MAX_HISTORY_ITEMS = 5;

@Component({
  selector: "oneiros-dream-constellation",
  standalone: true,
  imports: [
    DatePipe,
    NgClass,
    RouterLink,
    TranslocoPipe,
    EmotionGlyphComponent,
    EmptyStateComponent,
    SegmentedControlComponent,
    SelectDropdownComponent,
    ToggleSwitchComponent,
  ],
  template: `
    <section
      class="flex flex-col gap-5 rounded-organic-lg border border-border-subtle bg-surface p-5 sm:p-6"
      data-testid="dream-constellation-section">
      <header class="flex flex-col gap-2 sm:flex-row sm:items-start sm:justify-between">
        <div class="flex flex-col gap-1">
          <h2 class="oneiros-prose-title text-xl font-semibold text-primary">
            {{ "analytics.constellation.title" | transloco }}
          </h2>
          <p class="text-xs text-secondary sm:text-sm">
            {{ "analytics.constellation.subtitle" | transloco }}
          </p>
        </div>

        @if (constellation(); as current) {
          <div class="flex flex-wrap items-center gap-2 text-xs text-secondary">
            <span>{{ "analytics.nodesCount" | transloco: { count: current.nodes.length } }}</span>
            <span aria-hidden="true">·</span>
            <span>{{ "analytics.edgesCount" | transloco: { count: current.edges.length } }}</span>
          </div>
        }
      </header>

      <div
        class="grid gap-3 rounded-organic-md border border-border-subtle/80 bg-elevated/40 p-4 md:grid-cols-2 lg:grid-cols-[1.4fr_1fr_auto_auto] lg:items-end"
        data-testid="constellation-controls">
        <oneiros-select-dropdown
          inputId="constellation-center-select"
          data-testid="constellation-center-select"
          [label]="'analytics.constellation.centerLabel' | transloco"
          [placeholder]="'analytics.constellation.centerPlaceholder' | transloco"
          [options]="centerSelectOptions()"
          [searchable]="true"
          [clearable]="false"
          [disabled]="centerSelectOptions().length === 0"
          (valueChange)="onSelectCenterOption($event)" />

        <div class="flex flex-col gap-1.5">
          <span class="text-sm font-medium text-primary">
            {{ "analytics.constellation.depthLabel" | transloco }}
          </span>
          <oneiros-segmented-control
            data-testid="constellation-depth-control"
            [options]="depthOptions()"
            [value]="depth()"
            [ariaLabel]="'analytics.constellation.depthLabel' | transloco"
            (valueChange)="onChangeDepth($event)" />
        </div>

        <div class="flex flex-col gap-1.5">
          <span class="text-sm font-medium text-primary">
            {{ "analytics.constellation.minFrequencyLabel" | transloco }}
          </span>
          <div
            class="inline-flex min-h-11 items-center gap-1 rounded-organic-sm border border-border-subtle bg-surface p-1">
            <button
              type="button"
              data-testid="constellation-min-freq-dec"
              class="inline-flex min-h-9 min-w-11 items-center justify-center rounded-organic-sm text-sm font-semibold text-primary transition-colors hover:bg-elevated disabled:cursor-not-allowed disabled:opacity-40"
              [disabled]="minFrequency() <= 1"
              [attr.aria-label]="'analytics.constellation.decreaseFrequency' | transloco"
              (click)="onStepMinFrequency(-1)">
              -
            </button>
            <span
              data-testid="constellation-min-freq-value"
              class="min-w-12 text-center text-xs font-semibold text-primary">
              ≥ {{ minFrequency() }}
            </span>
            <button
              type="button"
              data-testid="constellation-min-freq-inc"
              class="inline-flex min-h-9 min-w-11 items-center justify-center rounded-organic-sm text-sm font-semibold text-primary transition-colors hover:bg-elevated"
              [attr.aria-label]="'analytics.constellation.increaseFrequency' | transloco"
              (click)="onStepMinFrequency(1)">
              +
            </button>
          </div>
        </div>

        <div class="flex items-center">
          <oneiros-toggle-switch
            inputId="constellation-include-drafts"
            data-testid="constellation-include-drafts"
            [label]="'analytics.climate.includeDrafts' | transloco"
            (valueChange)="onToggleIncludeDrafts($event)" />
        </div>
      </div>

      @if (focusHistory().length > 1) {
        <nav
          class="flex flex-wrap items-center gap-2 text-xs"
          [attr.aria-label]="'analytics.constellation.historyLabel' | transloco"
          data-testid="constellation-history">
          <button
            type="button"
            data-testid="constellation-history-back"
            class="inline-flex min-h-11 items-center gap-1.5 rounded-organic-sm border border-border-subtle bg-elevated px-3 text-xs font-medium text-primary transition-colors hover:border-accent-primary/60"
            (click)="onNavigateBackHistory()">
            {{ "analytics.constellation.previousFocus" | transloco }}
          </button>

          @for (item of focusHistory(); track item.key; let isLast = $last) {
            <button
              type="button"
              class="inline-flex min-h-11 items-center rounded-organic-pill border px-3 text-xs transition-colors"
              [ngClass]="{
                'border-accent-primary bg-accent-primary/15 font-semibold text-primary': isLast,
                'border-border-subtle bg-surface text-secondary hover:text-primary': !isLast,
              }"
              [disabled]="isLast"
              (click)="onFocusNode(item.type, item.id, item.label)">
              {{ item.label }}
            </button>
          }
        </nav>
      }

      @if (constellationLoading() && !constellation()) {
        <p class="py-16 text-center text-sm text-secondary">{{ "common.loading" | transloco }}</p>
      } @else if (!constellation()?.center) {
        <div data-testid="constellation-empty-state">
          <oneiros-empty-state
            illustration="constellation"
            [title]="'analytics.constellation.emptyTitle' | transloco"
            [description]="'emptyStates.constellation.description' | transloco"
            [actionLabel]="'emptyStates.constellation.action' | transloco"
            (actionClick)="onExploreEntries()" />
        </div>
      } @else {
        @let centerNode = constellation()!.center!;

        @if (isIsolatedByFrequency()) {
          <div
            data-testid="constellation-isolated-state"
            class="flex flex-col gap-3 rounded-organic-md border border-status-warning/50 bg-status-warning-bg px-4 py-3.5 text-xs text-status-warning sm:flex-row sm:items-center sm:justify-between">
            <span>
              {{
                "analytics.constellation.isolatedNotice"
                  | transloco: { label: centerNode.label, minFrequency: minFrequency() }
              }}
            </span>
            <button
              type="button"
              data-testid="constellation-reset-frequency"
              class="min-h-11 shrink-0 rounded-organic-sm border border-status-warning/60 bg-surface px-3.5 py-2 text-xs font-semibold text-primary transition-colors hover:bg-elevated"
              (click)="onResetMinFrequency()">
              {{ "analytics.constellation.resetMinFrequency" | transloco }}
            </button>
          </div>
        }

        <div class="grid gap-5 lg:grid-cols-[1.45fr_1fr] lg:items-start">
          <div class="flex flex-col gap-3">
            <div class="relative overflow-hidden rounded-organic-md border border-border-subtle bg-canvas">
              <div class="absolute right-3 top-3 z-10 flex items-center gap-1.5">
                <button
                  type="button"
                  data-testid="constellation-zoom-out"
                  class="inline-flex min-h-11 min-w-11 items-center justify-center rounded-organic-sm border border-border-subtle bg-surface/90 text-sm font-semibold text-primary transition-colors hover:bg-elevated"
                  [attr.aria-label]="'analytics.constellation.zoomOut' | transloco"
                  (click)="onAdjustZoom(-0.15)">
                  -
                </button>
                <button
                  type="button"
                  data-testid="constellation-zoom-reset"
                  class="inline-flex min-h-11 items-center justify-center rounded-organic-sm border border-border-subtle bg-surface/90 px-3 text-xs font-medium text-primary transition-colors hover:bg-elevated"
                  (click)="onResetZoom()">
                  {{ "analytics.constellation.recenter" | transloco }}
                </button>
                <button
                  type="button"
                  data-testid="constellation-zoom-in"
                  class="inline-flex min-h-11 min-w-11 items-center justify-center rounded-organic-sm border border-border-subtle bg-surface/90 text-sm font-semibold text-primary transition-colors hover:bg-elevated"
                  [attr.aria-label]="'analytics.constellation.zoomIn' | transloco"
                  (click)="onAdjustZoom(0.15)">
                  +
                </button>
              </div>

              <svg
                data-testid="constellation-svg"
                class="h-[24rem] w-full select-none sm:h-[29rem]"
                [attr.viewBox]="'0 0 ' + viewBoxWidth + ' ' + viewBoxHeight"
                role="img"
                [attr.aria-label]="'analytics.constellation.canvasAria' | transloco: { label: centerNode.label }">
                <g [attr.transform]="svgTransform()">
                  <circle
                    [attr.cx]="centerX"
                    [attr.cy]="centerY"
                    [attr.r]="innerOrbitRadius"
                    fill="none"
                    stroke="var(--border-subtle)"
                    stroke-width="1"
                    stroke-dasharray="4 6"
                    opacity="0.7" />

                  @if (depth() === 2) {
                    <circle
                      [attr.cx]="centerX"
                      [attr.cy]="centerY"
                      [attr.r]="outerOrbitRadius"
                      fill="none"
                      stroke="var(--border-subtle)"
                      stroke-width="1"
                      stroke-dasharray="3 7"
                      opacity="0.5" />
                  }

                  @for (item of orbitalLayout().edges; track item.edgeId) {
                    <g
                      role="button"
                      tabindex="0"
                      class="cursor-pointer focus:outline-none"
                      [attr.data-testid]="'constellation-edge-' + item.edgeId"
                      [attr.aria-label]="edgeAriaLabel(item.edge)"
                      (click)="onSelectEdge(item.edge)"
                      (keydown.enter)="onSelectEdge(item.edge)"
                      (keydown.space)="onSelectEdge(item.edge); $event.preventDefault()">
                      <line
                        [attr.x1]="item.x1"
                        [attr.y1]="item.y1"
                        [attr.x2]="item.x2"
                        [attr.y2]="item.y2"
                        stroke="transparent"
                        stroke-width="14" />
                      <line
                        [attr.x1]="item.x1"
                        [attr.y1]="item.y1"
                        [attr.x2]="item.x2"
                        [attr.y2]="item.y2"
                        [attr.stroke]="isEdgeSelected(item.edge) ? 'var(--accent-warm)' : 'var(--accent-primary)'"
                        [attr.stroke-width]="isEdgeSelected(item.edge) ? item.strokeWidth + 1.5 : item.strokeWidth"
                        [attr.opacity]="isEdgeSelected(item.edge) ? 1 : item.opacity"
                        stroke-linecap="round" />
                    </g>
                  }

                  @for (item of orbitalLayout().nodes; track item.node.key) {
                    <g
                      role="button"
                      tabindex="0"
                      class="cursor-pointer focus:outline-none"
                      [attr.data-testid]="'constellation-node-' + item.node.referenceId"
                      [attr.aria-label]="nodeAriaLabel(item.node)"
                      (click)="onClickNode(item.node)"
                      (dblclick)="onDoubleClickNode(item.node)"
                      (keydown.enter)="onClickNode(item.node)"
                      (keydown.space)="onClickNode(item.node); $event.preventDefault()">
                      @if (item.node.degree === 0) {
                        <circle
                          [attr.cx]="item.x"
                          [attr.cy]="item.y"
                          [attr.r]="item.radius + 8"
                          fill="none"
                          stroke="var(--accent-warm)"
                          stroke-width="1.5"
                          opacity="0.55" />
                      }

                      @if (item.node.nodeType === "SYMBOL") {
                        <rect
                          [attr.x]="item.x - item.radius * 0.78"
                          [attr.y]="item.y - item.radius * 0.78"
                          [attr.width]="item.radius * 1.56"
                          [attr.height]="item.radius * 1.56"
                          rx="6"
                          [attr.transform]="'rotate(45 ' + item.x + ' ' + item.y + ')'"
                          fill="var(--bg-surface)"
                          [attr.stroke]="nodeStrokeColor(item.node)"
                          [attr.stroke-width]="isNodeHighlighted(item.node) ? 3 : 2" />
                      } @else if (item.node.nodeType === "TAG") {
                        <rect
                          [attr.x]="item.x - item.radius"
                          [attr.y]="item.y - item.radius * 0.72"
                          [attr.width]="item.radius * 2"
                          [attr.height]="item.radius * 1.44"
                          rx="999"
                          fill="var(--bg-surface)"
                          [attr.stroke]="nodeStrokeColor(item.node)"
                          [attr.stroke-width]="isNodeHighlighted(item.node) ? 3 : 2" />
                      } @else {
                        <circle
                          [attr.cx]="item.x"
                          [attr.cy]="item.y"
                          [attr.r]="item.radius"
                          fill="var(--bg-surface)"
                          [attr.stroke]="nodeStrokeColor(item.node)"
                          [attr.stroke-width]="isNodeHighlighted(item.node) ? 3 : 2" />
                      }

                      <text
                        [attr.x]="item.x"
                        [attr.y]="item.y + 4"
                        text-anchor="middle"
                        font-size="11"
                        font-weight="700"
                        [attr.fill]="nodeStrokeColor(item.node)"
                        aria-hidden="true">
                        {{ nodeMarkerSymbol(item.node) }}
                      </text>

                      <text
                        [attr.x]="item.x"
                        [attr.y]="item.y + item.radius + 16"
                        text-anchor="middle"
                        [attr.font-size]="item.node.degree === 0 ? 12 : 11"
                        [attr.font-weight]="item.node.degree === 0 ? 600 : 500"
                        fill="var(--text-primary)">
                        {{ item.shortLabel }}
                      </text>
                      <title>{{ item.node.label }} ({{ item.node.occurrenceCount }})</title>
                    </g>
                  }
                </g>
              </svg>
            </div>

            <div
              class="flex flex-wrap items-center gap-4 rounded-organic-md border border-border-subtle/80 bg-elevated/40 px-4 py-3 text-xs text-secondary"
              data-testid="constellation-legend">
              <span class="inline-flex items-center gap-1.5 text-primary">
                <span
                  class="inline-block h-3 w-3 rotate-45 rounded-[2px] border-2 border-accent-primary bg-surface"></span>
                <span>{{ "analytics.nodeTypes.SYMBOL" | transloco }}</span>
              </span>
              <span class="inline-flex items-center gap-1.5 text-primary">
                <span
                  class="inline-flex h-4 w-4 items-center justify-center rounded-full border-2 border-emotion-q4-primary bg-surface text-emotion-q4-primary">
                  <oneiros-emotion-glyph glyph="circle" size="sm" />
                </span>
                <span>{{ "analytics.nodeTypes.EMOTION" | transloco }}</span>
              </span>
              <span class="inline-flex items-center gap-1.5 text-primary">
                <span class="inline-block h-3 w-5 rounded-full border-2 border-accent-warm bg-surface"></span>
                <span>{{ "analytics.nodeTypes.TAG" | transloco }}</span>
              </span>
              <span class="text-secondary">{{ "analytics.constellation.doubleClickHint" | transloco }}</span>
            </div>

            <div class="grid gap-3 sm:grid-cols-2" data-testid="constellation-degree-lists">
              <div class="flex flex-col gap-2 rounded-organic-md border border-border-subtle bg-elevated/35 p-3.5">
                <h3 class="text-xs font-semibold uppercase tracking-wide text-secondary">
                  {{ "analytics.constellation.firstDegreeList" | transloco }} ({{ degreeOneNodes().length }})
                </h3>
                <div class="flex max-h-48 flex-col gap-1.5 overflow-y-auto">
                  @for (neighbor of degreeOneNodes(); track neighbor.key) {
                    <div class="flex items-center gap-1.5">
                      <button
                        type="button"
                        class="flex min-h-11 min-w-0 flex-auto items-center justify-between gap-2 rounded-organic-sm border px-3 py-1.5 text-left text-xs transition-colors"
                        [ngClass]="{
                          'border-accent-primary bg-accent-primary/15 text-primary': isSelectedNeighbor(neighbor),
                          'border-border-subtle bg-surface text-primary hover:border-accent-primary/50':
                            !isSelectedNeighbor(neighbor),
                        }"
                        (click)="onClickNode(neighbor)">
                        <span class="flex min-w-0 items-center gap-1.5">
                          @if (neighbor.nodeType === "EMOTION") {
                            <span
                              [ngClass]="neighbor.quadrant ? quadrantTextClass(neighbor.quadrant) : 'text-secondary'">
                              <oneiros-emotion-glyph [glyph]="neighbor.glyph" size="sm" />
                            </span>
                          }
                          <span class="truncate font-medium">{{ neighbor.label }}</span>
                        </span>
                        <span class="shrink-0 text-accent-primary">{{ neighbor.connectionWeight }}×</span>
                      </button>
                      <button
                        type="button"
                        [attr.data-testid]="'constellation-center-neighbor-' + neighbor.referenceId"
                        class="inline-flex min-h-11 shrink-0 items-center rounded-organic-sm border border-border-subtle bg-surface px-2.5 text-xs font-medium text-secondary transition-colors hover:border-accent-primary/60 hover:text-primary"
                        (click)="onFocusNode(neighbor.nodeType, neighbor.referenceId, neighbor.label)">
                        {{ "analytics.constellation.focusShort" | transloco }}
                      </button>
                    </div>
                  } @empty {
                    <p class="text-xs text-secondary">{{ "analytics.noConnections" | transloco }}</p>
                  }
                </div>
              </div>

              @if (depth() === 2) {
                <div class="flex flex-col gap-2 rounded-organic-md border border-border-subtle bg-elevated/35 p-3.5">
                  <h3 class="text-xs font-semibold uppercase tracking-wide text-secondary">
                    {{ "analytics.constellation.secondDegreeList" | transloco }} ({{ degreeTwoNodes().length }})
                  </h3>
                  <div class="flex max-h-48 flex-col gap-1.5 overflow-y-auto">
                    @for (neighbor of degreeTwoNodes(); track neighbor.key) {
                      <div class="flex items-center gap-1.5">
                        <button
                          type="button"
                          class="flex min-h-11 min-w-0 flex-auto items-center justify-between gap-2 rounded-organic-sm border px-3 py-1.5 text-left text-xs transition-colors"
                          [ngClass]="{
                            'border-accent-primary bg-accent-primary/15 text-primary': isSelectedNeighbor(neighbor),
                            'border-border-subtle bg-surface text-primary hover:border-accent-primary/50':
                              !isSelectedNeighbor(neighbor),
                          }"
                          (click)="onClickNode(neighbor)">
                          <span class="flex min-w-0 items-center gap-1.5">
                            @if (neighbor.nodeType === "EMOTION") {
                              <span
                                [ngClass]="neighbor.quadrant ? quadrantTextClass(neighbor.quadrant) : 'text-secondary'">
                                <oneiros-emotion-glyph [glyph]="neighbor.glyph" size="sm" />
                              </span>
                            }
                            <span class="truncate font-medium">{{ neighbor.label }}</span>
                          </span>
                          <span class="shrink-0 text-secondary">{{ neighbor.connectionWeight }}×</span>
                        </button>
                        <button
                          type="button"
                          class="inline-flex min-h-11 shrink-0 items-center rounded-organic-sm border border-border-subtle bg-surface px-2.5 text-xs font-medium text-secondary transition-colors hover:border-accent-primary/60 hover:text-primary"
                          (click)="onFocusNode(neighbor.nodeType, neighbor.referenceId, neighbor.label)">
                          {{ "analytics.constellation.focusShort" | transloco }}
                        </button>
                      </div>
                    } @empty {
                      <p class="text-xs text-secondary">{{ "analytics.constellation.noSecondDegree" | transloco }}</p>
                    }
                  </div>
                </div>
              }
            </div>
          </div>

          <aside
            class="flex flex-col gap-4 rounded-organic-md border border-border-subtle bg-elevated/45 p-4"
            data-testid="constellation-entries-panel">
            <div class="flex flex-col gap-2 border-b border-border-subtle/70 pb-3">
              <div class="flex items-start justify-between gap-2">
                <div class="flex min-w-0 flex-col gap-1">
                  <span class="text-[11px] font-semibold uppercase tracking-wide text-accent-primary">
                    {{ entriesContextLabel() }}
                  </span>
                  <h3 class="oneiros-prose-title break-words text-base font-semibold text-primary">
                    {{ entriesHeadingTitle() }}
                  </h3>
                </div>

                @if (selectedPair()) {
                  <button
                    type="button"
                    data-testid="constellation-back-to-center-entries"
                    class="inline-flex min-h-11 shrink-0 items-center rounded-organic-sm border border-border-subtle bg-surface px-3 text-xs font-medium text-secondary hover:text-primary"
                    (click)="onClearSelectedPair()">
                    {{ "analytics.clearSelection" | transloco }}
                  </button>
                }
              </div>

              @if (selectedNeighborForCentering(); as neighborToFocus) {
                <button
                  type="button"
                  data-testid="constellation-focus-selected-node"
                  class="inline-flex min-h-11 items-center justify-center rounded-organic-sm bg-accent-primary px-4 py-2 text-xs font-semibold text-canvas transition-opacity hover:opacity-90"
                  (click)="onFocusNode(neighborToFocus.nodeType, neighborToFocus.referenceId, neighborToFocus.label)">
                  {{ "analytics.constellation.centerOnNode" | transloco: { label: neighborToFocus.label } }}
                </button>
              }

              <a
                data-testid="constellation-timeline-shortcut"
                class="inline-flex min-h-11 items-center justify-center rounded-organic-sm border border-border-subtle bg-surface px-3.5 py-2 text-xs font-medium text-primary transition-colors hover:border-accent-primary/60"
                [routerLink]="['/entries']"
                [queryParams]="timelineQueryParams(centerNode)">
                {{ "analytics.constellation.openInTimeline" | transloco }}
              </a>
            </div>

            @if (entriesLoading()) {
              <p class="py-8 text-center text-xs text-secondary">{{ "common.loading" | transloco }}</p>
            } @else {
              <div class="flex max-h-[26rem] flex-col gap-2.5 overflow-y-auto">
                @for (entry of linkedEntries(); track entry.id) {
                  <a
                    data-testid="constellation-entry-link"
                    class="flex min-h-11 flex-col gap-1.5 rounded-organic-sm border border-border-subtle bg-surface p-3.5 transition-colors hover:border-accent-primary/70"
                    [routerLink]="['/entries', entry.id]">
                    <div class="flex flex-wrap items-center gap-2 text-[11px] text-secondary">
                      <time [attr.datetime]="entry.occurredAt">{{ entry.occurredAt | date: "dd/MM/yyyy" }}</time>
                      <span class="rounded-organic-pill border border-border-subtle bg-elevated px-2 py-0.5">
                        {{ (entry.entryType === "DREAM" ? "entry.dream" : "entry.reflection") | transloco }}
                      </span>
                      @if (entry.entryStatus === "DRAFT") {
                        <span
                          class="rounded-organic-pill border border-status-warning/50 bg-status-warning-bg px-2 py-0.5 font-semibold text-status-warning">
                          {{ "entry.statuses.DRAFT" | transloco }}
                        </span>
                      }
                    </div>

                    <span
                      class="oneiros-prose-title text-sm font-semibold text-primary"
                      [ngClass]="{ 'italic text-secondary': !entry.title }">
                      {{ displayEntryTitle(entry) }}
                    </span>

                    @if (entry.excerpt) {
                      <p class="oneiros-prose line-clamp-2 text-xs text-secondary">{{ entry.excerpt }}</p>
                    }

                    @if (entry.emotions.length > 0) {
                      <div class="flex flex-wrap gap-1.5 pt-0.5">
                        @for (emotion of entry.emotions; track emotion.id) {
                          <span
                            class="inline-flex items-center gap-1 rounded-organic-pill border border-border-subtle bg-elevated px-2 py-0.5 text-[11px] text-primary">
                            <span [ngClass]="emotion.quadrant ? quadrantTextClass(emotion.quadrant) : 'text-secondary'">
                              <oneiros-emotion-glyph [glyph]="emotion.glyph" size="sm" />
                            </span>
                            <span>{{ emotion.name }}</span>
                          </span>
                        }
                      </div>
                    }
                  </a>
                } @empty {
                  <p class="py-6 text-center text-xs text-secondary">
                    {{ "analytics.constellation.noLinkedEntries" | transloco }}
                  </p>
                }
              </div>
            }
          </aside>
        </div>
      }
    </section>
  `,
  host: {
    class: "block w-full",
  },
})
export class DreamConstellationComponent extends BaseComponent implements OnInit {
  readonly viewBoxWidth = CONSTELLATION_VIEWBOX_WIDTH;
  readonly viewBoxHeight = CONSTELLATION_VIEWBOX_HEIGHT;
  readonly centerX = CONSTELLATION_CENTER_X;
  readonly centerY = CONSTELLATION_CENTER_Y;
  readonly innerOrbitRadius = INNER_ORBIT_RADIUS;
  readonly outerOrbitRadius = OUTER_ORBIT_RADIUS;

  startDate = input<string | null>(null);
  endDate = input<string | null>(null);

  constellation = signal<IConstellationGraphDto | null>(null);
  constellationLoading = signal<boolean>(false);

  linkedEntries = signal<IConstellationEntryItemDto[]>([]);
  entriesLoading = signal<boolean>(false);

  centerType = signal<GraphNodeType | null>(null);
  centerId = signal<string | null>(null);
  depth = signal<DepthOption>(1);
  minFrequency = signal<number>(1);
  includeDrafts = signal<boolean>(false);
  zoomLevel = signal<number>(1);

  focusHistory = signal<IConstellationFocusRef[]>([]);
  selectedPair = signal<{ primary: IConstellationNodeDto; secondary: IConstellationNodeDto } | null>(null);

  readonly #graphFilter$ = new BehaviorSubject<IConstellationGraphFilter>({
    depth: 1,
    minFrequency: 1,
    includeDrafts: false,
  });
  readonly #entriesFilter$ = new BehaviorSubject<IConstellationEntriesFilter | null>(null);

  readonly #analyticsService = inject(AnalyticsService);
  readonly #transloco = inject(TranslocoService);
  readonly #destroyRef = inject(DestroyRef);

  #activeLang = toSignal(this.#transloco.langChanges$, {
    initialValue: this.#transloco.getActiveLang() || "pt-BR",
  });

  #lastDateWindowKey: string | null = null;

  depthOptions = computed<ISegmentedOption<DepthOption>[]>(() => {
    this.#activeLang();

    return [
      { value: 1, label: this.#transloco.translate("analytics.constellation.depth1") },
      { value: 2, label: this.#transloco.translate("analytics.constellation.depth2") },
    ];
  });

  centerSelectOptions = computed<ISelectOption<string>[]>(() => {
    this.#activeLang();
    const nodes = this.constellation()?.availableNodes ?? [];

    return nodes.map((node) => ({
      value: node.key,
      label: node.label,
      description: `${this.#transloco.translate(`analytics.nodeTypes.${node.nodeType}`)} · ${node.occurrenceCount}`,
      colorHex: node.colorHex ?? undefined,
    }));
  });

  orbitalLayout = computed<IOrbitalLayoutResult>(() => {
    const current = this.constellation();
    if (!current || current.nodes.length === 0) return { nodes: [], edges: [] };

    return computeOrbitalLayout(current.nodes, current.edges);
  });

  degreeOneNodes = computed<IConstellationNodeDto[]>(() =>
    (this.constellation()?.nodes ?? []).filter((node) => node.degree === 1)
  );

  degreeTwoNodes = computed<IConstellationNodeDto[]>(() =>
    (this.constellation()?.nodes ?? []).filter((node) => node.degree === 2)
  );

  isIsolatedByFrequency = computed<boolean>(() => {
    const current = this.constellation();
    return Boolean(current?.center && current.nodes.length === 1 && this.minFrequency() > 1);
  });

  svgTransform = computed<string>(() => {
    const scale = this.zoomLevel();
    const tx = this.centerX * (1 - scale);
    const ty = this.centerY * (1 - scale);
    return `translate(${tx} ${ty}) scale(${scale})`;
  });

  selectedNeighborForCentering = computed<IConstellationNodeDto | null>(() => {
    const pair = this.selectedPair();
    const center = this.constellation()?.center;
    if (!pair || !center) return null;

    if (pair.secondary.key !== center.key) return pair.secondary;
    if (pair.primary.key !== center.key) return pair.primary;

    return null;
  });

  entriesContextLabel = computed<string>(() => {
    this.#activeLang();
    if (this.selectedPair()) {
      return this.#transloco.translate("analytics.constellation.sharedEntriesLabel");
    }

    return this.#transloco.translate("analytics.constellation.centerEntriesLabel");
  });

  entriesHeadingTitle = computed<string>(() => {
    const pair = this.selectedPair();
    if (pair) {
      return `${pair.primary.label} + ${pair.secondary.label}`;
    }

    return this.constellation()?.center?.label ?? "";
  });

  constructor() {
    super();

    effect(() => {
      const nextKey = `${this.startDate() ?? ""}|${this.endDate() ?? ""}`;
      if (this.#lastDateWindowKey === null) return;
      if (nextKey === this.#lastDateWindowKey) return;

      this.#lastDateWindowKey = nextKey;
      this.selectedPair.set(null);
      this.#emitGraphFilter();
    });
  }

  ngOnInit(): void {
    this.#lastDateWindowKey = `${this.startDate() ?? ""}|${this.endDate() ?? ""}`;
    this.#graphFilter$.next({
      depth: this.depth(),
      minFrequency: this.minFrequency(),
      includeDrafts: this.includeDrafts(),
      startDate: this.startDate() ?? undefined,
      endDate: this.endDate() ?? undefined,
    });
    this.#setupFetchConstellation();
    this.#setupFetchEntries();
  }

  onSelectCenterOption(key: string | null): void {
    if (!key) return;

    const target = this.constellation()?.availableNodes.find((node) => node.key === key);
    if (!target) return;

    this.onFocusNode(target.nodeType, target.referenceId, target.label);
  }

  onFocusNode(type: GraphNodeType, id: string, label: string): void {
    this.centerType.set(type);
    this.centerId.set(id);
    this.selectedPair.set(null);
    this.#pushHistory({ type, id, key: `${type}:${id}`, label });
    this.#emitGraphFilter();
  }

  onNavigateBackHistory(): void {
    const history = this.focusHistory();
    if (history.length <= 1) return;

    const nextHistory = history.slice(0, -1);
    const previous = nextHistory[nextHistory.length - 1];
    this.focusHistory.set(nextHistory);
    this.centerType.set(previous.type);
    this.centerId.set(previous.id);
    this.selectedPair.set(null);
    this.#emitGraphFilter();
  }

  onChangeDepth(depth: DepthOption): void {
    if (this.depth() === depth) return;

    this.depth.set(depth);
    this.selectedPair.set(null);
    this.#emitGraphFilter();
  }

  onStepMinFrequency(delta: number): void {
    const nextValue = Math.max(1, this.minFrequency() + delta);
    if (nextValue === this.minFrequency()) return;

    this.minFrequency.set(nextValue);
    this.selectedPair.set(null);
    this.#emitGraphFilter();
  }

  onResetMinFrequency(): void {
    this.minFrequency.set(1);
    this.selectedPair.set(null);
    this.#emitGraphFilter();
  }

  onToggleIncludeDrafts(includeDrafts: boolean): void {
    this.includeDrafts.set(includeDrafts);
    this.selectedPair.set(null);
    this.#emitGraphFilter();
  }

  onAdjustZoom(delta: number): void {
    this.zoomLevel.update((current) => Number(Math.min(1.8, Math.max(0.7, current + delta)).toFixed(2)));
  }

  onResetZoom(): void {
    this.zoomLevel.set(1);
  }

  onClickNode(node: IConstellationNodeDto): void {
    const center = this.constellation()?.center;
    if (!center) return;

    if (node.key === center.key) {
      this.onClearSelectedPair();
      return;
    }

    this.selectedPair.set({ primary: center, secondary: node });
    this.#emitEntriesFilter(center.nodeType, center.referenceId, node.nodeType, node.referenceId);
  }

  onDoubleClickNode(node: IConstellationNodeDto): void {
    const center = this.constellation()?.center;
    if (!center || node.key === center.key) return;

    this.onFocusNode(node.nodeType, node.referenceId, node.label);
  }

  onSelectEdge(edge: IConstellationEdgeDto): void {
    const nodes = this.constellation()?.nodes ?? [];
    const source = nodes.find((node) => node.key === edge.sourceKey);
    const target = nodes.find((node) => node.key === edge.targetKey);
    if (!source || !target) return;

    this.selectedPair.set({ primary: source, secondary: target });
    this.#emitEntriesFilter(source.nodeType, source.referenceId, target.nodeType, target.referenceId);
  }

  onClearSelectedPair(): void {
    this.selectedPair.set(null);
    const center = this.constellation()?.center;
    if (center) {
      this.#emitEntriesFilter(center.nodeType, center.referenceId);
    }
  }

  onExploreEntries(): void {
    this.router.navigateByUrl("/entries");
  }

  isEdgeSelected(edge: IConstellationEdgeDto): boolean {
    const pair = this.selectedPair();
    if (!pair) return false;

    return (
      (pair.primary.key === edge.sourceKey && pair.secondary.key === edge.targetKey) ||
      (pair.primary.key === edge.targetKey && pair.secondary.key === edge.sourceKey)
    );
  }

  isSelectedNeighbor(node: IConstellationNodeDto): boolean {
    const pair = this.selectedPair();
    if (!pair) return false;

    return pair.primary.key === node.key || pair.secondary.key === node.key;
  }

  isNodeHighlighted(node: IConstellationNodeDto): boolean {
    return node.degree === 0 || this.isSelectedNeighbor(node);
  }

  nodeStrokeColor(node: IConstellationNodeDto): string {
    if (node.nodeType === "EMOTION") {
      if (node.quadrant === "HIGH_ENERGY_POSITIVE") return "var(--emotion-q1-primary)";
      if (node.quadrant === "HIGH_ENERGY_NEGATIVE") return "var(--emotion-q2-primary)";
      if (node.quadrant === "LOW_ENERGY_NEGATIVE") return "var(--emotion-q3-primary)";
      if (node.quadrant === "LOW_ENERGY_POSITIVE") return "var(--emotion-q4-primary)";
      return node.colorHex || "var(--accent-primary)";
    }
    if (node.nodeType === "TAG") return "var(--accent-warm)";

    return "var(--accent-primary)";
  }

  nodeMarkerSymbol(node: IConstellationNodeDto): string {
    if (node.nodeType === "TAG") return "#";
    if (node.nodeType === "SYMBOL") return "◆";

    switch (node.glyph) {
      case "star":
        return "★";
      case "sun":
        return "☀";
      case "triangle":
        return "▲";
      case "diamond":
        return "◈";
      case "droplet":
        return "●";
      case "wave":
        return "≈";
      case "leaf":
        return "❖";
      default:
        return "○";
    }
  }

  quadrantTextClass(quadrant: EmotionQuadrant): string {
    return QUADRANT_META[quadrant].accentTextClass;
  }

  displayEntryTitle(entry: IConstellationEntryItemDto): string {
    if (entry.title?.trim()) return entry.title;

    return this.#transloco.translate(entry.entryType === "DREAM" ? "entry.untitledDream" : "entry.untitledReflection");
  }

  timelineQueryParams(node: IConstellationNodeDto): Record<string, string> {
    const params: Record<string, string> = {};
    if (node.nodeType === "SYMBOL") params["symbolId"] = node.referenceId;
    if (node.nodeType === "EMOTION") params["emotionId"] = node.referenceId;
    if (node.nodeType === "TAG") params["tagId"] = node.referenceId;
    if (this.startDate()) params["startDate"] = this.startDate()!;
    if (this.endDate()) params["endDate"] = this.endDate()!;

    return params;
  }

  nodeAriaLabel(node: IConstellationNodeDto): string {
    return this.#transloco.translate("analytics.constellation.nodeAria", {
      label: node.label,
      type: this.#transloco.translate(`analytics.nodeTypes.${node.nodeType}`),
      degree: node.degree,
      count: node.occurrenceCount,
    });
  }

  edgeAriaLabel(edge: IConstellationEdgeDto): string {
    const nodes = this.constellation()?.nodes ?? [];
    const source = nodes.find((node) => node.key === edge.sourceKey)?.label ?? "";
    const target = nodes.find((node) => node.key === edge.targetKey)?.label ?? "";

    return this.#transloco.translate("analytics.constellation.edgeAria", {
      source,
      target,
      weight: edge.weight,
    });
  }

  #pushHistory(ref: IConstellationFocusRef): void {
    this.focusHistory.update((items) => {
      const filtered = items.filter((item) => item.key !== ref.key);
      return [...filtered, ref].slice(-MAX_HISTORY_ITEMS);
    });
  }

  #emitGraphFilter(): void {
    this.#graphFilter$.next({
      centerType: this.centerType() ?? undefined,
      centerId: this.centerId() ?? undefined,
      depth: this.depth(),
      minFrequency: this.minFrequency(),
      includeDrafts: this.includeDrafts(),
      startDate: this.startDate() ?? undefined,
      endDate: this.endDate() ?? undefined,
    });
  }

  #emitEntriesFilter(
    nodeType: GraphNodeType,
    nodeId: string,
    connectedNodeType?: GraphNodeType,
    connectedNodeId?: string
  ): void {
    this.#entriesFilter$.next({
      nodeType,
      nodeId,
      connectedNodeType,
      connectedNodeId,
      includeDrafts: this.includeDrafts(),
      startDate: this.startDate() ?? undefined,
      endDate: this.endDate() ?? undefined,
    });
  }

  #setupFetchConstellation(): void {
    this.#graphFilter$
      .asObservable()
      .pipe(
        tap(() => this.constellationLoading.set(true)),
        switchMap((filter) =>
          this.#analyticsService.getConstellation$(filter).pipe(finalize(() => this.constellationLoading.set(false)))
        ),
        takeUntilDestroyed(this.#destroyRef)
      )
      .subscribe({
        next: (res) => {
          this.constellation.set(res);
          if (res.center) {
            this.centerType.set(res.center.nodeType);
            this.centerId.set(res.center.referenceId);
            if (this.focusHistory().length === 0) {
              this.#pushHistory({
                type: res.center.nodeType,
                id: res.center.referenceId,
                key: res.center.key,
                label: res.center.label,
              });
            }
            this.#emitEntriesFilter(res.center.nodeType, res.center.referenceId);
          } else {
            this.linkedEntries.set([]);
          }
        },
        error: (error) => this.errorHandler.handleError(error),
      });
  }

  #setupFetchEntries(): void {
    this.#entriesFilter$
      .asObservable()
      .pipe(
        switchMap((filter) => {
          if (!filter) return EMPTY;

          this.entriesLoading.set(true);
          return this.#analyticsService
            .getConstellationEntries$(filter)
            .pipe(finalize(() => this.entriesLoading.set(false)));
        }),
        takeUntilDestroyed(this.#destroyRef)
      )
      .subscribe({
        next: (entries) => this.linkedEntries.set(entries),
        error: (error) => this.errorHandler.handleError(error),
      });
  }
}
