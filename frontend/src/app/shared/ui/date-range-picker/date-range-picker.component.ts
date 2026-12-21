import { A11yModule } from "@angular/cdk/a11y";
import { BreakpointObserver } from "@angular/cdk/layout";
import { Overlay, OverlayRef } from "@angular/cdk/overlay";
import { TemplatePortal } from "@angular/cdk/portal";
import { NgClass } from "@angular/common";
import {
  booleanAttribute,
  Component,
  computed,
  DestroyRef,
  ElementRef,
  forwardRef,
  inject,
  input,
  output,
  signal,
  TemplateRef,
  viewChild,
  ViewContainerRef,
} from "@angular/core";
import { toSignal } from "@angular/core/rxjs-interop";
import { ControlValueAccessor, NG_VALUE_ACCESSOR } from "@angular/forms";
import { TranslocoPipe, TranslocoService } from "@jsverse/transloco";
import { Subscription } from "rxjs";
import { IDateRangeValue } from "../models/ui-input.types";
import {
  buildMonthGrid,
  formatLocalizedDate,
  formatMonthYearLabel,
  getWeekdayLabels,
  ICalendarDayCell,
  nextUiId,
  parseIsoDate,
  todayIsoDate,
} from "../utils/calendar.util";
import { createResponsiveOverlay } from "../utils/responsive-overlay.util";

