import { DecimalPipe, NgClass } from "@angular/common";
import { Component, computed, DestroyRef, inject, OnInit, signal } from "@angular/core";
import { takeUntilDestroyed, toSignal } from "@angular/core/rxjs-interop";
import { RouterLink } from "@angular/router";
import { TranslocoPipe, TranslocoService } from "@jsverse/transloco";
import { BehaviorSubject, finalize, switchMap, tap } from "rxjs";
import { BaseComponent } from "../../../shared/base.component";
import { EmotionGlyphComponent } from "../../../shared/ui/emotion-glyph/emotion-glyph.component";
import { EmptyStateComponent } from "../../../shared/ui/empty-state/empty-state.component";
import { EmotionQuadrant } from "../../../shared/ui/models/domain-ui.types";
import { ToggleSwitchComponent } from "../../../shared/ui/toggle-switch/toggle-switch.component";
import {
  formatLocalizedDate,
  formatMonthYearLabel,
  getWeekdayLabels,
  todayIsoDate,
  toIsoDate,
} from "../../../shared/ui/utils/calendar.util";
import { EMOTION_QUADRANTS, QUADRANT_META } from "../../../shared/ui/utils/emotion-palette.util";
import { AnalyticsService } from "../analytics.service";
import { IClimateDayDto, IDreamClimateDto } from "../models/analytics-dto";
import { IDreamClimateFilter } from "../models/analytics-filter";

interface IClimateCalendarCell {
  iso: string | null;
  dayNumber: number | null;
  isToday: boolean;
  activity: IClimateDayDto | null;
}

function formatYearMonth(year: number, monthIndex: number): string {
  return `${String(year).padStart(4, "0")}-${String(monthIndex + 1).padStart(2, "0")}`;
}

