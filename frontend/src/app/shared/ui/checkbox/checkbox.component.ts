import { NgClass } from "@angular/common";
import { booleanAttribute, Component, computed, forwardRef, input, output, signal } from "@angular/core";
import { ControlValueAccessor, NG_VALUE_ACCESSOR } from "@angular/forms";
import { nextUiId } from "../utils/calendar.util";

@Component({
  selector: "oneiros-checkbox",
  standalone: true,
  imports: [NgClass],
  providers: [
    {
      provide: NG_VALUE_ACCESSOR,
      useExisting: forwardRef(() => CheckboxComponent),
      multi: true,
    },
  ],
  template: `
    <div class="flex flex-col gap-1 font-sans">
      <label
        class="inline-flex min-h-11 items-center gap-3 select-none"
        [attr.for]="inputId()"
        [ngClass]="{
          'cursor-pointer': !isDisabled() && !readonly(),
          'cursor-not-allowed opacity-60': isDisabled(),
        }">
        <span class="relative flex min-h-11 min-w-11 shrink-0 items-center justify-center">
          <input
            type="checkbox"
            class="peer sr-only"
            [id]="inputId()"
            [checked]="checked()"
            [indeterminate]="indeterminate()"
            [disabled]="isDisabled()"
            [required]="required()"
            [attr.aria-invalid]="!!error()"
            [attr.aria-describedby]="describedBy()"
            (change)="onToggle($event)"
            (blur)="onBlur()" />

          <span
            class="flex h-5 w-5 items-center justify-center rounded-md border transition-colors peer-focus-visible:outline-2 peer-focus-visible:outline-offset-2 peer-focus-visible:outline-accent-primary"
            [ngClass]="{
              'border-status-error': !!error() && !checked() && !indeterminate(),
              'border-accent-primary bg-accent-primary text-canvas': checked() || indeterminate(),
              'border-border-subtle bg-surface': !checked() && !indeterminate() && !error(),
            }"
            aria-hidden="true">
            @if (indeterminate()) {
              <svg class="h-3.5 w-3.5" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="3">
                <path d="M5 12h14" stroke-linecap="round" />
              </svg>
            } @else if (checked()) {
              <svg class="h-3.5 w-3.5" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="3">
                <path d="M5 13l4 4L19 7" stroke-linecap="round" stroke-linejoin="round" />
              </svg>
            }
          </span>
        </span>

        @if (label() || description()) {
          <span class="flex flex-col min-w-0">
            @if (label(); as labelText) {
              <span class="text-sm font-medium text-primary">
                {{ labelText }}
                @if (required()) {
                  <span class="text-status-error" aria-hidden="true">*</span>
                }
              </span>
            }
            @if (description(); as descriptionText) {
              <span class="text-xs text-secondary" [id]="descriptionId()">{{ descriptionText }}</span>
            }
          </span>
        }
      </label>

      @if (error(); as errorText) {
        <span class="text-xs text-status-error" role="alert" [id]="errorId()">{{ errorText }}</span>
      }
      @if (hint(); as hintText) {
        <span class="text-xs text-secondary" [id]="hintId()">{{ hintText }}</span>
      }
    </div>
  `,
  host: {
    class: "block",
  },
})
export class CheckboxComponent implements ControlValueAccessor {
  inputId = input<string>(nextUiId("checkbox"));
  label = input<string | null>(null);
  description = input<string | null>(null);
  indeterminate = input<boolean, unknown>(false, { transform: booleanAttribute });
  hint = input<string | null>(null);
  error = input<string | null>(null);
  required = input<boolean, unknown>(false, { transform: booleanAttribute });
  readonly = input<boolean, unknown>(false, { transform: booleanAttribute });
  disabled = input<boolean, unknown>(false, { transform: booleanAttribute });

  valueChange = output<boolean>();

  #checked = signal<boolean>(false);
  checked = this.#checked.asReadonly();

  #cvaDisabled = signal<boolean>(false);
  isDisabled = computed<boolean>(() => this.disabled() || this.#cvaDisabled());

  descriptionId = computed<string>(() => `${this.inputId()}-desc`);
  hintId = computed<string>(() => `${this.inputId()}-hint`);
  errorId = computed<string>(() => `${this.inputId()}-error`);
  describedBy = computed<string | null>(() => {
    const ids: string[] = [];
    if (this.error()) ids.push(this.errorId());
    if (this.description()) ids.push(this.descriptionId());
    if (this.hint()) ids.push(this.hintId());

    return ids.length > 0 ? ids.join(" ") : null;
  });

  #onChange: (value: boolean) => void = () => {};
  #onTouched: () => void = () => {};

  writeValue(value: boolean | null): void {
    this.#checked.set(Boolean(value));
  }

  registerOnChange(fn: (value: boolean) => void): void {
    this.#onChange = fn;
  }

  registerOnTouched(fn: () => void): void {
    this.#onTouched = fn;
  }

  setDisabledState(isDisabled: boolean): void {
    this.#cvaDisabled.set(isDisabled);
  }

  onToggle(event: Event): void {
    const inputEl = event.target as HTMLInputElement;
    if (this.isDisabled() || this.readonly()) {
      inputEl.checked = this.#checked();
      return;
    }

    const nextValue = inputEl.checked;
    this.#checked.set(nextValue);
    this.#onChange(nextValue);
    this.#onTouched();
    this.valueChange.emit(nextValue);
  }

  onBlur(): void {
    this.#onTouched();
  }
}