@Component({
  selector: "oneiros-date-range-picker",
  standalone: true,
  imports: [A11yModule, NgClass, TranslocoPipe],
  providers: [
    {
      provide: NG_VALUE_ACCESSOR,
      useExisting: forwardRef(() => DateRangePickerComponent),
      multi: true,
    },
  ],
  template: `
    <div class="flex flex-col gap-1.5 font-sans">
      @if (label(); as labelText) {
        <label class="text-sm font-medium text-primary" [attr.for]="inputId()">
          {{ labelText }}
          @if (required()) {
            <span class="text-status-error" aria-hidden="true">*</span>
          }
        </label>
      }

      <div
        #triggerWrapper
        class="relative flex min-h-11 items-center rounded-organic-sm border bg-surface transition-colors"
        [ngClass]="{
          'border-status-error': !!effectiveError(),
          'border-accent-primary': isOpen() && !effectiveError(),
          'border-border-subtle': !isOpen() && !effectiveError(),
          'opacity-60 cursor-not-allowed': isDisabled(),
        }">
        <button
          #triggerBtn
          type="button"
          class="flex min-h-11 w-full min-w-0 items-center justify-between gap-2 bg-transparent px-3.5 py-2.5 text-left text-sm focus:outline-none disabled:cursor-not-allowed"
          [ngClass]="{
            'pr-11': canClear(),
          }"
          [id]="inputId()"
          [disabled]="isDisabled()"
          [attr.aria-expanded]="isOpen()"
          [attr.aria-haspopup]="'dialog'"
          [attr.aria-invalid]="!!effectiveError()"
          [attr.aria-describedby]="describedBy()"
          (click)="toggleOverlay()">
          <span
            class="truncate"
            [ngClass]="{
              'text-primary': hasValue(),
              'text-secondary/75': !hasValue(),
            }">
            {{ displaySummary() }}
          </span>

          <svg
            class="h-4 w-4 shrink-0 text-secondary"
            viewBox="0 0 24 24"
            fill="none"
            stroke="currentColor"
            stroke-width="2"
            aria-hidden="true">
            <rect x="3" y="4" width="18" height="18" rx="2" />
            <path d="M16 2v4M8 2v4M3 10h18" stroke-linecap="round" />
          </svg>
        </button>

        @if (canClear()) {
          <button
            type="button"
            class="absolute right-8 flex min-h-11 min-w-11 items-center justify-center text-secondary transition-colors hover:text-primary"
            [attr.aria-label]="'ui.clear' | transloco"
            (click)="onClear($event)">
            <svg class="h-4 w-4" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2">
              <path d="M18 6 6 18M6 6l12 12" stroke-linecap="round" />
            </svg>
          </button>
        }
      </div>

      @if (effectiveError(); as errorText) {
        <span class="text-xs text-status-error" role="alert" [id]="errorId()">{{ errorText }}</span>
      }
      @if (hint(); as hintText) {
        <span class="text-xs text-secondary" [id]="hintId()">{{ hintText }}</span>
      }
    </div>

    <ng-template #panelTpl>
      <div
        cdkTrapFocus
        [cdkTrapFocusAutoCapture]="true"
        role="dialog"
        aria-modal="true"
        class="flex w-full flex-col gap-3 border border-border-subtle bg-elevated p-4 text-primary shadow-xl font-sans"
        [ngClass]="{
          'rounded-t-organic-lg safe-bottom': isMobileOverlay(),
          'rounded-organic-md w-84': !isMobileOverlay(),
        }">
        <div class="grid grid-cols-2 gap-2 text-xs">
          <div
            class="flex flex-col rounded-organic-sm border px-2.5 py-2"
            [ngClass]="{
              'border-accent-primary bg-surface': activePhase() === 'start',
              'border-border-subtle bg-surface/60': activePhase() !== 'start',
            }">
            <span class="text-secondary">{{ "ui.date.selectStart" | transloco }}</span>
            <span class="font-medium text-primary">{{ formattedStart() || "—" }}</span>
          </div>

          <div
            class="flex flex-col rounded-organic-sm border px-2.5 py-2"
            [ngClass]="{
              'border-accent-primary bg-surface': activePhase() === 'end',
              'border-border-subtle bg-surface/60': activePhase() !== 'end',
            }">
            <span class="text-secondary">{{ "ui.date.selectEnd" | transloco }}</span>
            <span class="font-medium text-primary">{{ formattedEnd() || "—" }}</span>
          </div>
        </div>

        @if (rangeInversionError()) {
          <span class="text-xs text-status-error" role="alert">{{ "ui.date.invalidRange" | transloco }}</span>
        }

        <div class="flex items-center justify-between gap-1">
          <div class="flex items-center">
            <button
              type="button"
              class="inline-flex min-h-11 min-w-11 items-center justify-center rounded-organic-sm text-secondary transition-colors hover:bg-surface hover:text-primary"
              [attr.aria-label]="'ui.date.previousYear' | transloco"
              (click)="changeYear(-1)">
              <svg class="h-4 w-4" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2">
                <path d="m11 17-5-5 5-5M18 17l-5-5 5-5" stroke-linecap="round" stroke-linejoin="round" />
              </svg>
            </button>
            <button
              type="button"
              class="inline-flex min-h-11 min-w-11 items-center justify-center rounded-organic-sm text-secondary transition-colors hover:bg-surface hover:text-primary"
              [attr.aria-label]="'ui.date.previousMonth' | transloco"
              (click)="changeMonth(-1)">
              <svg class="h-4 w-4" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2">
                <path d="m15 18-6-6 6-6" stroke-linecap="round" stroke-linejoin="round" />
              </svg>
            </button>
          </div>

          <span class="text-sm font-semibold text-primary text-center">{{ monthYearLabel() }}</span>

          <div class="flex items-center">
            <button
              type="button"
              class="inline-flex min-h-11 min-w-11 items-center justify-center rounded-organic-sm text-secondary transition-colors hover:bg-surface hover:text-primary"
              [attr.aria-label]="'ui.date.nextMonth' | transloco"
              (click)="changeMonth(1)">
              <svg class="h-4 w-4" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2">
                <path d="m9 18 6-6-6-6" stroke-linecap="round" stroke-linejoin="round" />
              </svg>
            </button>
            <button
              type="button"
              class="inline-flex min-h-11 min-w-11 items-center justify-center rounded-organic-sm text-secondary transition-colors hover:bg-surface hover:text-primary"
              [attr.aria-label]="'ui.date.nextYear' | transloco"
              (click)="changeYear(1)">
              <svg class="h-4 w-4" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2">
                <path d="m13 17 5-5-5-5M6 17l5-5-5-5" stroke-linecap="round" stroke-linejoin="round" />
              </svg>
            </button>
          </div>
        </div>

        <div class="grid grid-cols-7 gap-1 text-center text-xs font-medium text-secondary">
          @for (weekday of weekdays(); track weekday) {
            <span class="py-1">{{ weekday }}</span>
          }
        </div>

        <div class="grid grid-cols-7 gap-1" role="grid">
          @for (cell of calendarCells(); track cell.iso) {
            <button
              type="button"
              class="flex min-h-11 items-center justify-center rounded-organic-sm text-sm transition-colors"
              [attr.aria-pressed]="isEndpoint(cell.iso)"
              [attr.aria-current]="cell.isToday ? 'date' : null"
              [ngClass]="{
                'bg-accent-primary font-semibold text-canvas': isEndpoint(cell.iso),
                'bg-accent-primary/20 text-primary': isInRange(cell.iso) && !isEndpoint(cell.iso),
                'border border-accent-warm': cell.isToday && !isEndpoint(cell.iso),
                'text-primary hover:bg-surface': !isEndpoint(cell.iso) && !isInRange(cell.iso) && cell.inCurrentMonth,
                'text-secondary/50 hover:bg-surface':
                  !isEndpoint(cell.iso) && !isInRange(cell.iso) && !cell.inCurrentMonth,
              }"
              (click)="selectDay(cell.iso)">
              {{ cell.day }}
            </button>
          }
        </div>

        <div class="flex items-center justify-between gap-2 border-t border-border-subtle pt-2.5">
          <button
            type="button"
            class="inline-flex min-h-11 items-center rounded-organic-sm px-3 text-xs font-medium text-accent-primary transition-colors hover:bg-surface"
            (click)="selectToday()">
            {{ "ui.today" | transloco }}
          </button>

          <div class="flex items-center gap-1">
            @if (hasValue()) {
              <button
                type="button"
                class="inline-flex min-h-11 items-center rounded-organic-sm px-3 text-xs font-medium text-secondary transition-colors hover:bg-surface hover:text-primary"
                (click)="onClear($event)">
                {{ "ui.clear" | transloco }}
              </button>
            }
            <button
              type="button"
              class="inline-flex min-h-11 items-center rounded-organic-sm px-3 text-xs font-medium text-secondary transition-colors hover:bg-surface hover:text-primary"
              (click)="closeOverlay()">
              {{ "ui.close" | transloco }}
            </button>
          </div>
        </div>
      </div>
    </ng-template>
  `,
  host: {
    class: "block w-full",
  },
})
export class DateRangePickerComponent implements ControlValueAccessor {
  inputId = input<string>(nextUiId("date-range"));
  label = input<string | null>(null);
  placeholder = input<string | null>(null);
  locale = input<string | null>(null);
  clearable = input<boolean, unknown>(true, { transform: booleanAttribute });
  hint = input<string | null>(null);
  error = input<string | null>(null);
  required = input<boolean, unknown>(false, { transform: booleanAttribute });
  readonly = input<boolean, unknown>(false, { transform: booleanAttribute });
  disabled = input<boolean, unknown>(false, { transform: booleanAttribute });

