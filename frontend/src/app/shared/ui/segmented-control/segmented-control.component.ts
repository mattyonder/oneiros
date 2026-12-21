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
import { ISegmentedOption } from "../models/ui-input.types";
import { nextUiId } from "../utils/calendar.util";

@Component({
  selector: "oneiros-segmented-control",
  standalone: true,
  imports: [NgClass],
  providers: [
    {
      provide: NG_VALUE_ACCESSOR,
      useExisting: forwardRef(() => SegmentedControlComponent),
      multi: true,
    },
  ],
  template: `
    <div class="flex flex-col gap-1.5 font-sans">
      @if (label(); as labelText) {
        <span class="text-sm font-medium text-primary" [id]="labelId()">
          {{ labelText }}
          @if (required()) {
            <span class="text-status-error" aria-hidden="true">*</span>
          }
        </span>
      }

      <div
        role="radiogroup"
        class="inline-flex min-h-11 w-full items-stretch gap-1 rounded-organic-md border bg-elevated p-1"
        [ngClass]="{
          'border-status-error': !!error(),
          'border-border-subtle': !error(),
          'opacity-60': isDisabled(),
        }"
        [attr.aria-labelledby]="label() ? labelId() : null"
        [attr.aria-label]="!label() ? ariaLabel() : null"
        [attr.aria-invalid]="!!error()"
        [attr.aria-describedby]="describedBy()"
        (keydown)="onKeydown($event)">
        @for (option of options(); track option.value; let idx = $index) {
          <button
            #segmentBtn
            type="button"
            role="radio"
            class="flex min-h-11 flex-1 items-center justify-center rounded-organic-sm px-3 text-sm font-medium transition-colors disabled:cursor-not-allowed disabled:opacity-50"
            [disabled]="isDisabled() || !!option.disabled"
            [attr.aria-checked]="value() === option.value"
            [attr.tabindex]="isTabbable(option, idx) ? 0 : -1"
            [ngClass]="{
              'bg-surface text-primary shadow-xs': value() === option.value,
              'bg-transparent text-secondary hover:text-primary': value() !== option.value,
            }"
            (click)="selectOption(option)"
            (blur)="onBlur()">
            <span class="truncate">{{ option.label }}</span>
          </button>
        }
      </div>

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
export class SegmentedControlComponent<T = string> implements ControlValueAccessor {
  inputId = input<string>(nextUiId("segmented"));
  label = input<string | null>(null);
  ariaLabel = input<string | null>(null);
  options = input<readonly ISegmentedOption<T>[]>([]);
  valueInput = input<T | null | undefined>(undefined, { alias: "value" });
  hint = input<string | null>(null);
  error = input<string | null>(null);
  required = input<boolean, unknown>(false, { transform: booleanAttribute });
  readonly = input<boolean, unknown>(false, { transform: booleanAttribute });
  disabled = input<boolean, unknown>(false, { transform: booleanAttribute });

  valueChange = output<T>();

  segmentButtons = viewChildren<ElementRef<HTMLButtonElement>>("segmentBtn");

  #value = signal<T | null>(null);
  value = computed<T | null>(() => {
    const bound = this.valueInput();
    return bound !== undefined ? bound : this.#value();
  });

  #cvaDisabled = signal<boolean>(false);
  isDisabled = computed<boolean>(() => this.disabled() || this.#cvaDisabled());

  labelId = computed<string>(() => `${this.inputId()}-label`);
  hintId = computed<string>(() => `${this.inputId()}-hint`);
  errorId = computed<string>(() => `${this.inputId()}-error`);
  describedBy = computed<string | null>(() => {
    const ids: string[] = [];
    if (this.error()) ids.push(this.errorId());
    if (this.hint()) ids.push(this.hintId());

    return ids.length > 0 ? ids.join(" ") : null;
  });

  #onChange: (value: T | null) => void = () => {};
  #onTouched: () => void = () => {};

  writeValue(value: T | null): void {
    this.#value.set(value ?? null);
  }

  registerOnChange(fn: (value: T | null) => void): void {
    this.#onChange = fn;
  }

  registerOnTouched(fn: () => void): void {
    this.#onTouched = fn;
  }

  setDisabledState(isDisabled: boolean): void {
    this.#cvaDisabled.set(isDisabled);
  }

  isTabbable(option: ISegmentedOption<T>, index: number): boolean {
    const current = this.value();
    if (current !== null) return current === option.value;

    const firstEnabledIndex = this.options().findIndex((item) => !item.disabled);
    return index === (firstEnabledIndex >= 0 ? firstEnabledIndex : 0);
  }

  selectOption(option: ISegmentedOption<T>): void {
    if (this.isDisabled() || this.readonly() || option.disabled) return;

    this.#value.set(option.value);
    this.#onChange(option.value);
    this.#onTouched();
    this.valueChange.emit(option.value);
  }

  onKeydown(event: KeyboardEvent): void {
    if (this.isDisabled() || this.readonly()) return;

    const opts = this.options();
    const enabledIndexes = opts.map((opt, index) => (opt.disabled ? -1 : index)).filter((index) => index >= 0);
    if (enabledIndexes.length === 0) return;

    const activeIdx = opts.findIndex((opt) => opt.value === this.value());
    const enabledPos = enabledIndexes.indexOf(activeIdx);
    let nextEnabledPos = -1;

    if (event.key === "ArrowRight" || event.key === "ArrowDown") {
      nextEnabledPos = enabledPos < 0 ? 0 : (enabledPos + 1) % enabledIndexes.length;
    } else if (event.key === "ArrowLeft" || event.key === "ArrowUp") {
      nextEnabledPos =
        enabledPos < 0 ? enabledIndexes.length - 1 : (enabledPos - 1 + enabledIndexes.length) % enabledIndexes.length;
    } else if (event.key === "Home") {
      nextEnabledPos = 0;
    } else if (event.key === "End") {
      nextEnabledPos = enabledIndexes.length - 1;
    }

    if (nextEnabledPos < 0) return;

    event.preventDefault();
    const targetIndex = enabledIndexes[nextEnabledPos];
    this.selectOption(opts[targetIndex]);
    this.segmentButtons()[targetIndex]?.nativeElement.focus();
  }

  onBlur(): void {
    this.#onTouched();
  }
}
