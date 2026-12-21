import { NgClass } from "@angular/common";
import { booleanAttribute, Component, computed, forwardRef, input, output, signal } from "@angular/core";
import { ControlValueAccessor, NG_VALUE_ACCESSOR } from "@angular/forms";
import { TranslocoPipe } from "@jsverse/transloco";
import { InputTextType } from "../models/ui-input.types";
import { nextUiId } from "../utils/calendar.util";

@Component({
  selector: "oneiros-input-text",
  standalone: true,
  imports: [NgClass, TranslocoPipe],
  providers: [
    {
      provide: NG_VALUE_ACCESSOR,
      useExisting: forwardRef(() => InputTextComponent),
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
        @if (leadingIcon(); as icon) {
          <span class="pointer-events-none flex items-center pl-3.5 text-secondary" aria-hidden="true">
            @switch (icon) {
              @case ("search") {
                <svg class="h-4 w-4" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2">
                  <circle cx="11" cy="11" r="7" />
                  <path d="m20 20-3.5-3.5" stroke-linecap="round" />
                </svg>
              }
              @case ("mail") {
                <svg class="h-4 w-4" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2">
                  <rect x="3" y="5" width="18" height="14" rx="2" />
                  <path d="m3 7 9 6 9-6" />
                </svg>
              }
              @case ("user") {
                <svg class="h-4 w-4" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2">
                  <circle cx="12" cy="8" r="4" />
                  <path d="M5 20a7 7 0 0 1 14 0" stroke-linecap="round" />
                </svg>
              }
            }
          </span>
        }

        <input
          class="min-h-11 w-full min-w-0 bg-transparent px-3.5 py-2.5 text-sm text-primary placeholder:text-secondary/70 focus:outline-none disabled:cursor-not-allowed"
          [ngClass]="{
            'pl-2.5': !!leadingIcon(),
            'pr-11': canClear(),
          }"
          [id]="inputId()"
          [type]="type()"
          [value]="value()"
          [placeholder]="placeholder()"
          [attr.autocomplete]="autocomplete()"
          [attr.maxlength]="maxLength()"
          [disabled]="isDisabled()"
          [readOnly]="readonly()"
          [required]="required()"
          [attr.aria-invalid]="!!error()"
          [attr.aria-describedby]="describedBy()"
          (input)="onInput($event)"
          (blur)="onBlur()" />

        @if (canClear()) {
          <button
            type="button"
            class="absolute right-0 flex min-h-11 min-w-11 items-center justify-center rounded-r-organic-sm text-secondary transition-colors hover:text-primary"
            [attr.aria-label]="'ui.clear' | transloco"
            (click)="onClear()">
            <svg class="h-4 w-4" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2">
              <path d="M18 6 6 18M6 6l12 12" stroke-linecap="round" />
            </svg>
          </button>
        }
      </div>

      @if (error() || hint() || (showCounter() && maxLength())) {
        <div class="flex items-start justify-between gap-2 text-xs">
          <div class="flex flex-col gap-0.5 min-w-0">
            @if (error(); as errorText) {
              <span class="text-status-error" role="alert" [id]="errorId()">{{ errorText }}</span>
            }
            @if (hint(); as hintText) {
              <span class="text-secondary" [id]="hintId()">{{ hintText }}</span>
            }
          </div>

          @if (showCounter() && maxLength(); as max) {
            <span class="shrink-0 tabular-nums text-secondary" aria-live="polite">
              {{ value().length }}/{{ max }}
            </span>
          }
        </div>
      }
    </div>
  `,
  host: {
    class: "block w-full",
  },
})
export class InputTextComponent implements ControlValueAccessor {
  inputId = input<string>(nextUiId("input-text"));
  label = input<string | null>(null);
  placeholder = input<string>("");
  type = input<InputTextType>("text");
  leadingIcon = input<"search" | "mail" | "user" | null>(null);
  autocomplete = input<string | null>(null);
  maxLength = input<number | null>(null);
  showCounter = input<boolean, unknown>(false, { transform: booleanAttribute });
  clearable = input<boolean, unknown>(false, { transform: booleanAttribute });
  hint = input<string | null>(null);
  error = input<string | null>(null);
  required = input<boolean, unknown>(false, { transform: booleanAttribute });
  readonly = input<boolean, unknown>(false, { transform: booleanAttribute });
  disabled = input<boolean, unknown>(false, { transform: booleanAttribute });

  valueChange = output<string>();
  cleared = output<void>();

  #value = signal<string>("");
  value = this.#value.asReadonly();

  #cvaDisabled = signal<boolean>(false);
  isDisabled = computed<boolean>(() => this.disabled() || this.#cvaDisabled());
  canClear = computed<boolean>(
    () => this.clearable() && !this.isDisabled() && !this.readonly() && this.#value().length > 0
  );

  hintId = computed<string>(() => `${this.inputId()}-hint`);
  errorId = computed<string>(() => `${this.inputId()}-error`);
  describedBy = computed<string | null>(() => {
    const ids: string[] = [];
    if (this.error()) ids.push(this.errorId());
    if (this.hint()) ids.push(this.hintId());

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

  onInput(event: Event): void {
    const nextValue = (event.target as HTMLInputElement).value;
    this.#value.set(nextValue);
    this.#onChange(nextValue);
    this.valueChange.emit(nextValue);
  }

  onClear(): void {
    if (!this.canClear()) return;

    this.#value.set("");
    this.#onChange("");
    this.#onTouched();
    this.valueChange.emit("");
    this.cleared.emit();
  }

  onBlur(): void {
    this.#onTouched();
  }
}