  valueChange = output<IDateRangeValue>();

  readonly #overlay = inject(Overlay);
  readonly #breakpointObserver = inject(BreakpointObserver);
  readonly #viewContainerRef = inject(ViewContainerRef);
  readonly #transloco = inject(TranslocoService);
  readonly #destroyRef = inject(DestroyRef);

  triggerWrapper = viewChild<ElementRef<HTMLElement>>("triggerWrapper");
  triggerBtn = viewChild<ElementRef<HTMLButtonElement>>("triggerBtn");
  panelTpl = viewChild<TemplateRef<unknown>>("panelTpl");

  #activeLang = toSignal(this.#transloco.langChanges$, {
    initialValue: this.#transloco.getActiveLang() || "pt-BR",
  });
  effectiveLocale = computed<string>(() => this.locale() || this.#activeLang() || "pt-BR");

  #value = signal<IDateRangeValue>({ start: null, end: null });
  value = this.#value.asReadonly();

  rangeInversionError = signal<boolean>(false);
  activePhase = computed<"start" | "end">(() => {
    const current = this.#value();
    return current.start && !current.end ? "end" : "start";
  });

  #cvaDisabled = signal<boolean>(false);
  isDisabled = computed<boolean>(() => this.disabled() || this.#cvaDisabled());
  hasValue = computed<boolean>(() => Boolean(this.#value().start || this.#value().end));
  canClear = computed<boolean>(() => this.clearable() && !this.isDisabled() && !this.readonly() && this.hasValue());

  formattedStart = computed<string>(() => formatLocalizedDate(this.#value().start, this.effectiveLocale()));
  formattedEnd = computed<string>(() => formatLocalizedDate(this.#value().end, this.effectiveLocale()));

  displaySummary = computed<string>(() => {
    const startText = this.formattedStart();
    const endText = this.formattedEnd();
    if (startText && endText) return `${startText} — ${endText}`;
    if (startText) return `${startText} — ...`;

    return this.placeholder() || this.#transloco.translate("ui.date.rangePlaceholder");
  });

  effectiveError = computed<string | null>(() => {
    if (this.error()) return this.error();
    if (this.rangeInversionError()) return this.#transloco.translate("ui.date.invalidRange");

    return null;
  });

  isOpen = signal<boolean>(false);
  isMobileOverlay = signal<boolean>(false);

  #now = new Date();
  viewYear = signal<number>(this.#now.getFullYear());
  viewMonth = signal<number>(this.#now.getMonth());

  monthYearLabel = computed<string>(() =>
    formatMonthYearLabel(this.viewYear(), this.viewMonth(), this.effectiveLocale())
  );
  weekdays = computed<string[]>(() => getWeekdayLabels(this.effectiveLocale()));
  calendarCells = computed<ICalendarDayCell[]>(() => buildMonthGrid(this.viewYear(), this.viewMonth()));

  hintId = computed<string>(() => `${this.inputId()}-hint`);
  errorId = computed<string>(() => `${this.inputId()}-error`);
  describedBy = computed<string | null>(() => {
    const ids: string[] = [];
    if (this.effectiveError()) ids.push(this.errorId());
    if (this.hint()) ids.push(this.hintId());

    return ids.length > 0 ? ids.join(" ") : null;
  });

  #overlayRef: OverlayRef | null = null;
  #backdropSub?: Subscription;
  #keydownSub?: Subscription;

  #onChange: (value: IDateRangeValue) => void = () => {};
  #onTouched: () => void = () => {};

  constructor() {
    this.#destroyRef.onDestroy(() => this.closeOverlay(false));
  }

  writeValue(value: IDateRangeValue | null): void {
    const start = parseIsoDate(value?.start) ? value!.start : null;
    const end = parseIsoDate(value?.end) ? value!.end : null;
    const isInverted = Boolean(start && end && start > end);

    this.rangeInversionError.set(isInverted);
    this.#value.set({ start, end });
    this.#syncCalendarView(start);
  }

  registerOnChange(fn: (value: IDateRangeValue) => void): void {
    this.#onChange = fn;
  }

  registerOnTouched(fn: () => void): void {
    this.#onTouched = fn;
  }

  setDisabledState(isDisabled: boolean): void {
    this.#cvaDisabled.set(isDisabled);
    if (isDisabled) this.closeOverlay(false);
  }

  isEndpoint(iso: string): boolean {
    const current = this.#value();
    return current.start === iso || current.end === iso;
  }

  isInRange(iso: string): boolean {
    const { start, end } = this.#value();
    if (!start || !end || start > end) return false;

    return iso >= start && iso <= end;
  }

  toggleOverlay(): void {
    if (this.isDisabled() || this.readonly()) return;

    if (this.isOpen()) {
      this.closeOverlay();
      return;
    }

    this.openOverlay();
  }

  openOverlay(): void {
    if (this.isOpen() || this.isDisabled() || this.readonly()) return;

    const origin = this.triggerWrapper();
    const tpl = this.panelTpl();
    if (!origin || !tpl) return;

    this.#syncCalendarView(this.#value().start);

    const { overlayRef, isMobile } = createResponsiveOverlay(this.#overlay, this.#breakpointObserver, origin, {
      desktopMinWidth: 336,
    });

    this.#overlayRef = overlayRef;
    this.isMobileOverlay.set(isMobile);

    overlayRef.attach(new TemplatePortal(tpl, this.#viewContainerRef));
    this.isOpen.set(true);

    this.#backdropSub = overlayRef.backdropClick().subscribe(() => this.closeOverlay());
    this.#keydownSub = overlayRef.keydownEvents().subscribe((event) => {
      if (event.key === "Escape") {
        event.preventDefault();
        this.closeOverlay();
      }
    });
  }

  closeOverlay(restoreFocus = true): void {
    this.#backdropSub?.unsubscribe();
    this.#backdropSub = undefined;
    this.#keydownSub?.unsubscribe();
    this.#keydownSub = undefined;

    if (this.#overlayRef) {
      this.#overlayRef.dispose();
      this.#overlayRef = null;
    }

    if (this.isOpen()) {
      this.isOpen.set(false);
      this.#onTouched();
      if (restoreFocus) {
        this.triggerBtn()?.nativeElement.focus();
      }
    }
  }

  changeMonth(delta: number): void {
    const nextDate = new Date(this.viewYear(), this.viewMonth() + delta, 1);
    this.viewYear.set(nextDate.getFullYear());
    this.viewMonth.set(nextDate.getMonth());
  }

  changeYear(delta: number): void {
    this.viewYear.update((year) => year + delta);
  }

  selectDay(iso: string): void {
    if (this.isDisabled() || this.readonly()) return;

    const current = this.#value();

    if (!current.start || (current.start && current.end)) {
      this.rangeInversionError.set(false);
      this.#commitValue({ start: iso, end: null });
      return;
    }

    if (iso < current.start) {
      this.rangeInversionError.set(true);
      return;
    }

    this.rangeInversionError.set(false);
    this.#commitValue({ start: current.start, end: iso });
    this.closeOverlay();
  }

  selectToday(): void {
    const today = todayIsoDate();
    this.rangeInversionError.set(false);
    this.#commitValue({ start: today, end: today });
    this.closeOverlay();
  }

  onClear(event: Event): void {
    event.stopPropagation();
    if (this.isDisabled() || this.readonly()) return;

    this.rangeInversionError.set(false);
    this.#commitValue({ start: null, end: null });
    this.closeOverlay(false);
  }

  #commitValue(next: IDateRangeValue): void {
    this.#value.set(next);
    this.#onChange(next);
    this.#onTouched();
    this.valueChange.emit(next);
  }

  #syncCalendarView(iso: string | null): void {
    const target = parseIsoDate(iso) ?? new Date();
    this.viewYear.set(target.getFullYear());
    this.viewMonth.set(target.getMonth());
  }
}
