import { DatePipe, DecimalPipe } from "@angular/common";
import { Component, computed, DestroyRef, inject, OnInit, signal } from "@angular/core";
import { takeUntilDestroyed, toSignal } from "@angular/core/rxjs-interop";
import { ReactiveFormsModule } from "@angular/forms";
import { TranslocoPipe, TranslocoService } from "@jsverse/transloco";
import { BehaviorSubject, finalize, forkJoin, switchMap, tap } from "rxjs";
import { BaseComponent } from "../../shared/base.component";
import { FormGroupOf } from "../../shared/types/form-group-of.type";
import {
  DateRangePickerComponent,
  EmptyStateComponent,
  ISegmentedOption,
  SegmentedControlComponent,
} from "../../shared/ui";
import { AnalyticsService } from "./analytics.service";
import { CooccurrenceGraphComponent } from "./cooccurrence-graph/cooccurrence-graph.component";
import { DreamClimateComponent } from "./dream-climate/dream-climate.component";
import { WeeklySummaryComponent } from "./weekly-summary/weekly-summary.component";
import {
  IAnalyticsSummaryDto,
  ICooccurrenceGraphDto,
  IRankingItemDto,
  ITimelinePointDto,
  TimelinePeriod,
} from "./models/analytics-dto";
import { IAnalyticsFilter, IAnalyticsFilterForm } from "./models/analytics-filter";

