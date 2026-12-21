import { DecimalPipe, NgClass } from "@angular/common";
import { Component, computed, DestroyRef, inject, OnInit, signal } from "@angular/core";
import { takeUntilDestroyed, toSignal } from "@angular/core/rxjs-interop";
import { TranslocoPipe, TranslocoService } from "@jsverse/transloco";
import { BehaviorSubject, finalize, switchMap, tap } from "rxjs";
import { BaseComponent } from "../../../shared/base.component";
import { EmotionGlyphComponent } from "../../../shared/ui/emotion-glyph/emotion-glyph.component";
import { EmptyStateComponent } from "../../../shared/ui/empty-state/empty-state.component";
import { EmotionQuadrant } from "../../../shared/ui/models/domain-ui.types";
import { ToggleSwitchComponent } from "../../../shared/ui/toggle-switch/toggle-switch.component";
import { formatLocalizedDate, parseIsoDate, toIsoDate } from "../../../shared/ui/utils/calendar.util";
import { QUADRANT_META } from "../../../shared/ui/utils/emotion-palette.util";
import { AnalyticsService } from "../analytics.service";
import { IWeeklySummaryDto } from "../models/analytics-dto";
import { IWeeklySummaryFilter } from "../models/analytics-filter";

function getIsoWeekMonday(reference: Date): string {
  const day = reference.getDay();
  const offset = day === 0 ? -6 : 1 - day;
  const monday = new Date(reference.getFullYear(), reference.getMonth(), reference.getDate() + offset);
  return toIsoDate(monday.getFullYear(), monday.getMonth(), monday.getDate());
}

function shiftIsoDate(iso: string, deltaDays: number): string {
  const parsed = parseIsoDate(iso) ?? new Date();
  const shifted = new Date(parsed.getFullYear(), parsed.getMonth(), parsed.getDate() + deltaDays);
  return toIsoDate(shifted.getFullYear(), shifted.getMonth(), shifted.getDate());
}

