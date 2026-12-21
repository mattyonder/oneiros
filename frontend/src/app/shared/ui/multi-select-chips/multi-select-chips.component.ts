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
import { ControlValueAccessor, NG_VALUE_ACCESSOR } from "@angular/forms";
import { TranslocoPipe } from "@jsverse/transloco";
import { Subscription } from "rxjs";
import { ISelectOption } from "../models/ui-input.types";
import { nextUiId } from "../utils/calendar.util";
import { createResponsiveOverlay } from "../utils/responsive-overlay.util";

@Component({
  selector: "oneiros-multi-select-chips",
  standalone: true,
  imports: [A11yModule, NgClass, TranslocoPipe],
  providers: [
    {
      provide: NG_VALUE_ACCESSOR,
      useExisting: forwardRef(() => MultiSelectChipsComponent),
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
        class="flex min-h-11 flex-wrap items-center gap-1.5 rounded-organic-sm border bg-surface px-2.5 py-1.5 transition-colors"
        [ngClass]="{
          'border-status-error': !!error(),
          'border-accent-primary': isOpen() && !error(),
          'border-border-subtle': !isOpen() && !error(),
          'opacity-60 cursor-not-allowed': isDisabled(),
        }">
        @for (item of selectedOptions(); track item.value) {
          <span
            class="inline-flex min-h-11 items-center gap-1.5 rounded-organic-pill border border-border-subtle bg-elevated pl-3 pr-1 text-xs font-medium text-primary">
            @if (item.colorHex) {
              <span
                class="h-2.5 w-2.5 shrink-0 rounded-full"
                [style.background-color]="item.colorHex"
                aria-hidden="true"></span>
            }
            @if (item.glyph) {
              <span class="text-[11px] text-secondary" aria-hidden="true">{{ item.glyph }}</span>
            }
            <span>{{ item.label }}</span>
            @if (!isDisabled() && !readonly()) {
              <button
                type="button"
                class="inline-flex min-h-11 min-w-11 items-center justify-center rounded-full text-secondary transition-colors hover:text-primary"
                [attr.aria-label]="'ui.removeItem' | transloco: { label: item.label }"
                (click)="removeValue(item.value, $event)">
                <svg class="h-3.5 w-3.5" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2">
                  <path d="M18 6 6 18M6 6l12 12" stroke-linecap="round" />
                </svg>
              </button>
            }
          </span>
        }

        <button
          #triggerBtn
          type="button"
          role="combobox"
          class="flex min-h-11 flex-1 min-w-28 items-center justify-between gap-2 bg-transparent px-1.5 text-left text-sm focus:outline-none disabled:cursor-not-allowed"
          [id]="inputId()"
          [disabled]="isDisabled()"
          [attr.aria-expanded]="isOpen()"
          [attr.aria-controls]="isOpen() ? listboxId() : null"
          [attr.aria-haspopup]="'listbox'"
          [attr.aria-invalid]="!!error()"
          [attr.aria-describedby]="describedBy()"
          (click)="toggleOverlay()"
          (keydown)="onTriggerKeydown($event)">
          <span class="truncate text-secondary/75">
            {{ placeholder() || ("ui.selectOptions" | transloco) }}
          </span>
          <svg
            class="h-4 w-4 shrink-0 text-secondary transition-transform"
            [ngClass]="{ 'rotate-180': isOpen() }"
            viewBox="0 0 24 24"
            fill="none"
            stroke="currentColor"
            stroke-width="2"
            aria-hidden="true">
            <path d="m6 9 6 6 6-6" stroke-linecap="round" stroke-linejoin="round" />
          </svg>
        </button>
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
        class="flex w-full flex-col overflow-hidden border border-border-subtle bg-elevated text-primary shadow-xl font-sans"
        [ngClass]="{
          'rounded-t-organic-lg safe-bottom max-h-[75vh]': isMobileOverlay(),
          'rounded-organic-md max-h-80': !isMobileOverlay(),
        }"
        (keydown)="onPanelKeydown($event)">
        @if (isMobileOverlay()) {
          <div class="flex items-center justify-between border-b border-border-subtle px-4 py-2">
            <span class="text-sm font-semibold text-primary">
              {{ label() || ("ui.selectOptions" | transloco) }}
            </span>
            <button
              type="button"
              class="inline-flex min-h-11 min-w-11 items-center justify-center rounded-organic-sm text-secondary hover:text-primary"
              [attr.aria-label]="'ui.close' | transloco"
              (click)="closeOverlay()">
              <svg class="h-4 w-4" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2">
                <path d="M18 6 6 18M6 6l12 12" stroke-linecap="round" />
              </svg>
            </button>
          </div>
        }

        <div class="border-b border-border-subtle p-2.5">
          <input
            type="search"
            class="min-h-11 w-full rounded-organic-sm border border-border-subtle bg-surface px-3 text-sm text-primary placeholder:text-secondary/70 focus:border-accent-primary focus:outline-none"
            [value]="searchTerm()"
            [placeholder]="searchPlaceholder() || ('ui.searchOptions' | transloco)"
            [attr.aria-controls]="listboxId()"
            (input)="onSearchInput($event)" />
        </div>

        <ul role="listbox" aria-multiselectable="true" class="flex-1 overflow-y-auto p-1.5" [id]="listboxId()">
          @for (option of filteredOptions(); track option.value; let idx = $index) {
            <li
              role="option"
              class="flex min-h-11 cursor-pointer items-center justify-between gap-2 rounded-organic-sm px-3 py-2 text-sm transition-colors"
              [attr.aria-selected]="isSelected(option.value)"
              [attr.aria-disabled]="option.disabled ? 'true' : null"
              [ngClass]="{
                'bg-accent-primary/20 text-primary font-medium': activeIndex() === idx || isSelected(option.value),
                'text-primary hover:bg-surface': activeIndex() !== idx && !isSelected(option.value) && !option.disabled,
                'opacity-50 cursor-not-allowed': !!option.disabled,
              }"
              (mouseenter)="activeIndex.set(idx)"
              (click)="toggleValue(option)">
              <span class="flex min-w-0 items-center gap-2.5">
                @if (option.colorHex) {
                  <span
                    class="h-2.5 w-2.5 shrink-0 rounded-full"
                    [style.background-color]="option.colorHex"
                    aria-hidden="true"></span>
                }
                @if (option.glyph) {
                  <span class="text-xs text-secondary" aria-hidden="true">{{ option.glyph }}</span>
                }
                <span class="truncate">{{ option.label }}</span>
              </span>

              @if (isSelected(option.value)) {
                <svg
                  class="h-4 w-4 shrink-0 text-accent-primary"
                  viewBox="0 0 24 24"
                  fill="none"
                  stroke="currentColor"
                  stroke-width="2.5"
                  aria-hidden="true">
                  <path d="M5 13l4 4L19 7" stroke-linecap="round" stroke-linejoin="round" />
                </svg>
              }
            </li>
          } @empty {
            @if (!canCreateCurrentTerm()) {
              <li class="px-3 py-4 text-center text-sm text-secondary">
                {{ emptyMessage() || ("ui.noOptions" | transloco) }}
              </li>
            }
          }

          @if (canCreateCurrentTerm()) {
            <li class="pt-1">
              <button
                type="button"
                class="flex min-h-11 w-full items-center gap-2 rounded-organic-sm bg-accent-primary/15 px-3 py-2 text-left text-sm font-medium text-accent-primary transition-colors hover:bg-accent-primary/25"
                (click)="onCreateOption()">
                <svg
                  class="h-4 w-4 shrink-0"
                  viewBox="0 0 24 24"
                  fill="none"
                  stroke="currentColor"
                  stroke-width="2.2"
                  aria-hidden="true">
                  <path d="M12 5v14M5 12h14" stroke-linecap="round" />
                </svg>
                <span class="truncate">{{ "ui.createOption" | transloco: { value: trimmedSearchTerm() } }}</span>
              </button>
            </li>
          }
        </ul>
      </div>
    </ng-template>
  `,
  host: {
    class: "block w-full",
  },
})
export class MultiSelectChipsComponent<T = string> implements ControlValueAccessor {
  inputId = input<string>(nextUiId("multi-select"));
  label = input<string | null>(null);
  placeholder = input<string | null>(null);
  searchPlaceholder = input<string | null>(null);
  emptyMessage = input<string | null>(null);
  options = input<readonly ISelectOption<T>[]>([]);
  allowCreate = input<boolean, unknown>(false, { transform: booleanAttribute });
  hint = input<string | null>(null);
  error = input<string | null>(null);
  required = input<boolean, unknown>(false, { transform: booleanAttribute });
  readonly = input<boolean, unknown>(false, { transform: booleanAttribute });
  disabled = input<boolean, unknown>(false, { transform: booleanAttribute });

  valueChange = output<T[]>();
  createOption = output<string>();

  readonly #overlay = inject(Overlay);
  readonly #breakpointObserver = inject(BreakpointObserver);
  readonly #viewContainerRef = inject(ViewContainerRef);
  readonly #destroyRef = inject(DestroyRef);

  triggerWrapper = viewChild<ElementRef<HTMLElement>>("triggerWrapper");
  triggerBtn = viewChild<ElementRef<HTMLButtonElement>>("triggerBtn");
  panelTpl = viewChild<TemplateRef<unknown>>("panelTpl");

  #values = signal<T[]>([]);
  values = this.#values.asReadonly();

  #cvaDisabled = signal<boolean>(false);
  isDisabled = computed<boolean>(() => this.disabled() || this.#cvaDisabled());

  isOpen = signal<boolean>(false);
  isMobileOverlay = signal<boolean>(false);
  searchTerm = signal<string>("");
  activeIndex = signal<number>(-1);

  trimmedSearchTerm = computed<string>(() => this.searchTerm().trim());

  selectedOptions = computed<ISelectOption<T>[]>(() => {
    const selectedSet = new Set(this.#values());

    return this.options().filter((option) => selectedSet.has(option.value));
  });

  filteredOptions = computed<readonly ISelectOption<T>[]>(() => {
    const query = this.trimmedSearchTerm().toLowerCase();
    if (!query) return this.options();

    return this.options().filter((option) => option.label.toLowerCase().includes(query));
  });

  canCreateCurrentTerm = computed<boolean>(() => {
    if (!this.allowCreate() || this.isDisabled() || this.readonly()) return false;

    const term = this.trimmedSearchTerm();
    if (!term) return false;

    const lower = term.toLowerCase();
    return !this.options().some((option) => option.label.trim().toLowerCase() === lower);
  });

  listboxId = computed<string>(() => `${this.inputId()}-listbox`);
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

  #onChange: (value: T[]) => void = () => {};
  #onTouched: () => void = () => {};

  constructor() {
    this.#destroyRef.onDestroy(() => this.closeOverlay(false));
  }

  writeValue(value: T[] | null): void {
    this.#values.set(Array.isArray(value) ? [...value] : []);
  }

  registerOnChange(fn: (value: T[]) => void): void {
    this.#onChange = fn;
  }

  registerOnTouched(fn: () => void): void {
    this.#onTouched = fn;
  }

  setDisabledState(isDisabled: boolean): void {
    this.#cvaDisabled.set(isDisabled);
    if (isDisabled) this.closeOverlay(false);
  }

  isSelected(value: T): boolean {
    return this.#values().includes(value);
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

    this.searchTerm.set("");
    this.activeIndex.set(this.filteredOptions().findIndex((opt) => !opt.disabled));

    const { overlayRef, isMobile } = createResponsiveOverlay(this.#overlay, this.#breakpointObserver, origin, {
      matchTriggerWidth: true,
      desktopMinWidth: 260,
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
      this.searchTerm.set("");
      this.#onTouched();
      if (restoreFocus) {
        this.triggerBtn()?.nativeElement.focus();
      }
    }
  }

  toggleValue(option: ISelectOption<T>): void {
    if (option.disabled || this.isDisabled() || this.readonly()) return;

    const current = this.#values();
    const next = current.includes(option.value)
      ? current.filter((item) => item !== option.value)
      : [...current, option.value];

    this.#values.set(next);
    this.#onChange(next);
    this.#onTouched();
    this.valueChange.emit(next);
  }

  removeValue(value: T, event: Event): void {
    event.stopPropagation();
    if (this.isDisabled() || this.readonly()) return;

    const next = this.#values().filter((item) => item !== value);
    this.#values.set(next);
    this.#onChange(next);
    this.#onTouched();
    this.valueChange.emit(next);
  }

  onCreateOption(): void {
    const term = this.trimmedSearchTerm();
    if (!term || !this.canCreateCurrentTerm()) return;

    this.createOption.emit(term);
    this.searchTerm.set("");
  }

  onSearchInput(event: Event): void {
    const query = (event.target as HTMLInputElement).value;
    this.searchTerm.set(query);
    this.activeIndex.set(this.filteredOptions().findIndex((opt) => !opt.disabled));
  }

  onTriggerKeydown(event: KeyboardEvent): void {
    if (this.isDisabled() || this.readonly()) return;

    if (event.key === "ArrowDown" || event.key === "ArrowUp" || event.key === "Enter" || event.key === " ") {
      event.preventDefault();
      this.openOverlay();
    }
  }

  onPanelKeydown(event: KeyboardEvent): void {
    const list = this.filteredOptions();

    if (event.key === "ArrowDown" && list.length > 0) {
      event.preventDefault();
      this.#moveActive(1);
    } else if (event.key === "ArrowUp" && list.length > 0) {
      event.preventDefault();
      this.#moveActive(-1);
    } else if (event.key === "Enter") {
      const idx = this.activeIndex();
      if (idx >= 0 && idx < list.length && !list[idx].disabled) {
        event.preventDefault();
        this.toggleValue(list[idx]);
      } else if (this.canCreateCurrentTerm()) {
        event.preventDefault();
        this.onCreateOption();
      }
    }
  }

  #moveActive(delta: 1 | -1): void {
    const list = this.filteredOptions();
    const total = list.length;
    if (total === 0) return;

    let cursor = this.activeIndex();
    for (let step = 0; step < total; step += 1) {
      cursor = cursor < 0 ? (delta > 0 ? 0 : total - 1) : (cursor + delta + total) % total;
      if (!list[cursor].disabled) {
        this.activeIndex.set(cursor);
        return;
      }
    }
  }
}