@Component({
  selector: "oneiros-analytics",
  standalone: true,
  imports: [
    DatePipe,
    DecimalPipe,
    ReactiveFormsModule,
    TranslocoPipe,
    DateRangePickerComponent,
    EmptyStateComponent,
    SegmentedControlComponent,
    CooccurrenceGraphComponent,
    DreamClimateComponent,
    WeeklySummaryComponent,
  ],
  template: `
    <section class="mx-auto flex w-full max-w-6xl flex-col gap-6">
      <header class="flex flex-col gap-1.5">
        <h1 class="oneiros-prose-title text-2xl font-semibold text-primary">
          {{ "analytics.title" | transloco }}
        </h1>
        <p class="text-sm text-secondary">
          {{ "analytics.subtitle" | transloco }}
        </p>
      </header>

      <oneiros-weekly-summary />

      <oneiros-dream-climate />

      <form
        class="grid gap-4 rounded-organic-lg border border-border-subtle bg-surface p-4 sm:grid-cols-2 lg:grid-cols-[1fr_16rem_auto] lg:items-end sm:p-5"
        [formGroup]="analyticsFilterFg"
        data-testid="analytics-period-form">
        <oneiros-date-range-picker
          inputId="analytics-date-range"
          data-testid="analytics-date-range"
          formControlName="dateRange"
          [label]="'analytics.periodFilter' | transloco" />

        <div class="flex flex-col gap-1.5">
          <span class="text-sm font-medium text-primary">{{ "analytics.granularity" | transloco }}</span>
          <oneiros-segmented-control
            data-testid="analytics-period-control"
            formControlName="period"
            [options]="periodOptions()"
            [ariaLabel]="'analytics.granularity' | transloco" />
        </div>

        <div class="flex items-center justify-end">
          @if (hasDateRange()) {
            <button
              type="button"
              data-testid="analytics-clear-period"
              class="min-h-11 w-full rounded-organic-sm border border-border-subtle bg-elevated px-4 py-2 text-xs font-medium text-primary transition-colors hover:border-accent-primary/60 sm:w-auto"
              (click)="onClearPeriod()">
              {{ "analytics.clearPeriod" | transloco }}
            </button>
          }
        </div>
      </form>

      @if (analyticsLoading() && !summary()) {
        <p class="py-12 text-center text-sm text-secondary">{{ "common.loading" | transloco }}</p>
      } @else if (summary(); as currentSummary) {
        @if (currentSummary.totalEntries === 0) {
          <oneiros-empty-state
            data-testid="analytics-empty-state"
            illustration="constellation"
            [title]="'emptyStates.constellation.title' | transloco"
            [description]="'emptyStates.constellation.description' | transloco"
            [actionLabel]="'emptyStates.constellation.action' | transloco"
            (actionClick)="onExploreEntries()" />
        } @else {
          <section class="grid gap-4 sm:grid-cols-3" data-testid="analytics-kpis">
            <article class="flex flex-col gap-1 rounded-organic-lg border border-border-subtle bg-surface p-5">
              <span class="text-xs font-medium uppercase tracking-wide text-secondary">
                {{ "analytics.totalEntries" | transloco }}
              </span>
              <span class="text-3xl font-semibold text-primary" data-testid="kpi-total-entries">
                {{ currentSummary.totalEntries }}
              </span>
            </article>

            <article class="flex flex-col gap-1 rounded-organic-lg border border-accent-primary/40 bg-surface p-5">
              <span class="text-xs font-medium uppercase tracking-wide text-accent-primary">
                {{ "analytics.dreams" | transloco }}
              </span>
              <div class="flex items-baseline gap-2">
                <span class="text-3xl font-semibold text-primary" data-testid="kpi-dream-count">
                  {{ currentSummary.dreamCount }}
                </span>
                <span class="text-sm text-accent-primary">
                  {{ currentSummary.dreamPercentage | number: "1.0-1" }}%
                </span>
              </div>
            </article>

            <article class="flex flex-col gap-1 rounded-organic-lg border border-accent-warm/40 bg-surface p-5">
              <span class="text-xs font-medium uppercase tracking-wide text-accent-warm">
                {{ "analytics.reflections" | transloco }}
              </span>
              <div class="flex items-baseline gap-2">
                <span class="text-3xl font-semibold text-primary" data-testid="kpi-reflection-count">
                  {{ currentSummary.reflectionCount }}
                </span>
                <span class="text-sm text-accent-warm">
                  {{ currentSummary.reflectionPercentage | number: "1.0-1" }}%
                </span>
              </div>
            </article>
          </section>

          <section class="flex flex-col gap-3 rounded-organic-lg border border-border-subtle bg-surface p-5">
            <div class="flex flex-wrap items-center justify-between gap-2 text-xs">
              <h2 class="text-sm font-semibold text-primary">{{ "analytics.distribution" | transloco }}</h2>
              <span class="text-secondary">
                {{
                  "analytics.distributionRatio"
                    | transloco
                      : {
                          dreams: (currentSummary.dreamPercentage | number: "1.0-1"),
                          reflections: (currentSummary.reflectionPercentage | number: "1.0-1"),
                        }
                }}
              </span>
            </div>

            <div class="flex h-3 w-full overflow-hidden rounded-organic-pill bg-elevated">
              <div
                class="h-full bg-accent-primary transition-all"
                [style.width.%]="currentSummary.dreamPercentage"></div>
              <div
                class="h-full bg-accent-warm transition-all"
                [style.width.%]="currentSummary.reflectionPercentage"></div>
            </div>
          </section>

          <section class="grid gap-4 lg:grid-cols-3" data-testid="analytics-rankings">
            <article class="flex flex-col gap-3 rounded-organic-lg border border-border-subtle bg-surface p-5">
              <h2 class="text-sm font-semibold text-primary">{{ "analytics.topSymbols" | transloco }}</h2>
              <div class="flex flex-col gap-3">
                @for (item of currentSummary.topSymbols; track item.id) {
                  <div class="flex flex-col gap-1">
                    <div class="flex items-center justify-between gap-2 text-xs">
                      <span class="min-w-0 truncate font-medium text-primary">
                        {{ item.name }}
                        @if (item.categoryName) {
                          <span class="text-secondary">({{ item.categoryName }})</span>
                        }
                      </span>
                      <span class="shrink-0 text-secondary">
                        {{ "analytics.occurrences" | transloco: { count: item.occurrenceCount } }}
                      </span>
                    </div>
                    <div class="h-2 w-full overflow-hidden rounded-organic-pill bg-elevated">
                      <div
                        class="h-full rounded-organic-pill bg-accent-primary"
                        [style.width.%]="rankingBarWidth(item, currentSummary.topSymbols)"></div>
                    </div>
                  </div>
                } @empty {
                  <p class="text-xs text-secondary">{{ "analytics.emptyRanking" | transloco }}</p>
                }
              </div>
            </article>

            <article class="flex flex-col gap-3 rounded-organic-lg border border-border-subtle bg-surface p-5">
              <h2 class="text-sm font-semibold text-primary">{{ "analytics.topEmotions" | transloco }}</h2>
              <div class="flex flex-col gap-3">
                @for (item of currentSummary.topEmotions; track item.id) {
                  <div class="flex flex-col gap-1">
                    <div class="flex items-center justify-between gap-2 text-xs">
                      <span class="flex min-w-0 items-center gap-2 font-medium text-primary">
                        <span
                          class="h-2.5 w-2.5 shrink-0 rounded-full"
                          [style.backgroundColor]="item.colorHex || '#64748B'"></span>
                        <span class="truncate">{{ item.name }}</span>
                      </span>
                      <span class="shrink-0 text-secondary">
                        {{ "analytics.occurrences" | transloco: { count: item.occurrenceCount } }}
                      </span>
                    </div>
                    <div class="h-2 w-full overflow-hidden rounded-organic-pill bg-elevated">
                      <div
                        class="h-full rounded-organic-pill"
                        [style.backgroundColor]="item.colorHex || '#64748B'"
                        [style.width.%]="rankingBarWidth(item, currentSummary.topEmotions)"></div>
                    </div>
                  </div>
                } @empty {
                  <p class="text-xs text-secondary">{{ "analytics.emptyRanking" | transloco }}</p>
                }
              </div>
            </article>

            <article class="flex flex-col gap-3 rounded-organic-lg border border-border-subtle bg-surface p-5">
              <h2 class="text-sm font-semibold text-primary">{{ "analytics.topTags" | transloco }}</h2>
              <div class="flex flex-col gap-3">
                @for (item of currentSummary.topTags; track item.id) {
                  <div class="flex flex-col gap-1">
                    <div class="flex items-center justify-between gap-2 text-xs">
                      <span class="min-w-0 truncate font-medium text-primary">#{{ item.name }}</span>
                      <span class="shrink-0 text-secondary">
                        {{ "analytics.occurrences" | transloco: { count: item.occurrenceCount } }}
                      </span>
                    </div>
                    <div class="h-2 w-full overflow-hidden rounded-organic-pill bg-elevated">
                      <div
                        class="h-full rounded-organic-pill bg-accent-warm"
                        [style.width.%]="rankingBarWidth(item, currentSummary.topTags)"></div>
                    </div>
                  </div>
                } @empty {
                  <p class="text-xs text-secondary">{{ "analytics.emptyRanking" | transloco }}</p>
                }
              </div>
            </article>
          </section>

          <section
            class="flex flex-col gap-4 rounded-organic-lg border border-border-subtle bg-surface p-5 sm:p-6"
            data-testid="analytics-timeline">
            <div class="flex flex-wrap items-center justify-between gap-2">
              <h2 class="oneiros-prose-title text-base font-semibold text-primary">
                {{ "analytics.timeline" | transloco }}
              </h2>
              <span
                class="rounded-organic-pill border border-border-subtle bg-elevated px-3 py-1 text-xs text-secondary">
                {{ "analytics.periods." + currentSummary.timelinePeriod | transloco }}
              </span>
            </div>

            <div class="flex flex-col gap-3">
              @for (point of currentSummary.timeline; track point.periodStart) {
                <div class="grid gap-2 sm:grid-cols-[7rem_1fr_auto] sm:items-center" data-testid="timeline-point">
                  <span class="text-xs font-medium text-primary">
                    {{
                      point.periodStart | date: (currentSummary.timelinePeriod === "MONTH" ? "MM/yyyy" : "dd/MM/yyyy")
                    }}
                  </span>

                  <div class="flex h-3 w-full overflow-hidden rounded-organic-pill bg-elevated">
                    <div
                      class="h-full bg-accent-primary"
                      [style.width.%]="timelineSegmentWidth(point.dreamCount, currentSummary.timeline)"></div>
                    <div
                      class="h-full bg-accent-warm"
                      [style.width.%]="timelineSegmentWidth(point.reflectionCount, currentSummary.timeline)"></div>
                  </div>

                  <span class="text-xs text-secondary">
                    {{
                      "analytics.timelineEntries"
                        | transloco
                          : {
                              total: point.totalEntries,
                              dreams: point.dreamCount,
                              reflections: point.reflectionCount,
                            }
                    }}
                  </span>
                </div>
              } @empty {
                <p class="text-xs text-secondary">{{ "analytics.emptyTimeline" | transloco }}</p>
              }
            </div>
          </section>
        }
      }

      <oneiros-cooccurrence-graph [graph]="graph()" [loading]="analyticsLoading()" />
    </section>
  `,
  host: {
    class: "block w-full",
  },
})
export class AnalyticsComponent extends BaseComponent implements OnInit {
  summary = signal<IAnalyticsSummaryDto | null>(null);
  graph = signal<ICooccurrenceGraphDto | null>(null);
  analyticsLoading = signal<boolean>(false);
  activeStartDate = signal<string | null>(null);
  activeEndDate = signal<string | null>(null);
  hasDateRange = computed<boolean>(() => Boolean(this.activeStartDate() || this.activeEndDate()));