@Component({
  selector: "oneiros-dream-climate",
  standalone: true,
  imports: [
    DecimalPipe,
    NgClass,
    RouterLink,
    TranslocoPipe,
    EmotionGlyphComponent,
    EmptyStateComponent,
    ToggleSwitchComponent,
  ],
  template: `
    <section
      class="flex flex-col gap-5 rounded-organic-lg border border-border-subtle bg-surface p-5 sm:p-6"
      data-testid="dream-climate-section">
      <header class="flex flex-col gap-3 sm:flex-row sm:items-start sm:justify-between">
        <div class="flex flex-col gap-1">
          <h2 class="oneiros-prose-title text-xl font-semibold text-primary">
            {{ "analytics.climate.title" | transloco }}
          </h2>
          <p class="text-xs text-secondary sm:text-sm">
            {{ "analytics.climate.subtitle" | transloco }}
          </p>
        </div>

        <div class="flex flex-wrap items-center gap-2">
          <button
            type="button"
            data-testid="climate-prev-month"
            class="inline-flex min-h-11 min-w-11 items-center justify-center rounded-organic-sm border border-border-subtle bg-elevated px-3 text-xs font-medium text-primary transition-colors hover:border-accent-primary/60"
            [attr.aria-label]="'ui.date.previousMonth' | transloco"
            (click)="onChangeMonth(-1)">
            <svg
              class="h-4 w-4"
              viewBox="0 0 24 24"
              fill="none"
              stroke="currentColor"
              stroke-width="2"
              aria-hidden="true">
              <path d="m15 18-6-6 6-6" stroke-linecap="round" stroke-linejoin="round" />
            </svg>
          </button>

          <span
            data-testid="climate-month-label"
            class="oneiros-prose-title min-w-36 text-center text-base font-semibold text-primary">
            {{ monthLabel() }}
          </span>

          <button
            type="button"
            data-testid="climate-next-month"
            class="inline-flex min-h-11 min-w-11 items-center justify-center rounded-organic-sm border border-border-subtle bg-elevated px-3 text-xs font-medium text-primary transition-colors hover:border-accent-primary/60 disabled:cursor-not-allowed disabled:opacity-40"
            [disabled]="isCurrentMonth()"
            [attr.aria-label]="'ui.date.nextMonth' | transloco"
            (click)="onChangeMonth(1)">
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

          @if (!isCurrentMonth()) {
            <button
              type="button"
              data-testid="climate-current-month"
              class="min-h-11 rounded-organic-sm border border-accent-primary/50 bg-accent-primary/15 px-3 text-xs font-medium text-accent-primary transition-colors hover:bg-accent-primary/25"
              (click)="onGoToCurrentMonth()">
              {{ "analytics.climate.currentMonth" | transloco }}
            </button>
          }
        </div>
      </header>

      <div class="flex flex-wrap items-center justify-between gap-3 border-y border-border-subtle/70 py-3">
        @if (climate(); as currentClimate) {
          <div class="flex flex-wrap items-center gap-3 text-xs text-secondary" data-testid="climate-overview-stats">
            <span>
              {{ "analytics.climate.entriesCount" | transloco: { count: currentClimate.totalEntries } }}
            </span>
            <span aria-hidden="true">·</span>
            <span>
              {{ "analytics.climate.activeDaysCount" | transloco: { count: currentClimate.activeDays } }}
            </span>
            <span aria-hidden="true">·</span>
            <span>
              {{ "analytics.climate.recallLogsCount" | transloco: { count: currentClimate.totalRecallLogs } }}
            </span>
          </div>
        }

        <div class="w-full sm:w-auto">
          <oneiros-toggle-switch
            inputId="climate-include-drafts"
            data-testid="climate-include-drafts"
            [label]="'analytics.climate.includeDrafts' | transloco"
            (valueChange)="onToggleIncludeDrafts($event)" />
        </div>
      </div>

      @if (climateLoading() && !climate()) {
        <p class="py-10 text-center text-sm text-secondary">{{ "common.loading" | transloco }}</p>
      } @else if (climate(); as currentClimate) {
        @if (currentClimate.totalEntries === 0 && currentClimate.totalRecallLogs === 0) {
          <oneiros-empty-state
            data-testid="climate-empty-state"
            illustration="moon-phases"
            [title]="'analytics.climate.emptyTitle' | transloco"
            [description]="'analytics.climate.emptyDescription' | transloco"
            [actionLabel]="'nav.quickCapture' | transloco"
            (actionClick)="onGoToLiminar()" />
        } @else {
          <div class="grid gap-5 lg:grid-cols-[1.45fr_1fr] lg:items-start">
            <div class="flex flex-col gap-2">
              <div class="grid grid-cols-7 gap-1.5 text-center text-xs font-medium text-secondary">
                @for (weekday of weekdays(); track weekday) {
                  <span class="py-1">{{ weekday }}</span>
                }
              </div>

              <div class="grid grid-cols-7 gap-1.5 sm:gap-2" role="grid" data-testid="climate-calendar-grid">
                @for (cell of calendarCells(); track $index) {
                  @if (!cell.iso) {
                    <div class="min-h-11 rounded-organic-sm bg-transparent" aria-hidden="true"></div>
                  } @else if (cell.activity; as day) {
                    <button
                      type="button"
                      data-testid="climate-active-day"
                      class="relative flex min-h-11 flex-col items-center justify-center gap-0.5 rounded-organic-sm border px-1 py-1.5 text-xs transition-colors focus-visible:outline-2"
                      [attr.data-date]="cell.iso"
                      [attr.aria-label]="dayAriaLabel(day)"
                      [attr.aria-pressed]="selectedDate() === cell.iso"
                      [attr.aria-current]="cell.isToday ? 'date' : null"
                      [ngClass]="dayCellClasses(day, cell.isToday)"
                      (click)="onSelectDay(cell.iso)">
                      <span class="font-semibold leading-none">{{ cell.dayNumber }}</span>

                      @if (day.dominantQuadrant) {
                        <span [ngClass]="quadrantTextClass(day.dominantQuadrant)">
                          <oneiros-emotion-glyph [glyph]="dayGlyph(day)" size="sm" />
                        </span>
                      } @else if (day.hasRecallLog && day.entryCount === 0) {
                        <span
                          data-testid="climate-recall-marker"
                          class="h-2 w-2 rounded-full border border-accent-warm bg-accent-warm/40"
                          aria-hidden="true"></span>
                      } @else {
                        <span class="h-2 w-2 rounded-full bg-secondary/70" aria-hidden="true"></span>
                      }

                      @if (day.hasRecallLog && day.entryCount > 0) {
                        <span
                          data-testid="climate-recall-badge"
                          class="absolute right-1 top-1 h-1.5 w-1.5 rounded-full bg-accent-warm"
                          aria-hidden="true"></span>
                      }
                    </button>
                  } @else {
                    <div
                      class="flex min-h-11 flex-col items-center justify-center rounded-organic-sm border border-border-subtle/40 bg-canvas/30 text-xs text-secondary/50"
                      [ngClass]="{ 'border-accent-warm/60 text-secondary': cell.isToday }"
                      [attr.aria-label]="emptyDayAriaLabel(cell.iso)">
                      <span>{{ cell.dayNumber }}</span>
                    </div>
                  }
                }
              </div>
            </div>

            <div class="flex flex-col gap-4">
              <div
                class="flex flex-col gap-3 rounded-organic-md border border-border-subtle bg-elevated/50 p-4"
                data-testid="climate-legend">
                <h3 class="text-xs font-semibold uppercase tracking-wide text-secondary">
                  {{ "analytics.climate.legendTitle" | transloco }}
                </h3>

                <div class="flex flex-col gap-2.5">
                  @for (item of currentClimate.quadrantDistribution; track item.quadrant) {
                    <div class="flex items-center justify-between gap-2 text-xs">
                      <span class="flex min-w-0 items-center gap-2 font-medium text-primary">
                        <span
                          class="inline-flex h-6 w-6 shrink-0 items-center justify-center rounded-organic-sm border"
                          [ngClass]="quadrantBadgeClasses(item.quadrant)">
                          <oneiros-emotion-glyph [glyph]="defaultGlyphForQuadrant(item.quadrant)" size="sm" />
                        </span>
                        <span class="truncate">{{
                          "domain.emotions.quadrants." + item.quadrant + ".title" | transloco
                        }}</span>
                      </span>
                      <span class="shrink-0 text-secondary">
                        {{ item.occurrenceCount }} ({{ item.percentage | number: "1.0-1" }}%)
                      </span>
                    </div>
                  }

                  <div class="flex items-center justify-between gap-2 border-t border-border-subtle/70 pt-2.5 text-xs">
                    <span class="flex items-center gap-2 text-primary">
                      <span
                        class="inline-flex h-6 w-6 items-center justify-center rounded-organic-sm border border-dashed border-accent-warm/70 bg-accent-warm/10">
                        <span class="h-2 w-2 rounded-full border border-accent-warm bg-accent-warm/40"></span>
                      </span>
                      <span>{{ "analytics.climate.noRecallLegend" | transloco }}</span>
                    </span>
                    <span class="text-secondary">{{ currentClimate.totalRecallLogs }}</span>
                  </div>

                  <div class="flex items-center justify-between gap-2 text-xs">
                    <span class="flex items-center gap-2 text-primary">
                      <span
                        class="inline-flex h-6 w-6 items-center justify-center rounded-organic-sm border border-border-subtle bg-surface">
                        <span class="h-2 w-2 rounded-full bg-secondary/70"></span>
                      </span>
                      <span>{{ "analytics.climate.noEmotionLegend" | transloco }}</span>
                    </span>
                    @if (currentClimate.unassignedEmotionCount > 0) {
                      <span class="text-secondary">{{ currentClimate.unassignedEmotionCount }}</span>
                    }
                  </div>
                </div>
              </div>

              @if (selectedDay(); as activeDay) {
                <article
                  class="flex flex-col gap-3 rounded-organic-md border border-accent-primary/45 bg-surface p-4"
                  data-testid="climate-day-detail">
                  <div class="flex items-center justify-between gap-2">
                    <h3 class="oneiros-prose-title text-base font-semibold text-primary">
                      {{ formatDayDate(activeDay.date) }}
                    </h3>
                    <button
                      type="button"
                      class="inline-flex min-h-11 min-w-11 items-center justify-center rounded-organic-sm text-xs text-secondary hover:bg-elevated hover:text-primary"
                      (click)="onClearSelectedDay()">
                      {{ "common.close" | transloco }}
                    </button>
                  </div>

                  <div class="flex flex-wrap items-center gap-2 text-xs text-secondary">
                    <span>{{ "analytics.climate.dayEntryCount" | transloco: { count: activeDay.entryCount } }}</span>
                    @if (activeDay.hasRecallLog) {
                      <span
                        class="rounded-organic-pill border border-accent-warm/50 bg-accent-warm/15 px-2.5 py-0.5 font-medium text-accent-warm">
                        {{ "analytics.climate.noRecallLegend" | transloco }}
                      </span>
                    }
                  </div>

                  @if (activeDay.emotions.length > 0) {
                    <div class="flex flex-wrap gap-2">
                      @for (emotion of activeDay.emotions; track emotion.id) {
                        <span
                          class="inline-flex items-center gap-1.5 rounded-organic-pill border bg-elevated px-3 py-1 text-xs font-medium text-primary"
                          [ngClass]="emotion.quadrant ? quadrantBorderClass(emotion.quadrant) : 'border-border-subtle'">
                          <span [ngClass]="emotion.quadrant ? quadrantTextClass(emotion.quadrant) : 'text-secondary'">
                            <oneiros-emotion-glyph [glyph]="emotion.glyph" size="sm" />
                          </span>
                          <span>{{ emotion.name }}</span>
                          @if (emotion.occurrenceCount > 1) {
                            <span class="text-secondary">×{{ emotion.occurrenceCount }}</span>
                          }
                        </span>
                      }
                    </div>
                  } @else if (activeDay.entryCount > 0) {
                    <p class="text-xs text-secondary">{{ "analytics.climate.dayNoEmotions" | transloco }}</p>
                  }

                  @if (activeDay.entryCount > 0) {
                    <a
                      data-testid="climate-day-timeline-link"
                      class="inline-flex min-h-11 items-center justify-center rounded-organic-sm bg-accent-primary px-4 py-2 text-xs font-semibold text-canvas transition-opacity hover:opacity-90"
                      [routerLink]="['/entries']"
                      [queryParams]="{ startDate: activeDay.date, endDate: activeDay.date }">
                      {{ "analytics.climate.openDayEntries" | transloco }}
                    </a>
                  }
                </article>
              } @else {
                <p class="rounded-organic-md border border-border-subtle/70 bg-canvas/30 p-3.5 text-xs text-secondary">
                  {{ "analytics.climate.selectDayHint" | transloco }}
                </p>
              }
            </div>
          </div>
        }
      }
    </section>
  `,
  host: {
    class: "block w-full",
  },
})
export class DreamClimateComponent extends BaseComponent implements OnInit {
  readonly quadrants = EMOTION_QUADRANTS;

