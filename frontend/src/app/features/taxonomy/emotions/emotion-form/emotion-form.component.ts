import { Component, DestroyRef, inject, input, OnInit, output, signal } from "@angular/core";
import { takeUntilDestroyed } from "@angular/core/rxjs-interop";
import { ReactiveFormsModule, Validators } from "@angular/forms";
import { TranslocoPipe, TranslocoService } from "@jsverse/transloco";
import { finalize } from "rxjs";
import { BaseComponent } from "../../../../shared/base.component";
import {
  CALIBRATED_EMOTION_SWATCHES,
  ColorGlyphPickerComponent,
  EmotionGlyphName,
  EmotionQuadrant,
  IColorGlyphValue,
  InputTextComponent,
} from "../../../../shared/ui";
import { CustomValidators } from "../../../../shared/utils/custom-validators.util";
import { EmotionService } from "../emotion.service";
import { IEmotionDto } from "../models/emotion-dto";
import { IEmotionForm } from "../models/emotion-form";

const DEFAULT_EMOTION_COLOR_HEX = "#64748B";

@Component({
  selector: "oneiros-emotion-form",
  standalone: true,
  imports: [ReactiveFormsModule, TranslocoPipe, ColorGlyphPickerComponent, InputTextComponent],
  template: `
    <form class="grid gap-5" [formGroup]="emotionFg" (ngSubmit)="onSubmit()">
      <oneiros-input-text
        inputId="emotion-name"
        formControlName="name"
        [label]="'taxonomy.emotion.name' | transloco"
        [placeholder]="'taxonomy.emotion.namePlaceholder' | transloco"
        [error]="errorHandler.showErrorMessageForKey(emotionFg, 'name')"
        [required]="true" />

      <oneiros-color-glyph-picker
        inputId="emotion-color-glyph"
        formControlName="colorGlyph"
        [previewName]="previewName()"
        [error]="errorHandler.showErrorMessageForKey(emotionFg, 'colorHex')" />

      <div class="mt-1 flex items-center justify-end gap-2.5">
        <button
          type="button"
          class="min-h-11 rounded-organic-sm border border-border-subtle bg-elevated px-4 py-2 text-sm font-medium text-primary transition-colors hover:border-accent-primary/50"
          (click)="onCancel()">
          {{ "common.cancel" | transloco }}
        </button>
        <button
          type="submit"
          class="min-h-11 rounded-organic-sm bg-accent-primary px-5 py-2 text-sm font-semibold text-canvas transition-opacity hover:opacity-90 disabled:cursor-not-allowed disabled:opacity-50"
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
  previewName = signal<string>("");

  emotionToEdit = input<IEmotionDto | null>(null);
  initialQuadrant = input<EmotionQuadrant | null>(null);
  emitCloseModal = output<void>();
  emitCloseModalAfterSuccess = output<boolean>();
  saved = output<IEmotionDto>();

  readonly #emotionService = inject(EmotionService);
  readonly #transloco = inject(TranslocoService);
  readonly #destroyRef = inject(DestroyRef);

  emotionFg = this.fb.group({
    name: this.fb.control<string | null>(null, [CustomValidators.notBlank, Validators.maxLength(80)]),
    colorHex: this.fb.control<string | null>(DEFAULT_EMOTION_COLOR_HEX, CustomValidators.hexColor),
    colorGlyph: this.fb.control<IColorGlyphValue>(
      {
        quadrant: null,
        colorHex: DEFAULT_EMOTION_COLOR_HEX,
        glyph: null,
      },
      { nonNullable: true }
    ),
  });

  ngOnInit(): void {
    this.#setupInitialValue();
    this.#setupFormSync();
  }

  onCancel(): void {
    this.emitCloseModal.emit();
  }

  onSubmit(): void {
    if (this.emotionFg.invalid) return this.emotionFg.markAllAsTouched();
    if (this.loading()) return;

    this.loading.set(true);

    const raw = this.emotionFg.getRawValue();
    const colorGlyph = raw.colorGlyph;
    const rawHex = (raw.colorHex ?? colorGlyph.colorHex)?.trim();
    const normalizedColor = rawHex ? rawHex.toUpperCase() : null;

    const payload: IEmotionForm = {
      name: (raw.name ?? "").trim(),
      colorHex: normalizedColor,
      quadrant: colorGlyph.quadrant ?? null,
      glyph: colorGlyph.glyph ?? null,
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
    if (editing) {
      const colorHex = editing.colorHex || DEFAULT_EMOTION_COLOR_HEX;
      this.previewName.set(editing.name);
      this.emotionFg.patchValue(
        {
          name: editing.name,
          colorHex,
          colorGlyph: {
            quadrant: editing.quadrant ?? null,
            colorHex,
            glyph: (editing.glyph as EmotionGlyphName | null) ?? null,
          },
        },
        { emitEvent: false }
      );
      return;
    }

    const presetQuadrant = this.initialQuadrant();
    if (presetQuadrant) {
      const suggested = CALIBRATED_EMOTION_SWATCHES.find((swatch) => swatch.quadrant === presetQuadrant);
      const colorHex = suggested?.colorHex ?? DEFAULT_EMOTION_COLOR_HEX;
      const glyph = suggested?.glyph ?? null;
      this.emotionFg.patchValue(
        {
          colorHex,
          colorGlyph: {
            quadrant: presetQuadrant,
            colorHex,
            glyph,
          },
        },
        { emitEvent: false }
      );
    }
  }

  #setupFormSync(): void {
    this.emotionFg.controls.name.valueChanges.pipe(takeUntilDestroyed(this.#destroyRef)).subscribe((name) => {
      this.previewName.set(name ?? "");
    });

    this.emotionFg.controls.colorGlyph.valueChanges
      .pipe(takeUntilDestroyed(this.#destroyRef))
      .subscribe((colorGlyph) => {
        if (colorGlyph?.colorHex !== undefined) {
          this.emotionFg.controls.colorHex.setValue(colorGlyph.colorHex, { emitEvent: false });
          this.emotionFg.controls.colorHex.updateValueAndValidity({ emitEvent: false });
        }
      });
  }
}