@Component({
  selector: "oneiros-weekly-summary",
  standalone: true,
  imports: [DecimalPipe, NgClass, TranslocoPipe, EmotionGlyphComponent, EmptyStateComponent, ToggleSwitchComponent],
  template: `
    <section
      class="flex flex-col gap-5 rounded-organic-lg border border-border-subtle bg-surface p-5 sm:p-6"
      data-testid="weekly-summary-section">
      <header class="flex flex-col gap-3 sm:flex-row sm:items-start sm:justify-between">
        <div class="flex flex-col gap-1">
          <h2 class="oneiros-prose-title text-xl font-semibold text-primary">
            {{ "analytics.weekly.title" | transloco }}
          </h2>
          <p class="text-xs text-secondary sm:text-sm">
            {{ "analytics.weekly.subtitle" | transloco }}
          </p>
        </div>

        <div class="flex flex-wrap items-center gap-2">
          <button
            type="button"
            data-testid="weekly-prev-button"
            class="inline-flex min-h-11 items-center gap-1.5 rounded-organic-sm border border-border-subtle bg-elevated px-3.5 py-2 text-xs font-medium text-primary transition-colors hover:border-accent-primary/60"
            (click)="onShiftWeek(-7)">
            <svg
              class="h-4 w-4"
              viewBox="0 0 24 24"
              fill="none"
              stroke="currentColor"
              stroke-width="2"
              aria-hidden="true">
              <path d="m15 18-6-6 6-6" stroke-linecap="round" stroke-linejoin="round" />
            </svg>
            <span>{{ "analytics.weekly.previousWeek" | transloco }}</span>
          </button>

          <button
            type="button"
            data-testid="weekly-next-button"
            class="inline-flex min-h-11 items-center gap-1.5 rounded-organic-sm border border-border-subtle bg-elevated px-3.5 py-2 text-xs font-medium text-primary transition-colors hover:border-accent-primary/60 disabled:cursor-not-allowed disabled:opacity-40"
            [disabled]="isCurrentWeek()"
            (click)="onShiftWeek(7)">
            <span>{{ "analytics.weekly.nextWeek" | transloco }}</span>
            <svg
              class="h-4 w-4"
              viewBox="0 0 24 24"
              fill="none"
              stroke="currentColor"
              stroke-width="2"
              aria-hidden="true">
              <path d="m9 18 6-6-6-6" stroke-linecap="round" stroke-linejoin="round" />
            </svg>
          </button>

          @if (!isCurrentWeek()) {
            <button
              type="button"
              data-testid="weekly-current-button"
              class="min-h-11 rounded-organic-sm border border-accent-primary/50 bg-accent-primary/15 px-3 text-xs font-medium text-accent-primary transition-colors hover:bg-accent-primary/25"
              (click)="onGoToCurrentWeek()">
              {{ "analytics.weekly.currentWeek" | transloco }}
            </button>
          }
        </div>
      </header>

      <div class="flex flex-wrap items-center justify-between gap-3 border-y border-border-subtle/70 py-3">
        <span data-testid="weekly-range-label" class="text-sm font-medium text-primary">
          {{ weekRangeLabel() }}
        </span>

        <div class="w-full sm:w-auto">
          <oneiros-toggle-switch
            inputId="weekly-include-drafts"
            data-testid="weekly-include-drafts"
            [label]="'analytics.climate.includeDrafts' | transloco"
            (valueChange)="onToggleIncludeDrafts($event)" />
        </div>
      </div>

      @if (weeklyLoading() && !summary()) {
        <p class="py-10 text-center text-sm text-secondary">{{ "common.loading" | transloco }}</p>
      } @else if (summary(); as currentWeek) {
        @if (currentWeek.totalEntries === 0 && currentWeek.recallLogCount === 0) {
          <oneiros-empty-state
            data-testid="weekly-empty-state"
            illustration="hourglass"
            [title]="'analytics.weekly.emptyTitle' | transloco"
            [description]="'analytics.weekly.emptyDescription' | transloco"
            [actionLabel]="'nav.quickCapture' | transloco"
            (actionClick)="onGoToLiminar()" />
        } @else {
          <p
            data-testid="weekly-factual-synthesis"
            class="oneiros-prose rounded-organic-md border border-accent-primary/35 bg-elevated/50 px-4 py-3.5 text-sm leading-relaxed text-primary">
            {{ factualSynthesis() }}
          </p>

          <div class="grid gap-3 sm:grid-cols-2 lg:grid-cols-4" data-testid="weekly-kpis">
            <article class="flex flex-col gap-1 rounded-organic-md border border-border-subtle bg-elevated/40 p-4">
              <span class="text-xs font-medium text-secondary">{{ "analytics.weekly.entries" | transloco }}</span>
              <div class="flex items-baseline gap-2">
                <span class="text-2xl font-semibold text-primary" data-testid="weekly-total-entries">
                  {{ currentWeek.totalEntries }}
                </span>
                <span class="text-xs font-medium text-secondary" data-testid="weekly-entries-delta">
                  {{ formatDelta(currentWeek.entriesDelta) }}
                </span>
              </div>
              <span class="text-xs text-secondary">
                {{
                  "analytics.weekly.typeBreakdown"
                    | transloco: { dreams: currentWeek.dreamCount, reflections: currentWeek.reflectionCount }
                }}
              </span>
            </article>

            <article class="flex flex-col gap-1 rounded-organic-md border border-border-subtle bg-elevated/40 p-4">
              <span class="text-xs font-medium text-secondary">{{ "analytics.weekly.consistency" | transloco }}</span>
              <div class="flex items-baseline gap-2">
                <span class="text-2xl font-semibold text-primary" data-testid="weekly-active-days">
                  {{ currentWeek.activeDaysCount }}/7
                </span>
                <span class="text-xs font-medium text-secondary">
                  {{ formatDelta(currentWeek.activeDaysCount - currentWeek.previousWeekActiveDays) }}
                </span>
              </div>
              <span class="text-xs text-secondary">
                {{ "analytics.weekly.recallIncluded" | transloco: { count: currentWeek.recallLogCount } }}
              </span>
            </article>

            <article class="flex flex-col gap-1 rounded-organic-md border border-border-subtle bg-elevated/40 p-4">
              <span class="text-xs font-medium text-secondary">{{
                "analytics.weekly.averageClarity" | transloco
              }}</span>
              <span class="text-2xl font-semibold text-primary" data-testid="weekly-clarity">
                @if (currentWeek.averageClarity !== null) {
                  {{ currentWeek.averageClarity | number: "1.1-1" }} / 5
                } @else {
                  —
                }
              </span>
              <span class="text-xs text-secondary">{{ "analytics.weekly.clarityHint" | transloco }}</span>
            </article>

            <article class="flex flex-col gap-1 rounded-organic-md border border-border-subtle bg-elevated/40 p-4">
              <span class="text-xs font-medium text-secondary">{{
                "analytics.weekly.recurrencesTitle" | transloco
              }}</span>
              <span class="text-2xl font-semibold text-primary" data-testid="weekly-recurrences-count">
                {{ currentWeek.recurrences.length }}
              </span>
              <span class="text-xs text-secondary">{{ "analytics.weekly.recurrencesHint" | transloco }}</span>
            </article>
          </div>

          <div class="grid gap-4 lg:grid-cols-3">
            <article class="flex flex-col gap-3 rounded-organic-md border border-border-subtle bg-canvas/35 p-4">
              <h3 class="text-xs font-semibold uppercase tracking-wide text-secondary">
                {{ "analytics.weekly.topSymbols" | transloco }}
              </h3>
              <div class="flex flex-col gap-2">
                @for (symbol of currentWeek.topSymbols; track symbol.id) {
                  <div class="flex items-center justify-between gap-2 text-xs">
                    <span class="min-w-0 truncate font-medium text-primary">
                      {{ symbol.name }}
                      @if (symbol.categoryName) {
                        <span class="text-secondary">({{ symbol.categoryName }})</span>
                      }
                    </span>
                    <span class="shrink-0 text-secondary">
                      {{ "analytics.occurrences" | transloco: { count: symbol.occurrenceCount } }}
                    </span>
                  </div>
                } @empty {
                  <p class="text-xs text-secondary">{{ "analytics.emptyRanking" | transloco }}</p>
                }
              </div>
            </article>

            <article class="flex flex-col gap-3 rounded-organic-md border border-border-subtle bg-canvas/35 p-4">
              <h3 class="text-xs font-semibold uppercase tracking-wide text-secondary">
                {{ "analytics.weekly.topEmotions" | transloco }}
              </h3>
              <div class="flex flex-col gap-2">
                @for (emotion of currentWeek.topEmotions; track emotion.id) {
                  <div class="flex items-center justify-between gap-2 text-xs">
                    <span class="flex min-w-0 items-center gap-1.5 font-medium text-primary">
                      <span [ngClass]="emotion.quadrant ? quadrantTextClass(emotion.quadrant) : 'text-secondary'">
                        <oneiros-emotion-glyph [glyph]="emotion.glyph" size="sm" />
                      </span>
                      <span class="truncate">{{ emotion.name }}</span>
                    </span>
                    <span class="shrink-0 text-secondary">
                      {{ "analytics.occurrences" | transloco: { count: emotion.occurrenceCount } }}
                    </span>
                  </div>
                } @empty {
                  <p class="text-xs text-secondary">{{ "analytics.emptyRanking" | transloco }}</p>
                }
              </div>
            </article>

            <article class="flex flex-col gap-3 rounded-organic-md border border-border-subtle bg-canvas/35 p-4">
              <h3 class="text-xs font-semibold uppercase tracking-wide text-secondary">
                {{ "analytics.weekly.quadrantShare" | transloco }}
              </h3>
              <div class="flex flex-col gap-2.5">
                @for (item of currentWeek.quadrants; track item.quadrant) {
                  <div class="flex flex-col gap-1">
                    <div class="flex items-center justify-between gap-2 text-xs">
                      <span class="flex min-w-0 items-center gap-1.5 text-primary">
                        <span [ngClass]="quadrantTextClass(item.quadrant)">
                          <oneiros-emotion-glyph [glyph]="defaultGlyphForQuadrant(item.quadrant)" size="sm" />
                        </span>
                        <span class="truncate">{{
                          "domain.emotions.quadrants." + item.quadrant + ".title" | transloco
                        }}</span>
                      </span>
                      <span class="shrink-0 text-secondary">{{ item.percentage | number: "1.0-0" }}%</span>
                    </div>
                    <div class="h-1.5 w-full overflow-hidden rounded-organic-pill bg-elevated">
                      <div
                        class="h-full rounded-organic-pill"
                        [ngClass]="quadrantBarClass(item.quadrant)"
                        [style.width.%]="item.percentage"></div>
                    </div>
                  </div>
                }
              </div>
            </article>
          </div>

          @if (currentWeek.recurrences.length > 0) {
            <div
              class="flex flex-col gap-2.5 rounded-organic-md border border-border-subtle bg-elevated/40 p-4"
              data-testid="weekly-recurrences-list">
              <h3 class="text-xs font-semibold uppercase tracking-wide text-secondary">
                {{ "analytics.weekly.detectedRecurrences" | transloco }}
              </h3>
              <div class="flex flex-wrap gap-2">
                @for (item of currentWeek.recurrences; track item.itemType + "-" + item.referenceId) {
                  <span
                    class="inline-flex items-center gap-1.5 rounded-organic-pill border border-border-subtle bg-surface px-3 py-1.5 text-xs font-medium text-primary">
                    @if (item.itemType === "EMOTION") {
                      <span [ngClass]="item.quadrant ? quadrantTextClass(item.quadrant) : 'text-secondary'">
                        <oneiros-emotion-glyph [glyph]="item.glyph" size="sm" />
                      </span>
                    }
                    <span>{{ item.name }}</span>
                    <span class="text-secondary">
                      ({{ "analytics.weekly.entriesCountShort" | transloco: { count: item.occurrenceCount } }})
                    </span>
                  </span>
                }
              </div>
            </div>
          }
        }
      }
    </section>
  `,
  host: {
    class: "block w-full",
  },
})
export class WeeklySummaryComponent extends BaseComponent implements OnInit {
  #currentWeekStart = getIsoWeekMonday(new Date());

