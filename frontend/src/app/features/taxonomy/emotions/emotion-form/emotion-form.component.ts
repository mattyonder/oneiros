import { NgClass } from "@angular/common";
import { Component, DestroyRef, inject, input, OnInit, output, signal } from "@angular/core";
import { takeUntilDestroyed } from "@angular/core/rxjs-interop";
import { ReactiveFormsModule, Validators } from "@angular/forms";
import { TranslocoPipe, TranslocoService } from "@jsverse/transloco";
import { finalize } from "rxjs";
import { BaseComponent } from "../../../../shared/base.component";
import { FormGroupOf } from "../../../../shared/types/form-group-of.type";
import { CustomValidators } from "../../../../shared/utils/custom-validators.util";
import { EmotionService } from "../emotion.service";
import { IEmotionDto } from "../models/emotion-dto";
import { IEmotionForm } from "../models/emotion-form";

const DEFAULT_EMOTION_COLOR_HEX = "#64748B";
const VALID_HEX_PATTERN = /^#[0-9A-Fa-f]{6}$/;

@Component({
  selector: "oneiros-emotion-form",
  standalone: true,
  imports: [NgClass, ReactiveFormsModule, TranslocoPipe],
  template: `
    <form class="grid gap-4" [formGroup]="emotionFg" (ngSubmit)="onSubmit()">
      <div class="flex flex-col gap-1.5">
        <label class="text-sm font-medium text-slate-200" for="emotion-name">
          {{ "taxonomy.emotion.name" | transloco }}
        </label>
        <input
          id="emotion-name"
          type="text"
          formControlName="name"
          class="w-full rounded-lg border bg-slate-950 px-3.5 py-2.5 text-sm text-slate-100 placeholder:text-slate-500 focus:outline-none focus:ring-2 focus:ring-indigo-500"
          [ngClass]="{
            'border-rose-500': !!errorHandler.showErrorMessageForKey(emotionFg, 'name'),
            'border-slate-700': !errorHandler.showErrorMessageForKey(emotionFg, 'name'),
          }"
          [placeholder]="'taxonomy.emotion.namePlaceholder' | transloco" />
        @if (errorHandler.showErrorMessageForKey(emotionFg, "name"); as nameError) {
          <span class="text-xs text-rose-400" role="alert">{{ nameError }}</span>
        }
      </div>

      <div class="flex flex-col gap-1.5">
        <label class="text-sm font-medium text-slate-200" for="emotion-color-hex">
          {{ "taxonomy.emotion.colorHex" | transloco }}
        </label>
        <div class="flex items-center gap-3">
          <input
            type="color"
            class="h-10 w-12 shrink-0 cursor-pointer rounded-lg border border-slate-700 bg-slate-950 p-1"
            [attr.aria-label]="'taxonomy.emotion.colorPickerLabel' | transloco"
            [value]="previewColorHex()"
            (input)="onPickColor($event)" />
          <input
            id="emotion-color-hex"
            type="text"
            formControlName="colorHex"
            placeholder="#64748B"
            class="w-full rounded-lg border bg-slate-950 px-3.5 py-2.5 font-mono text-sm uppercase text-slate-100 placeholder:text-slate-500 focus:outline-none focus:ring-2 focus:ring-indigo-500"
            [ngClass]="{
              'border-rose-500': !!errorHandler.showErrorMessageForKey(emotionFg, 'colorHex'),
              'border-slate-700': !errorHandler.showErrorMessageForKey(emotionFg, 'colorHex'),
            }" />
        </div>
        <span class="text-xs text-slate-400">{{ "taxonomy.emotion.colorHint" | transloco }}</span>
        @if (errorHandler.showErrorMessageForKey(emotionFg, "colorHex"); as colorError) {
          <span class="text-xs text-rose-400" role="alert">{{ colorError }}</span>
        }
      </div>

      <div class="mt-2 flex items-center justify-end gap-2.5">
        <button
          type="button"
          class="rounded-lg border border-slate-700 px-4 py-2 text-sm font-medium text-slate-200 transition-colors hover:bg-slate-800"
          (click)="onCancel()">
          {{ "common.cancel" | transloco }}
        </button>
        <button
          type="submit"
          class="rounded-lg bg-indigo-600 px-4 py-2 text-sm font-medium text-white transition-colors hover:bg-indigo-500 disabled:cursor-not-allowed disabled:opacity-50"
          [disabled]="loading()">
          @if (loading()) {
            {{ "common.loading" | transloco }}
          } @else {
            {{ "common.save" | transloco }}
          }
        </button>
      </div>
    </form>
  `,
  host: {
    class: "block",
  },
})
export class EmotionFormComponent extends BaseComponent implements OnInit {
  loading = signal<boolean>(false);

  emotionToEdit = input<IEmotionDto | null>(null);
  emitCloseModal = output<void>();
  emitCloseModalAfterSuccess = output<boolean>();
  saved = output<IEmotionDto>();

  readonly #emotionService = inject(EmotionService);
  readonly #transloco = inject(TranslocoService);
  readonly #destroyRef = inject(DestroyRef);

  emotionFg = this.fb.group<FormGroupOf<IEmotionForm>>({
    name: this.fb.control(null, [CustomValidators.notBlank, Validators.maxLength(80)]),
    colorHex: this.fb.control(DEFAULT_EMOTION_COLOR_HEX, CustomValidators.hexColor),
  });

  ngOnInit(): void {
    this.#setupInitialValue();
  }

  previewColorHex(): string {
    const value = this.emotionFg.controls.colorHex.value?.trim();
    if (value && VALID_HEX_PATTERN.test(value)) return value.toUpperCase();

    return DEFAULT_EMOTION_COLOR_HEX;
  }

  onPickColor(event: Event): void {
    const target = event.target as HTMLInputElement;
    this.emotionFg.controls.colorHex.setValue(target.value.toUpperCase());
    this.emotionFg.controls.colorHex.markAsDirty();
  }

  onCancel(): void {
    this.emitCloseModal.emit();
  }

  onSubmit(): void {
    if (this.emotionFg.invalid) return this.emotionFg.markAllAsTouched();
    if (this.loading()) return;

    this.loading.set(true);

    const raw = this.emotionFg.getRawValue() as IEmotionForm;
    const normalizedColor = raw.colorHex?.trim() ? raw.colorHex.trim().toUpperCase() : null;
    const payload: IEmotionForm = {
      name: raw.name.trim(),
      colorHex: normalizedColor,
    };

    const editing = this.emotionToEdit();
    const request$ = editing
      ? this.#emotionService.update$(editing.id, payload)
      : this.#emotionService.create$(payload);

    request$
      .pipe(
        finalize(() => this.loading.set(false)),
        takeUntilDestroyed(this.#destroyRef)
      )
      .subscribe({
        next: (res) => {
          const messageKey = editing ? "taxonomy.emotion.updated" : "taxonomy.emotion.created";
          this.messageService.showSuccessMessage(this.#transloco.translate(messageKey));
          this.saved.emit(res);
          this.emitCloseModalAfterSuccess.emit(true);
        },
        error: (error) => this.errorHandler.handleError(error),
      });
  }

  #setupInitialValue(): void {
    const editing = this.emotionToEdit();
    if (!editing) return;

    this.emotionFg.patchValue({
      name: editing.name,
      colorHex: editing.colorHex,
    });
  }
}
