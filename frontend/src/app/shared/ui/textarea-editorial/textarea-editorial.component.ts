import { NgClass } from "@angular/common";
import {
  AfterViewInit,
  booleanAttribute,
  Component,
  computed,
  ElementRef,
  forwardRef,
  input,
  output,
  signal,
  viewChild,
} from "@angular/core";
import { ControlValueAccessor, NG_VALUE_ACCESSOR } from "@angular/forms";
import { nextUiId } from "../utils/calendar.util";

@Component({
  selector: "oneiros-textarea-editorial",
  standalone: true,
  imports: [NgClass],
  providers: [
    {
      provide: NG_VALUE_ACCESSOR,
      useExisting: forwardRef(() => TextareaEditorialComponent),
      multi: true,
    },
  ],
  template: `
    <div class="flex flex-col gap-1.5">
      @if (label(); as labelText) {
        <label class="font-sans text-sm font-medium text-primary" [attr.for]="inputId()">
          {{ labelText }}
          @if (required()) {
            <span class="text-status-error" aria-hidden="true">*</span>
          }
        </label>
      }

      <div
        class="rounded-organic-md border bg-surface transition-colors"
        [ngClass]="{
          'border-status-error': !!error(),
          'border-border-subtle/70 focus-within:border-accent-primary': !error(),
          'opacity-60 cursor-not-allowed': isDisabled(),
        }">
        <textarea
          #textareaEl
          class="oneiros-prose min-h-11 w-full resize-none bg-transparent px-4 py-3.5 text-primary placeholder:text-secondary/65 focus:outline-none disabled:cursor-not-allowed"
          [ngClass]="{
            'overflow-hidden': autoResize(),
            'resize-y': !autoResize(),
          }"
          [id]="inputId()"
          [rows]="minRows()"
          [value]="value()"
          [placeholder]="placeholder()"
          [attr.maxlength]="maxLength()"
          [disabled]="isDisabled()"
          [readOnly]="readonly()"
          [required]="required()"
          [attr.aria-invalid]="!!error()"
          [attr.aria-describedby]="describedBy()"
          (input)="onInput($event)"
          (blur)="onBlur()"></textarea>
      </div>

      @if (error() || hint() || showCounter()) {
        <div class="flex items-start justify-between gap-2 font-sans text-xs">
          <div class="flex flex-col gap-0.5 min-w-0">
            @if (error(); as errorText) {
              <span class="text-status-error" role="alert" [id]="errorId()">{{ errorText }}</span>
            }
            @if (hint(); as hintText) {
              <span class="text-secondary" [id]="hintId()">{{ hintText }}</span>
            }
          </div>

          @if (showCounter()) {
            <span class="shrink-0 tabular-nums text-secondary" aria-live="polite">
              @if (maxLength(); as max) {
                {{ value().length }}/{{ max }}
              } @else {
                {{ value().length }}
              }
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
export class TextareaEditorialComponent implements ControlValueAccessor, AfterViewInit {
  inputId = input<string>(nextUiId("textarea-editorial"));
  label = input<string | null>(null);
  placeholder = input<string>("");
  minRows = input<number>(4);
  autoResize = input<boolean, unknown>(true, { transform: booleanAttribute });
  maxLength = input<number | null>(null);
  showCounter = input<boolean, unknown>(false, { transform: booleanAttribute });
  hint = input<string | null>(null);
  error = input<string | null>(null);
  required = input<boolean, unknown>(false, { transform: booleanAttribute });
  readonly = input<boolean, unknown>(false, { transform: booleanAttribute });
  disabled = input<boolean, unknown>(false, { transform: booleanAttribute });

  valueChange = output<string>();

  textareaEl = viewChild<ElementRef<HTMLTextAreaElement>>("textareaEl");

  #value = signal<string>("");
  value = this.#value.asReadonly();

  #cvaDisabled = signal<boolean>(false);
  isDisabled = computed<boolean>(() => this.disabled() || this.#cvaDisabled());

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

  ngAfterViewInit(): void {
    this.resizeToFit();
  }

  writeValue(value: string | null): void {
    this.#value.set(value ?? "");
    queueMicrotask(() => this.resizeToFit());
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
    const nextValue = (event.target as HTMLTextAreaElement).value;
    this.#value.set(nextValue);
    this.#onChange(nextValue);
    this.valueChange.emit(nextValue);
    this.resizeToFit();
  }

  onBlur(): void {
    this.#onTouched();
  }

  resizeToFit(): void {
    if (!this.autoResize()) return;

    const element = this.textareaEl()?.nativeElement;
    if (!element) return;

    element.style.height = "auto";
    if (element.scrollHeight > 0) {
      element.style.height = `${element.scrollHeight}px`;
    }
  }
}