  selectedWeekStart = signal<string>(this.#currentWeekStart);
  includeDrafts = signal<boolean>(false);

  summary = signal<IWeeklySummaryDto | null>(null);
  weeklyLoading = signal<boolean>(false);

  readonly #filter$ = new BehaviorSubject<IWeeklySummaryFilter>({
    weekStart: this.#currentWeekStart,
    includeDrafts: false,
  });
  readonly #analyticsService = inject(AnalyticsService);
  readonly #transloco = inject(TranslocoService);
  readonly #destroyRef = inject(DestroyRef);

  #activeLang = toSignal(this.#transloco.langChanges$, {
    initialValue: this.#transloco.getActiveLang() || "pt-BR",
  });

  isCurrentWeek = computed<boolean>(() => this.selectedWeekStart() >= this.#currentWeekStart);

  weekRangeLabel = computed<string>(() => {
    const locale = this.#activeLang() || "pt-BR";
    const start = this.summary()?.startDate ?? this.selectedWeekStart();
    const end = this.summary()?.endDate ?? shiftIsoDate(start, 6);

    return `${formatLocalizedDate(start, locale)} — ${formatLocalizedDate(end, locale)}`;
  });

  factualSynthesis = computed<string>(() => {
    this.#activeLang();
    const data = this.summary();
    if (!data) return "";

    const base = this.#transloco.translate("analytics.weekly.synthesisBase", {
      entries: data.totalEntries,
      activeDays: data.activeDaysCount,
    });

    const topSymbol = data.topSymbols[0];
    if (topSymbol) {
      const symbolClause = this.#transloco.translate("analytics.weekly.synthesisTopSymbol", {
        name: topSymbol.name,
        count: topSymbol.occurrenceCount,
      });
      return `${base} ${symbolClause}`;
    }

    const topEmotion = data.topEmotions[0];
    if (topEmotion) {
      const emotionClause = this.#transloco.translate("analytics.weekly.synthesisTopEmotion", {
        name: topEmotion.name,
        count: topEmotion.occurrenceCount,
      });
      return `${base} ${emotionClause}`;
    }

    return base;
  });

  ngOnInit(): void {
    this.#fetchWeeklySummary();
  }

  onShiftWeek(deltaDays: number): void {
    const nextStart = shiftIsoDate(this.selectedWeekStart(), deltaDays);
    if (nextStart > this.#currentWeekStart) return;

    this.selectedWeekStart.set(nextStart);
    this.#emitFilter();
  }

  onGoToCurrentWeek(): void {
    this.selectedWeekStart.set(this.#currentWeekStart);
    this.#emitFilter();
  }

  onToggleIncludeDrafts(includeDrafts: boolean): void {
    this.includeDrafts.set(includeDrafts);
    this.#emitFilter();
  }

  onGoToLiminar(): void {
    this.router.navigateByUrl("/liminar");
  }

  formatDelta(delta: number): string {
    if (delta > 0) return `+${delta}`;
    if (delta < 0) return `${delta}`;

    return "0";
  }

  defaultGlyphForQuadrant(quadrant: EmotionQuadrant): string {
    return QUADRANT_META[quadrant].defaultGlyph;
  }

  quadrantTextClass(quadrant: EmotionQuadrant): string {
    return QUADRANT_META[quadrant].accentTextClass;
  }

  quadrantBarClass(quadrant: EmotionQuadrant): Record<string, boolean> {
    return {
      "bg-emotion-q1-primary": quadrant === "HIGH_ENERGY_POSITIVE",
      "bg-emotion-q2-primary": quadrant === "HIGH_ENERGY_NEGATIVE",
      "bg-emotion-q3-primary": quadrant === "LOW_ENERGY_NEGATIVE",
      "bg-emotion-q4-primary": quadrant === "LOW_ENERGY_POSITIVE",
    };
  }

  #emitFilter(): void {
    this.#filter$.next({
      weekStart: this.selectedWeekStart(),
      includeDrafts: this.includeDrafts(),
    });
  }

  #fetchWeeklySummary(): void {
    this.#filter$
      .asObservable()
      .pipe(
        tap(() => this.weeklyLoading.set(true)),
        switchMap((filter) =>
          this.#analyticsService.getWeeklySummary$(filter).pipe(finalize(() => this.weeklyLoading.set(false)))
        ),
        takeUntilDestroyed(this.#destroyRef)
      )
      .subscribe({
        next: (res) => this.summary.set(res),
        error: (error) => this.errorHandler.handleError(error),
      });
  }
}