  #now = new Date();
  #currentYear = this.#now.getFullYear();
  #currentMonthIndex = this.#now.getMonth();
  #todayIso = todayIsoDate(this.#now);

  viewYear = signal<number>(this.#currentYear);
  viewMonthIndex = signal<number>(this.#currentMonthIndex);
  includeDrafts = signal<boolean>(false);

  climate = signal<IDreamClimateDto | null>(null);
  climateLoading = signal<boolean>(false);
  selectedDate = signal<string | null>(null);

  readonly #filter$ = new BehaviorSubject<IDreamClimateFilter>({
    month: formatYearMonth(this.#currentYear, this.#currentMonthIndex),
    includeDrafts: false,
  });
  readonly #analyticsService = inject(AnalyticsService);
  readonly #transloco = inject(TranslocoService);
  readonly #destroyRef = inject(DestroyRef);

  #activeLang = toSignal(this.#transloco.langChanges$, {
    initialValue: this.#transloco.getActiveLang() || "pt-BR",
  });

  isCurrentMonth = computed<boolean>(
    () => this.viewYear() === this.#currentYear && this.viewMonthIndex() === this.#currentMonthIndex
  );

  monthLabel = computed<string>(() =>
    formatMonthYearLabel(this.viewYear(), this.viewMonthIndex(), this.#activeLang() || "pt-BR")
  );

  weekdays = computed<string[]>(() => getWeekdayLabels(this.#activeLang() || "pt-BR"));

  #activityByDate = computed<Map<string, IClimateDayDto>>(() => {
    const map = new Map<string, IClimateDayDto>();
    for (const day of this.climate()?.days ?? []) {
      map.set(day.date, day);
    }
    return map;
  });

  calendarCells = computed<IClimateCalendarCell[]>(() => {
    const year = this.viewYear();
    const monthIndex = this.viewMonthIndex();
    const firstDay = new Date(year, monthIndex, 1);
    const leadingEmpty = firstDay.getDay();
    const daysInMonth = new Date(year, monthIndex + 1, 0).getDate();
    const activityMap = this.#activityByDate();
    const cells: IClimateCalendarCell[] = [];

    for (let i = 0; i < leadingEmpty; i++) {
      cells.push({ iso: null, dayNumber: null, isToday: false, activity: null });
    }

    for (let day = 1; day <= daysInMonth; day++) {
      const iso = toIsoDate(year, monthIndex, day);
      cells.push({
        iso,
        dayNumber: day,
        isToday: iso === this.#todayIso,
        activity: activityMap.get(iso) ?? null,
      });
    }

    return cells;
  });

  selectedDay = computed<IClimateDayDto | null>(() => {
    const iso = this.selectedDate();
    if (!iso) return null;

    return this.#activityByDate().get(iso) ?? null;
  });

  ngOnInit(): void {
    this.#fetchClimate();
  }

  onChangeMonth(delta: number): void {
    const nextDate = new Date(this.viewYear(), this.viewMonthIndex() + delta, 1);
    const nextYear = nextDate.getFullYear();
    const nextMonthIndex = nextDate.getMonth();

    if (nextYear > this.#currentYear || (nextYear === this.#currentYear && nextMonthIndex > this.#currentMonthIndex)) {
      return;
    }

    this.viewYear.set(nextYear);
    this.viewMonthIndex.set(nextMonthIndex);
    this.selectedDate.set(null);
    this.#emitFilter();
  }

  onGoToCurrentMonth(): void {
    this.viewYear.set(this.#currentYear);
    this.viewMonthIndex.set(this.#currentMonthIndex);
    this.selectedDate.set(null);
    this.#emitFilter();
  }

  onToggleIncludeDrafts(includeDrafts: boolean): void {
    this.includeDrafts.set(includeDrafts);
    this.selectedDate.set(null);
    this.#emitFilter();
  }

  onSelectDay(iso: string): void {
    this.selectedDate.set(this.selectedDate() === iso ? null : iso);
  }

  onClearSelectedDay(): void {
    this.selectedDate.set(null);
  }

  onGoToLiminar(): void {
    this.router.navigateByUrl("/liminar");
  }

  formatDayDate(iso: string): string {
    return formatLocalizedDate(iso, this.#activeLang() || "pt-BR");
  }

  defaultGlyphForQuadrant(quadrant: EmotionQuadrant): string {
    return QUADRANT_META[quadrant].defaultGlyph;
  }

  dayGlyph(day: IClimateDayDto): string | null {
    if (day.dominantEmotion?.glyph) return day.dominantEmotion.glyph;
    if (day.dominantQuadrant) return QUADRANT_META[day.dominantQuadrant].defaultGlyph;

    return null;
  }

  quadrantTextClass(quadrant: EmotionQuadrant): string {
    return QUADRANT_META[quadrant].accentTextClass;
  }

  quadrantBorderClass(quadrant: EmotionQuadrant): string {
    return QUADRANT_META[quadrant].accentBorderClass;
  }

  quadrantBadgeClasses(quadrant: EmotionQuadrant): Record<string, boolean> {
    const meta = QUADRANT_META[quadrant];
    return {
      [meta.accentBorderClass]: true,
      [meta.accentBgClass]: true,
      [meta.accentTextClass]: true,
    };
  }

  dayCellClasses(day: IClimateDayDto, isToday: boolean): Record<string, boolean> {
    const selected = this.selectedDate() === day.date;
    const classes: Record<string, boolean> = {
      "ring-2 ring-accent-primary ring-offset-1 ring-offset-surface": selected,
      "underline decoration-accent-warm underline-offset-2": isToday && !selected,
    };

    if (day.dominantQuadrant) {
      const meta = QUADRANT_META[day.dominantQuadrant];
      classes[meta.accentBorderClass] = true;
      classes[meta.accentBgClass] = true;
      classes["text-primary"] = true;
      return classes;
    }

    if (day.hasRecallLog && day.entryCount === 0) {
      classes["border-dashed border-accent-warm/70 bg-accent-warm/10 text-primary"] = true;
      return classes;
    }

    classes["border-border-subtle bg-elevated text-primary"] = true;
    return classes;
  }

  dayAriaLabel(day: IClimateDayDto): string {
    const formattedDate = this.formatDayDate(day.date);

    if (day.dominantQuadrant) {
      const quadrantLabel = this.#transloco.translate(`domain.emotions.quadrants.${day.dominantQuadrant}.title`);
      const emotionName = day.dominantEmotion?.name ?? quadrantLabel;
      return this.#transloco.translate("analytics.climate.dayAriaWithQuadrant", {
        date: formattedDate,
        count: day.entryCount,
        quadrant: quadrantLabel,
        emotion: emotionName,
      });
    }

    if (day.hasRecallLog && day.entryCount === 0) {
      return this.#transloco.translate("analytics.climate.dayAriaRecallOnly", {
        date: formattedDate,
      });
    }

    return this.#transloco.translate("analytics.climate.dayAriaEntriesOnly", {
      date: formattedDate,
      count: day.entryCount,
    });
  }

  emptyDayAriaLabel(iso: string): string {
    return this.#transloco.translate("analytics.climate.dayAriaEmpty", {
      date: this.formatDayDate(iso),
    });
  }

  #emitFilter(): void {
    this.#filter$.next({
      month: formatYearMonth(this.viewYear(), this.viewMonthIndex()),
      includeDrafts: this.includeDrafts(),
    });
  }

  #fetchClimate(): void {
    this.#filter$
      .asObservable()
      .pipe(
        tap(() => this.climateLoading.set(true)),
        switchMap((filter) =>
          this.#analyticsService.getClimate$(filter).pipe(finalize(() => this.climateLoading.set(false)))
        ),
        takeUntilDestroyed(this.#destroyRef)
      )
      .subscribe({
        next: (res) => this.climate.set(res),
        error: (error) => this.errorHandler.handleError(error),
      });
  }
}
