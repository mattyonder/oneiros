import { NgClass } from "@angular/common";
import {
  booleanAttribute,
  Component,
  computed,
  ElementRef,
  forwardRef,
  input,
  output,
  signal,
  viewChildren,
} from "@angular/core";
import { ControlValueAccessor, NG_VALUE_ACCESSOR } from "@angular/forms";
import { TranslocoPipe } from "@jsverse/transloco";
import { IScaleLevel } from "../models/ui-input.types";
import { nextUiId } from "../utils/calendar.util";

@Component({
  selector: "oneiros-scale-selector",
  standalone: true,
  imports: [NgClass, TranslocoPipe],
  providers: [
    {
      provide: NG_VALUE_ACCESSOR,
      useExisting: forwardRef(() => ScaleSelectorComponent),
      multi: true,
    },
  ],
  template: `
    <div class="flex flex-col gap-1.5 font-sans">
      @if (label() || canClear()) {
        <div class="flex items-center justify-between gap-2">
          @if (label(); as labelText) {
            <span class="text-sm font-medium text-primary" [id]="labelId()">
              {{ labelText }}
              @if (required()) {
                <span class="text-status-error" aria-hidden="true">*</span>
              }
            </span>
          }

          @if (canClear()) {
            <button
              type="button"
              class="inline-flex min-h-11 items-center rounded-organic-sm px-2.5 text-xs font-medium text-secondary transition-colors hover:text-primary"
              (click)="onClear()">
              {{ "ui.clear" | transloco }}
            </button>
          }
        </div>
      }

      <div
        role="radiogroup"
        class="grid gap-2"
        [style.grid-template-columns]="'repeat(' + levels().length + ', minmax(2.75rem, 1fr))'"
        [attr.aria-labelledby]="label() ? labelId() : null"
        [attr.aria-invalid]="!!error()"
        [attr.aria-describedby]="describedBy()"
        [attr.aria-required]="required() ? 'true' : null"
        (keydown)="onKeydown($event)">
        @for (level of levels(); track level.value; let idx = $index) {
          <button
            #optionBtn
            type="button"
            role="radio"
            class="flex min-h-11 min-w-11 flex-col items-center justify-center rounded-organic-sm border px-2 py-2 text-sm font-semibold transition-colors disabled:cursor-not-allowed disabled:opacity-60"
            [disabled]="isDisabled()"
            [attr.aria-checked]="value() === level.value"
            [attr.tabindex]="isTabbable(level.value, idx) ? 0 : -1"
            [ngClass]="{
              'border-accent-primary bg-accent-primary text-canvas': value() === level.value,
              'border-status-error bg-surface text-primary': value() !== level.value && !!error(),
              'border-border-subtle bg-surface text-primary hover:bg-elevated': value() !== level.value && !error(),
            }"
            (click)="selectLevel(level.value)"
            (blur)="onBlur()">
            <span>{{ level.value }}</span>
            @if (level.label) {
              <span
                class="text-[11px] font-normal"
                [ngClass]="{
                  'text-canvas/85': value() === level.value,
                  'text-secondary': value() !== level.value,
                }">
                {{ level.label }}
              </span>
            }
          </button>
        }
      </div>

      @if (minLabel() || maxLabel()) {
        <div class="flex items-center justify-between gap-2 text-xs text-secondary">
          <span>{{ minLabel() ?? "" }}</span>
          <span>{{ maxLabel() ?? "" }}</span>
        </div>
      }

      @if (error(); as errorText) {
        <span class="text-xs text-status-error" role="alert" [id]="errorId()">{{ errorText }}</span>
      }
      @if (hint(); as hintText) {
        <span class="text-xs text-secondary" [id]="hintId()">{{ hintText }}</span>
      }
    </div>
  `,
  host: {
    class: "block w-full",
  },
})
export class ScaleSelectorComponent implements ControlValueAccessor {
  inputId = input<string>(nextUiId("scale-selector"));
  label = input<string | null>(null);
  min = input<number>(1);
  max = input<number>(5);
  minLabel = input<string | null>(null);
  maxLabel = input<string | null>(null);
  levelLabels = input<Record<number, string>>({});
  clearable = input<boolean, unknown>(false, { transform: booleanAttribute });
  hint = input<string | null>(null);
  error = input<string | null>(null);
  required = input<boolean, unknown>(false, { transform: booleanAttribute });
  readonly = input<boolean, unknown>(false, { transform: booleanAttribute });
  disabled = input<boolean, unknown>(false, { transform: booleanAttribute });

