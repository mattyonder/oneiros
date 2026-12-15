import { DatePipe, DecimalPipe } from "@angular/common";
import { Component, computed, DestroyRef, inject, OnInit, signal } from "@angular/core";
import { takeUntilDestroyed } from "@angular/core/rxjs-interop";
import { ReactiveFormsModule } from "@angular/forms";
import { TranslocoPipe } from "@jsverse/transloco";
import { BehaviorSubject, finalize, forkJoin, switchMap, tap } from "rxjs";
import { BaseComponent } from "../../shared/base.component";
import { FormGroupOf } from "../../shared/types/form-group-of.type";
import { AnalyticsService } from "./analytics.service";
import { CooccurrenceGraphComponent } from "./cooccurrence-graph/cooccurrence-graph.component";
import {
  IAnalyticsSummaryDto,
  ICooccurrenceGraphDto,
  IRankingItemDto,
  ITimelinePointDto,
} from "./models/analytics-dto";
import { IAnalyticsFilter, IAnalyticsFilterForm } from "./models/analytics-filter";

@Component({
  selector: "oneiros-analytics",
  standalone: true,
  imports: [DatePipe, DecimalPipe, ReactiveFormsModule, TranslocoPipe, CooccurrenceGraphComponent],
  template: `
    <section class="mx-auto flex w-full max-w-6xl flex-col gap-6">
      <header class="flex flex-col gap-2">
        <h1 class="text-2xl font-semibold tracking-tight text-slate-100">
          {{ "analytics.title" | transloco }}
        </h1>
        <p class="text-sm text-slate-400">
          {{ "analytics.subtitle" | transloco }}
        </p>
      </header>

      <form
        class="grid gap-3 rounded-2xl border border-slate-800 bg-slate-900/70 p-4 sm:grid-cols-2 lg:grid-cols-4 lg:items-end"
        [formGroup]="analyticsFilterFg"
        data-testid="analytics-period-form">
        <div class="flex flex-col gap-1">
          <label class="text-xs font-medium text-slate-300" for="analytics-start-date">
            {{ "analytics.startDate" | transloco }}
          </label>
          <input
            id="analytics-start-date"
            type="date"
            formControlName="startDate"
            data-testid="analytics-start-date"
            class="w-full rounded-lg border border-slate-700 bg-slate-950 px-3 py-2 text-sm text-slate-100 focus:outline-none focus:ring-2 focus:ring-indigo-500" />
        </div>

        <div class="flex flex-col gap-1">
          <label class="text-xs font-medium text-slate-300" for="analytics-end-date">
            {{ "analytics.endDate" | transloco }}
          </label>
          <input
            id="analytics-end-date"
            type="date"
            formControlName="endDate"
            data-testid="analytics-end-date"
            class="w-full rounded-lg border border-slate-700 bg-slate-950 px-3 py-2 text-sm text-slate-100 focus:outline-none focus:ring-2 focus:ring-indigo-500" />
        </div>

        <div class="flex flex-col gap-1">
          <label class="text-xs font-medium text-slate-300" for="analytics-period">
            {{ "analytics.granularity" | transloco }}
          </label>
          <select
            id="analytics-period"
            formControlName="period"
            data-testid="analytics-period-select"
            class="w-full rounded-lg border border-slate-700 bg-slate-950 px-3 py-2 text-sm text-slate-100 focus:outline-none focus:ring-2 focus:ring-indigo-500">
            <option value="MONTH">{{ "analytics.periods.MONTH" | transloco }}</option>
            <option value="WEEK">{{ "analytics.periods.WEEK" | transloco }}</option>
          </select>
        </div>

        <div class="flex items-center justify-end">
          @if (hasDateRange()) {
            <button
              type="button"
              data-testid="analytics-clear-period"
              class="w-full rounded-lg border border-slate-700 px-3.5 py-2 text-xs font-medium text-slate-200 transition-colors hover:bg-slate-800 sm:w-auto"
              (click)="onClearPeriod()">
              {{ "analytics.clearPeriod" | transloco }}
            </button>
          }
        </div>
      </form>

      @if (analyticsLoading() && !summary()) {
        <p class="py-12 text-center text-sm text-slate-400">{{ "common.loading" | transloco }}</p>
      } @else if (summary(); as currentSummary) {
        <section class="grid gap-4 sm:grid-cols-3" data-testid="analytics-kpis">
          <article class="flex flex-col gap-1 rounded-2xl border border-slate-800 bg-slate-900/70 p-5">
            <span class="text-xs font-medium uppercase tracking-wide text-slate-400">
              {{ "analytics.totalEntries" | transloco }}
            </span>
            <span class="text-3xl font-semibold text-slate-100" data-testid="kpi-total-entries">
              {{ currentSummary.totalEntries }}
            </span>
          </article>

          <article class="flex flex-col gap-1 rounded-2xl border border-indigo-900/60 bg-slate-900/70 p-5">
            <span class="text-xs font-medium uppercase tracking-wide text-indigo-300">
              {{ "analytics.dreams" | transloco }}
            </span>
            <div class="flex items-baseline gap-2">
              <span class="text-3xl font-semibold text-slate-100" data-testid="kpi-dream-count">
                {{ currentSummary.dreamCount }}
              </span>
              <span class="text-sm text-indigo-300"> {{ currentSummary.dreamPercentage | number: "1.0-1" }}% </span>
            </div>
          </article>

          <article class="flex flex-col gap-1 rounded-2xl border border-emerald-900/60 bg-slate-900/70 p-5">
            <span class="text-xs font-medium uppercase tracking-wide text-emerald-300">
              {{ "analytics.reflections" | transloco }}
            </span>
            <div class="flex items-baseline gap-2">
              <span class="text-3xl font-semibold text-slate-100" data-testid="kpi-reflection-count">
                {{ currentSummary.reflectionCount }}
              </span>
              <span class="text-sm text-emerald-300">
                {{ currentSummary.reflectionPercentage | number: "1.0-1" }}%
              </span>
            </div>
          </article>
        </section>

        <section class="flex flex-col gap-3 rounded-2xl border border-slate-800 bg-slate-900/70 p-5">
          <div class="flex flex-wrap items-center justify-between gap-2 text-xs">
            <h2 class="text-sm font-semibold text-slate-100">{{ "analytics.distribution" | transloco }}</h2>
            <span class="text-slate-400">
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

          @if (currentSummary.totalEntries > 0) {
            <div class="flex h-3 w-full overflow-hidden rounded-full bg-slate-800">
              <div class="h-full bg-indigo-500 transition-all" [style.width.%]="currentSummary.dreamPercentage"></div>
              <div
                class="h-full bg-emerald-500 transition-all"
                [style.width.%]="currentSummary.reflectionPercentage"></div>
            </div>
          } @else {
            <p class="text-xs text-slate-500">{{ "analytics.emptySummary" | transloco }}</p>
          }
        </section>

        <section class="grid gap-4 lg:grid-cols-3" data-testid="analytics-rankings">
          <article class="flex flex-col gap-3 rounded-2xl border border-slate-800 bg-slate-900/70 p-5">
            <h2 class="text-sm font-semibold text-slate-100">{{ "analytics.topSymbols" | transloco }}</h2>
            <div class="flex flex-col gap-3">
              @for (item of currentSummary.topSymbols; track item.id) {
                <div class="flex flex-col gap-1">
                  <div class="flex items-center justify-between gap-2 text-xs">
                    <span class="min-w-0 truncate font-medium text-slate-200">
                      {{ item.name }}
                      @if (item.categoryName) {
                        <span class="text-slate-500">({{ item.categoryName }})</span>
                      }
                    </span>
                    <span class="shrink-0 text-slate-400">
                      {{ "analytics.occurrences" | transloco: { count: item.occurrenceCount } }}
                    </span>
                  </div>
                  <div class="h-2 w-full overflow-hidden rounded-full bg-slate-800">
                    <div
                      class="h-full rounded-full bg-indigo-500"
                      [style.width.%]="rankingBarWidth(item, currentSummary.topSymbols)"></div>
                  </div>
                </div>
              } @empty {
                <p class="text-xs text-slate-500">{{ "analytics.emptyRanking" | transloco }}</p>
              }
            </div>
          </article>

          <article class="flex flex-col gap-3 rounded-2xl border border-slate-800 bg-slate-900/70 p-5">
            <h2 class="text-sm font-semibold text-slate-100">{{ "analytics.topEmotions" | transloco }}</h2>
            <div class="flex flex-col gap-3">
              @for (item of currentSummary.topEmotions; track item.id) {
                <div class="flex flex-col gap-1">
                  <div class="flex items-center justify-between gap-2 text-xs">
                    <span class="flex min-w-0 items-center gap-2 font-medium text-slate-200">
                      <span
                        class="h-2.5 w-2.5 shrink-0 rounded-full"
                        [style.backgroundColor]="item.colorHex || '#64748B'"></span>
                      <span class="truncate">{{ item.name }}</span>
                    </span>
                    <span class="shrink-0 text-slate-400">
                      {{ "analytics.occurrences" | transloco: { count: item.occurrenceCount } }}
                    </span>
                  </div>
                  <div class="h-2 w-full overflow-hidden rounded-full bg-slate-800">
                    <div
                      class="h-full rounded-full"
                      [style.backgroundColor]="item.colorHex || '#64748B'"
                      [style.width.%]="rankingBarWidth(item, currentSummary.topEmotions)"></div>
                  </div>
                </div>
              } @empty {
                <p class="text-xs text-slate-500">{{ "analytics.emptyRanking" | transloco }}</p>
              }
            </div>
          </article>

          <article class="flex flex-col gap-3 rounded-2xl border border-slate-800 bg-slate-900/70 p-5">
            <h2 class="text-sm font-semibold text-slate-100">{{ "analytics.topTags" | transloco }}</h2>
            <div class="flex flex-col gap-3">
              @for (item of currentSummary.topTags; track item.id) {
                <div class="flex flex-col gap-1">
                  <div class="flex items-center justify-between gap-2 text-xs">
                    <span class="min-w-0 truncate font-medium text-slate-200">#{{ item.name }}</span>
                    <span class="shrink-0 text-slate-400">
                      {{ "analytics.occurrences" | transloco: { count: item.occurrenceCount } }}
                    </span>
                  </div>
                  <div class="h-2 w-full overflow-hidden rounded-full bg-slate-800">
                    <div
                      class="h-full rounded-full bg-emerald-500"
                      [style.width.%]="rankingBarWidth(item, currentSummary.topTags)"></div>
                  </div>
                </div>
              } @empty {
                <p class="text-xs text-slate-500">{{ "analytics.emptyRanking" | transloco }}</p>
              }
            </div>
          </article>
        </section>

        <section
          class="flex flex-col gap-4 rounded-2xl border border-slate-800 bg-slate-900/70 p-5 sm:p-6"
          data-testid="analytics-timeline">
          <div class="flex flex-wrap items-center justify-between gap-2">
            <h2 class="text-base font-semibold text-slate-100">{{ "analytics.timeline" | transloco }}</h2>
            <span class="rounded-md border border-slate-700 bg-slate-950 px-2.5 py-0.5 text-xs text-slate-300">
              {{ "analytics.periods." + currentSummary.timelinePeriod | transloco }}
            </span>
          </div>

          <div class="flex flex-col gap-3">
            @for (point of currentSummary.timeline; track point.periodStart) {
              <div class="grid gap-2 sm:grid-cols-[7rem_1fr_auto] sm:items-center" data-testid="timeline-point">
                <span class="text-xs font-medium text-slate-300">
                  {{ point.periodStart | date: (currentSummary.timelinePeriod === "MONTH" ? "MM/yyyy" : "dd/MM/yyyy") }}
                </span>

                <div class="flex h-3 w-full overflow-hidden rounded-full bg-slate-800">
                  <div
                    class="h-full bg-indigo-500"
                    [style.width.%]="timelineSegmentWidth(point.dreamCount, currentSummary.timeline)"></div>
                  <div
                    class="h-full bg-emerald-500"
                    [style.width.%]="timelineSegmentWidth(point.reflectionCount, currentSummary.timeline)"></div>
                </div>

                <span class="text-xs text-slate-400">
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
              <p class="text-xs text-slate-500">{{ "analytics.emptyTimeline" | transloco }}</p>
            }
          </div>
        </section>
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
  readonly #destroyRef = inject(DestroyRef);

  analyticsFilterFg = this.fb.group<FormGroupOf<IAnalyticsFilterForm>>({
    startDate: this.fb.control(null),
    endDate: this.fb.control(null),
    period: this.fb.control("MONTH", { nonNullable: true }),
  });

  ngOnInit(): void {
    this.#setupFilterChanges();
    this.#fetchAnalytics();
  }

  onClearPeriod(): void {
    this.analyticsFilterFg.patchValue({ startDate: null, endDate: null }, { emitEvent: false });
    this.#emitFilter();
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
    const startDate = raw.startDate || undefined;
    const endDate = raw.endDate || undefined;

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