  readonly #filter$ = new BehaviorSubject<IAnalyticsFilter>({ period: "MONTH" });
  readonly #analyticsService = inject(AnalyticsService);
  readonly #transloco = inject(TranslocoService);
  readonly #destroyRef = inject(DestroyRef);

  #activeLang = toSignal(this.#transloco.langChanges$, {
    initialValue: this.#transloco.getActiveLang() || "pt-BR",
  });

  periodOptions = computed<ISegmentedOption<TimelinePeriod>[]>(() => {
    this.#activeLang();

    return [
      { value: "MONTH", label: this.#transloco.translate("analytics.periods.MONTH") },
      { value: "WEEK", label: this.#transloco.translate("analytics.periods.WEEK") },
    ];
  });

  analyticsFilterFg = this.fb.group<FormGroupOf<IAnalyticsFilterForm>>({
    dateRange: this.fb.control({ start: null, end: null }, { nonNullable: true }),
    period: this.fb.control("MONTH", { nonNullable: true }),
  });

  ngOnInit(): void {
    this.#setupFilterChanges();
    this.#fetchAnalytics();
  }

  onClearPeriod(): void {
    this.analyticsFilterFg.patchValue({ dateRange: { start: null, end: null } }, { emitEvent: false });
    this.#emitFilter();
  }

  onExploreEntries(): void {
    this.router.navigateByUrl("/entries");
  }

  rankingBarWidth(item: IRankingItemDto, items: readonly IRankingItemDto[]): number {
    const max = Math.max(1, ...items.map((current) => current.occurrenceCount));

    return Math.round((item.occurrenceCount / max) * 100);
  }

  timelineSegmentWidth(count: number, points: readonly ITimelinePointDto[]): number {
    const max = Math.max(1, ...points.map((point) => point.totalEntries));

    return Number(((count / max) * 100).toFixed(2));
  }

  #setupFilterChanges(): void {
    this.analyticsFilterFg.valueChanges.pipe(takeUntilDestroyed(this.#destroyRef)).subscribe(() => this.#emitFilter());
  }

  #emitFilter(): void {
    const raw = this.analyticsFilterFg.getRawValue() as IAnalyticsFilterForm;
    const startDate = raw.dateRange?.start || undefined;
    const endDate = raw.dateRange?.end || undefined;

    this.activeStartDate.set(startDate ?? null);
    this.activeEndDate.set(endDate ?? null);

    this.#filter$.next({
      startDate,
      endDate,
      period: raw.period,
    });
  }

  #fetchAnalytics(): void {
    this.#filter$
      .asObservable()
      .pipe(
        tap(() => this.analyticsLoading.set(true)),
        switchMap((filter) =>
          forkJoin({
            summary: this.#analyticsService.getSummary$(filter),
            graph: this.#analyticsService.getGraph$(filter),
          }).pipe(finalize(() => this.analyticsLoading.set(false)))
        ),
        takeUntilDestroyed(this.#destroyRef)
      )
      .subscribe({
        next: ({ summary, graph }) => {
          this.summary.set(summary);
          this.graph.set(graph);
        },
        error: (error) => this.errorHandler.handleError(error),
      });
  }
}