  valueChange = output<number | null>();

  optionButtons = viewChildren<ElementRef<HTMLButtonElement>>("optionBtn");

  #value = signal<number | null>(null);
  value = this.#value.asReadonly();

  #cvaDisabled = signal<boolean>(false);
  isDisabled = computed<boolean>(() => this.disabled() || this.#cvaDisabled());
  canClear = computed<boolean>(
    () => this.clearable() && !this.isDisabled() && !this.readonly() && this.#value() !== null
  );

  levels = computed<IScaleLevel[]>(() => {
    const start = Math.min(this.min(), this.max());
    const end = Math.max(this.min(), this.max());
    const labels = this.levelLabels();
    const list: IScaleLevel[] = [];

    for (let current = start; current <= end; current += 1) {
      list.push({ value: current, label: labels[current] });
    }

    return list;
  });

  labelId = computed<string>(() => `${this.inputId()}-label`);
  hintId = computed<string>(() => `${this.inputId()}-hint`);
  errorId = computed<string>(() => `${this.inputId()}-error`);
  describedBy = computed<string | null>(() => {
    const ids: string[] = [];
    if (this.error()) ids.push(this.errorId());
    if (this.hint()) ids.push(this.hintId());

    return ids.length > 0 ? ids.join(" ") : null;
  });

  #onChange: (value: number | null) => void = () => {};
  #onTouched: () => void = () => {};

  writeValue(value: number | null): void {
    this.#value.set(value ?? null);
  }

  registerOnChange(fn: (value: number | null) => void): void {
    this.#onChange = fn;
  }

  registerOnTouched(fn: () => void): void {
    this.#onTouched = fn;
  }

  setDisabledState(isDisabled: boolean): void {
    this.#cvaDisabled.set(isDisabled);
  }

  isTabbable(levelValue: number, index: number): boolean {
    const current = this.#value();
    if (current !== null) return current === levelValue;

    return index === 0;
  }

  selectLevel(levelValue: number): void {
    if (this.isDisabled() || this.readonly()) return;

    this.#value.set(levelValue);
    this.#onChange(levelValue);
    this.#onTouched();
    this.valueChange.emit(levelValue);
  }

  onClear(): void {
    if (!this.canClear()) return;

    this.#value.set(null);
    this.#onChange(null);
    this.#onTouched();
    this.valueChange.emit(null);
  }

  onKeydown(event: KeyboardEvent): void {
    if (this.isDisabled() || this.readonly()) return;

    const allLevels = this.levels();
    if (allLevels.length === 0) return;

    const currentIndex = allLevels.findIndex((item) => item.value === this.#value());
    let nextIndex = -1;

    if (event.key === "ArrowRight" || event.key === "ArrowDown") {
      nextIndex = currentIndex < 0 ? 0 : (currentIndex + 1) % allLevels.length;
    } else if (event.key === "ArrowLeft" || event.key === "ArrowUp") {
      nextIndex = currentIndex < 0 ? allLevels.length - 1 : (currentIndex - 1 + allLevels.length) % allLevels.length;
    } else if (event.key === "Home") {
      nextIndex = 0;
    } else if (event.key === "End") {
      nextIndex = allLevels.length - 1;
    }

    if (nextIndex < 0) return;

    event.preventDefault();
    this.selectLevel(allLevels[nextIndex].value);
    this.optionButtons()[nextIndex]?.nativeElement.focus();
  }

  onBlur(): void {
    this.#onTouched();
  }
}
