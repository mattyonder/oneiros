import { NgClass } from "@angular/common";
import { booleanAttribute, Component, computed, forwardRef, input, output, signal } from "@angular/core";
import { ControlValueAccessor, NG_VALUE_ACCESSOR } from "@angular/forms";
import { nextUiId } from "../utils/calendar.util";

@Component({
  selector: "oneiros-toggle-switch",
  standalone: true,
  imports: [NgClass],
  providers: [
    {
      provide: NG_VALUE_ACCESSOR,
      useExisting: forwardRef(() => ToggleSwitchComponent),
      multi: true,
    },
  ],
  template: `
    <div class="flex flex-col gap-1 font-sans">
      <div
        class="flex min-h-11 items-center justify-between gap-3"
        [ngClass]="{
          'opacity-60': isDisabled(),
        }">
        @if (label() || description()) {
          <label
            class="flex flex-col min-w-0 select-none"
            [attr.for]="inputId()"
            [ngClass]="{
              'cursor-pointer': !isDisabled() && !readonly(),
              'cursor-not-allowed': isDisabled(),
            }">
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
          </label>
        }

        <button
          type="button"
          role="switch"
          class="inline-flex min-h-11 min-w-11 shrink-0 items-center justify-center rounded-organic-pill disabled:cursor-not-allowed"
          [id]="inputId()"
          [disabled]="isDisabled()"
          [attr.aria-checked]="checked()"
          [attr.aria-readonly]="readonly() ? 'true' : null"
          [attr.aria-invalid]="!!error()"
          [attr.aria-describedby]="describedBy()"
          (click)="onToggle()"
          (blur)="onBlur()">
          <span
            class="relative inline-flex h-7 w-12 items-center rounded-organic-pill border p-0.5 transition-colors"
            [ngClass]="{
              'border-accent-primary bg-accent-primary': checked(),
              'border-status-error bg-surface': !checked() && !!error(),
              'border-border-subtle bg-elevated': !checked() && !error(),
            }"
            aria-hidden="true">
            <span
              class="block h-5 w-5 rounded-full transition-transform"
              [ngClass]="{
                'translate-x-5 bg-canvas': checked(),
                'translate-x-0 bg-primary': !checked(),
              }"></span>
          </span>
        </button>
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
export class ToggleSwitchComponent implements ControlValueAccessor {
  inputId = input<string>(nextUiId("toggle-switch"));
  label = input<string | null>(null);
  description = input<string | null>(null);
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

  onToggle(): void {
    if (this.isDisabled() || this.readonly()) return;

    const nextValue = !this.#checked();
    this.#checked.set(nextValue);
    this.#onChange(nextValue);
    this.#onTouched();
    this.valueChange.emit(nextValue);
  }

  onBlur(): void {
    this.#onTouched();
  }
}
