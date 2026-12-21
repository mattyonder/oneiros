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
import {
  buildMonthGrid,
  formatLocalizedDate,
  formatMonthYearLabel,
  getWeekdayLabels,
  ICalendarDayCell,
  nextUiId,
  parseIsoDate,
  parseUserDateInput,
  todayIsoDate,
} from "../utils/calendar.util";
import { createResponsiveOverlay } from "../utils/responsive-overlay.util";

@Component({
  selector: "oneiros-input-date",
  standalone: true,
  imports: [A11yModule, NgClass, TranslocoPipe],
  providers: [
    {
      provide: NG_VALUE_ACCESSOR,
      useExisting: forwardRef(() => InputDateComponent),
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
          'border-status-error': !!error(),
          'border-accent-primary': isOpen() && !error(),
          'border-border-subtle focus-within:border-accent-primary': !isOpen() && !error(),
          'opacity-60 cursor-not-allowed': isDisabled(),
        }">
        <input
          #dateInput
          type="text"
          inputmode="numeric"
          class="min-h-11 w-full min-w-0 bg-transparent py-2.5 pl-3.5 text-sm text-primary placeholder:text-secondary/70 focus:outline-none disabled:cursor-not-allowed"
          [ngClass]="{
            'pr-22': canClear(),
            'pr-12': !canClear(),
          }"
          [id]="inputId()"
          [value]="displayText()"
          [placeholder]="placeholder() || ('ui.date.placeholder' | transloco)"
          [disabled]="isDisabled()"
          [readOnly]="readonly()"
          [required]="required()"
          [attr.aria-invalid]="!!error()"
          [attr.aria-describedby]="describedBy()"
          (input)="onManualInput($event)"
          (keydown.enter)="onManualCommit()"
          (blur)="onManualBlur()" />

        <div class="absolute right-0 flex items-center">
          @if (canClear()) {
            <button
              type="button"
              class="flex min-h-11 min-w-11 items-center justify-center text-secondary transition-colors hover:text-primary"
              [attr.aria-label]="'ui.clear' | transloco"
              (click)="onClear()">
              <svg class="h-4 w-4" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2">
                <path d="M18 6 6 18M6 6l12 12" stroke-linecap="round" />
              </svg>
            </button>
          }

          <button
            #calendarBtn
            type="button"
            class="flex min-h-11 min-w-11 items-center justify-center rounded-r-organic-sm text-secondary transition-colors hover:text-primary disabled:cursor-not-allowed"
            [disabled]="isDisabled() || readonly()"
            [attr.aria-expanded]="isOpen()"
            [attr.aria-haspopup]="'dialog'"
            [attr.aria-label]="'ui.date.openCalendar' | transloco"
            (click)="toggleOverlay()">
            <svg class="h-4 w-4" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2">
              <rect x="3" y="4" width="18" height="18" rx="2" />
              <path d="M16 2v4M8 2v4M3 10h18" stroke-linecap="round" />
            </svg>
          </button>
        </div>
      </div>

      @if (error(); as errorText) {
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
          'rounded-organic-md w-80': !isMobileOverlay(),
        }">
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
              [attr.aria-pressed]="value() === cell.iso"
              [attr.aria-current]="cell.isToday ? 'date' : null"
              [ngClass]="{
                'bg-accent-primary font-semibold text-canvas': value() === cell.iso,
                'border border-accent-warm text-primary': value() !== cell.iso && cell.isToday,
                'text-primary hover:bg-surface': value() !== cell.iso && cell.inCurrentMonth,
                'text-secondary/50 hover:bg-surface': value() !== cell.iso && !cell.inCurrentMonth,
              }"
              (click)="selectDate(cell.iso)">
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
            @if (!required() && value()) {
              <button
                type="button"
                class="inline-flex min-h-11 items-center rounded-organic-sm px-3 text-xs font-medium text-secondary transition-colors hover:bg-surface hover:text-primary"
                (click)="onClear()">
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
export class InputDateComponent implements ControlValueAccessor {
  inputId = input<string>(nextUiId("input-date"));
  label = input<string | null>(null);
  placeholder = input<string | null>(null);
  locale = input<string | null>(null);
  clearable = input<boolean, unknown>(true, { transform: booleanAttribute });
  hint = input<string | null>(null);
  error = input<string | null>(null);
  required = input<boolean, unknown>(false, { transform: booleanAttribute });
  readonly = input<boolean, unknown>(false, { transform: booleanAttribute });
  disabled = input<boolean, unknown>(false, { transform: booleanAttribute });

  valueChange = output<string | null>();

  readonly #overlay = inject(Overlay);
  readonly #breakpointObserver = inject(BreakpointObserver);
  readonly #viewContainerRef = inject(ViewContainerRef);
  readonly #transloco = inject(TranslocoService);
  readonly #destroyRef = inject(DestroyRef);

  triggerWrapper = viewChild<ElementRef<HTMLElement>>("triggerWrapper");
  calendarBtn = viewChild<ElementRef<HTMLButtonElement>>("calendarBtn");
  panelTpl = viewChild<TemplateRef<unknown>>("panelTpl");

  #activeLang = toSignal(this.#transloco.langChanges$, {
    initialValue: this.#transloco.getActiveLang() || "pt-BR",
  });
  effectiveLocale = computed<string>(() => this.locale() || this.#activeLang() || "pt-BR");

  #value = signal<string | null>(null);
  value = this.#value.asReadonly();

  #manualDraft = signal<string | null>(null);
  displayText = computed<string>(() => {
    const draft = this.#manualDraft();
    if (draft !== null) return draft;

    return formatLocalizedDate(this.#value(), this.effectiveLocale());
  });

  #cvaDisabled = signal<boolean>(false);
  isDisabled = computed<boolean>(() => this.disabled() || this.#cvaDisabled());
  canClear = computed<boolean>(
    () => this.clearable() && !this.required() && !this.isDisabled() && !this.readonly() && Boolean(this.#value())
  );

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
    if (this.error()) ids.push(this.errorId());
    if (this.hint()) ids.push(this.hintId());

    return ids.length > 0 ? ids.join(" ") : null;
  });

  #overlayRef: OverlayRef | null = null;
  #backdropSub?: Subscription;
  #keydownSub?: Subscription;

  #onChange: (value: string | null) => void = () => {};
  #onTouched: () => void = () => {};

  constructor() {
    this.#destroyRef.onDestroy(() => this.closeOverlay(false));
  }

  writeValue(value: string | null): void {
    const valid = parseIsoDate(value) ? value : null;
    this.#value.set(valid);
    this.#manualDraft.set(null);
    this.#syncCalendarView(valid);
  }

  registerOnChange(fn: (value: string | null) => void): void {
    this.#onChange = fn;
  }

  registerOnTouched(fn: () => void): void {
    this.#onTouched = fn;
  }

  setDisabledState(isDisabled: boolean): void {
    this.#cvaDisabled.set(isDisabled);
    if (isDisabled) this.closeOverlay(false);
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

    this.#syncCalendarView(this.#value());

    const { overlayRef, isMobile } = createResponsiveOverlay(this.#overlay, this.#breakpointObserver, origin, {
      desktopMinWidth: 320,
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
        this.calendarBtn()?.nativeElement.focus();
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

  selectDate(iso: string): void {
    if (this.isDisabled() || this.readonly()) return;

    this.#commitValue(iso);
    this.closeOverlay();
  }

  selectToday(): void {
    this.selectDate(todayIsoDate());
  }

  onClear(): void {
    if (!this.canClear()) return;

    this.#commitValue(null);
    this.closeOverlay(false);
  }

  onManualInput(event: Event): void {
    this.#manualDraft.set((event.target as HTMLInputElement).value);
  }

  onManualCommit(): void {
    const draft = this.#manualDraft();
    if (draft === null) return;

    if (!draft.trim()) {
      if (!this.required()) {
        this.#commitValue(null);
      } else {
        this.#manualDraft.set(null);
      }
      return;
    }

    const parsed = parseUserDateInput(draft, this.effectiveLocale());
    if (parsed) {
      this.#commitValue(parsed);
      return;
    }

    this.#manualDraft.set(null);
  }

  onManualBlur(): void {
    this.onManualCommit();
    this.#onTouched();
  }

  #commitValue(iso: string | null): void {
    this.#value.set(iso);
    this.#manualDraft.set(null);
    this.#syncCalendarView(iso);
    this.#onChange(iso);
    this.#onTouched();
    this.valueChange.emit(iso);
  }

  #syncCalendarView(iso: string | null): void {
    const target = parseIsoDate(iso) ?? new Date();
    this.viewYear.set(target.getFullYear());
    this.viewMonth.set(target.getMonth());
  }
}
