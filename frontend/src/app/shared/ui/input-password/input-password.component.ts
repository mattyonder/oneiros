import { NgClass } from "@angular/common";
import { booleanAttribute, Component, computed, forwardRef, input, output, signal } from "@angular/core";
import { ControlValueAccessor, NG_VALUE_ACCESSOR } from "@angular/forms";
import { TranslocoPipe } from "@jsverse/transloco";
import { nextUiId } from "../utils/calendar.util";
import { evaluatePasswordStrength, IPasswordStrengthResult } from "../utils/password-strength.util";

@Component({
  selector: "oneiros-input-password",
  standalone: true,
  imports: [NgClass, TranslocoPipe],
  providers: [
    {
      provide: NG_VALUE_ACCESSOR,
      useExisting: forwardRef(() => InputPasswordComponent),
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
        class="relative flex min-h-11 items-center rounded-organic-sm border bg-surface transition-colors"
        [ngClass]="{
          'border-status-error': !!error(),
          'border-border-subtle focus-within:border-accent-primary': !error(),
          'opacity-60 cursor-not-allowed': isDisabled(),
        }">
        <input
          class="min-h-11 w-full min-w-0 bg-transparent py-2.5 pl-3.5 pr-12 text-sm text-primary placeholder:text-secondary/70 focus:outline-none disabled:cursor-not-allowed"
          [id]="inputId()"
          [type]="passwordVisible() ? 'text' : 'password'"
          [value]="value()"
          [placeholder]="placeholder()"
          [attr.autocomplete]="autocomplete()"
          [disabled]="isDisabled()"
          [readOnly]="readonly()"
          [required]="required()"
          [attr.aria-invalid]="!!error()"
          [attr.aria-describedby]="describedBy()"
          (input)="onInput($event)"
          (blur)="onBlur()" />

        <button
          type="button"
          class="absolute right-0 flex min-h-11 min-w-11 items-center justify-center rounded-r-organic-sm text-secondary transition-colors hover:text-primary disabled:cursor-not-allowed"
          [disabled]="isDisabled()"
          [attr.aria-pressed]="passwordVisible()"
          [attr.aria-label]="(passwordVisible() ? 'ui.hidePassword' : 'ui.showPassword') | transloco"
          (click)="toggleVisibility()">
          @if (passwordVisible()) {
            <svg class="h-4 w-4" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2">
              <path d="M3 3l18 18" stroke-linecap="round" />
              <path
                d="M10.6 10.6a2 2 0 0 0 2.8 2.8M9.9 5.1A10.4 10.4 0 0 1 12 5c6.5 0 10 7 10 7a18.6 18.6 0 0 1-3.3 4.3M6.6 6.6A18.4 18.4 0 0 0 2 12s3.5 7 10 7a9.7 9.7 0 0 0 4.4-1"
                stroke-linecap="round"
                stroke-linejoin="round" />
            </svg>
          } @else {
            <svg class="h-4 w-4" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2">
              <path d="M2 12s3.5-7 10-7 10 7 10 7-3.5 7-10 7-10-7-10-7Z" />
              <circle cx="12" cy="12" r="3" />
            </svg>
          }
        </button>
      </div>

      @if (showStrength() && value().length > 0) {
        <div class="flex flex-col gap-1" [id]="strengthId()" aria-live="polite">
          <div class="grid grid-cols-4 gap-1.5" aria-hidden="true">
            @for (segment of strengthSegments; track segment) {
              <span
                class="h-1.5 rounded-organic-pill transition-colors"
                [ngClass]="{
                  'bg-status-error': segment <= strength().score && strength().level === 'weak',
                  'bg-status-warning': segment <= strength().score && strength().level === 'fair',
                  'bg-accent-primary': segment <= strength().score && strength().level === 'good',
                  'bg-status-success': segment <= strength().score && strength().level === 'strong',
                  'bg-elevated': segment > strength().score,
                }"></span>
            }
          </div>
          <span
            class="text-xs font-medium"
            [ngClass]="{
              'text-status-error': strength().level === 'weak',
              'text-status-warning': strength().level === 'fair',
              'text-accent-primary': strength().level === 'good',
              'text-status-success': strength().level === 'strong',
            }">
            {{ "ui.passwordStrength.label" | transloco }}:
            {{ "ui.passwordStrength." + strength().level | transloco }}
          </span>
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
export class InputPasswordComponent implements ControlValueAccessor {
  readonly strengthSegments = [1, 2, 3, 4];

  inputId = input<string>(nextUiId("input-password"));
  label = input<string | null>(null);
  placeholder = input<string>("");
  autocomplete = input<string>("current-password");
  showStrength = input<boolean, unknown>(false, { transform: booleanAttribute });
  hint = input<string | null>(null);
  error = input<string | null>(null);
  required = input<boolean, unknown>(false, { transform: booleanAttribute });
  readonly = input<boolean, unknown>(false, { transform: booleanAttribute });
  disabled = input<boolean, unknown>(false, { transform: booleanAttribute });

  valueChange = output<string>();

  #value = signal<string>("");
  value = this.#value.asReadonly();

  passwordVisible = signal<boolean>(false);

  #cvaDisabled = signal<boolean>(false);
  isDisabled = computed<boolean>(() => this.disabled() || this.#cvaDisabled());
  strength = computed<IPasswordStrengthResult>(() => evaluatePasswordStrength(this.#value()));

  hintId = computed<string>(() => `${this.inputId()}-hint`);
  errorId = computed<string>(() => `${this.inputId()}-error`);
  strengthId = computed<string>(() => `${this.inputId()}-strength`);
  describedBy = computed<string | null>(() => {
    const ids: string[] = [];
    if (this.error()) ids.push(this.errorId());
    if (this.hint()) ids.push(this.hintId());
    if (this.showStrength() && this.#value().length > 0) ids.push(this.strengthId());

    return ids.length > 0 ? ids.join(" ") : null;
  });

  #onChange: (value: string) => void = () => {};
  #onTouched: () => void = () => {};

  writeValue(value: string | null): void {
    this.#value.set(value ?? "");
  }

  registerOnChange(fn: (value: string) => void): void {
    this.#onChange = fn;
  }

  registerOnTouched(fn: () => void): void {
    this.#onTouched = fn;
  }

  setDisabledState(isDisabled: boolean): void {
    this.#cvaDisabled.set(isDisabled);
  }

  toggleVisibility(): void {
    if (this.isDisabled()) return;

    this.passwordVisible.update((visible) => !visible);
  }

  onInput(event: Event): void {
    const nextValue = (event.target as HTMLInputElement).value;
    this.#value.set(nextValue);
    this.#onChange(nextValue);
    this.valueChange.emit(nextValue);
  }

  onBlur(): void {
    this.#onTouched();
  }
}
