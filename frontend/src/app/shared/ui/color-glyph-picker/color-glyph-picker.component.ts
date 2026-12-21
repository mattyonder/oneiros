import { NgClass } from "@angular/common";
import { booleanAttribute, Component, computed, forwardRef, input, output, signal } from "@angular/core";
import { ControlValueAccessor, NG_VALUE_ACCESSOR } from "@angular/forms";
import { TranslocoPipe } from "@jsverse/transloco";
import { EmotionGlyphComponent } from "../emotion-glyph/emotion-glyph.component";
import { EmotionGlyphName, EmotionQuadrant, IColorGlyphValue, IColorSwatch } from "../models/domain-ui.types";
import { nextUiId } from "../utils/calendar.util";
import {
  CALIBRATED_EMOTION_SWATCHES,
  EMOTION_GLYPHS,
  EMOTION_QUADRANTS,
  isEmotionGlyphName,
  isValidHexColor,
  normalizeHexColor,
  QUADRANT_META,
} from "../utils/emotion-palette.util";

const DEFAULT_COLOR_HEX = "#64748B";

@Component({
  selector: "oneiros-color-glyph-picker",
  standalone: true,
  imports: [NgClass, TranslocoPipe, EmotionGlyphComponent],
  providers: [
    {
      provide: NG_VALUE_ACCESSOR,
      useExisting: forwardRef(() => ColorGlyphPickerComponent),
      multi: true,
    },
  ],
  template: `
    <div class="flex flex-col gap-4 font-sans">
      <div class="flex flex-col gap-2">
        <span class="text-sm font-medium text-primary" [id]="quadrantLabelId()">
          {{ "domain.emotions.colorGlyph.quadrantLabel" | transloco }}
        </span>
        <div class="flex flex-wrap gap-2" role="group" [attr.aria-labelledby]="quadrantLabelId()">
          <button
            type="button"
            class="inline-flex min-h-11 items-center rounded-organic-pill border px-3 text-xs font-medium transition-colors disabled:cursor-not-allowed disabled:opacity-60"
            [disabled]="isDisabled()"
            [attr.aria-pressed]="value().quadrant === null"
            [ngClass]="{
              'border-accent-primary bg-accent-primary/20 text-primary': value().quadrant === null,
              'border-border-subtle bg-surface text-secondary hover:text-primary': value().quadrant !== null,
            }"
            (click)="selectQuadrant(null)">
            {{ "domain.emotions.colorGlyph.noQuadrant" | transloco }}
          </button>

          @for (quadrant of quadrants; track quadrant) {
            @let meta = quadrantMeta[quadrant];
            <button
              type="button"
              class="inline-flex min-h-11 items-center gap-1.5 rounded-organic-pill border px-3 text-xs font-medium transition-colors disabled:cursor-not-allowed disabled:opacity-60"
              [disabled]="isDisabled()"
              [attr.aria-pressed]="value().quadrant === quadrant"
              [ngClass]="{
                'border-accent-primary bg-accent-primary/20 text-primary': value().quadrant === quadrant,
                'border-border-subtle bg-surface text-secondary hover:text-primary': value().quadrant !== quadrant,
              }"
              (click)="selectQuadrant(quadrant)">
              <span [ngClass]="meta.accentTextClass">
                <oneiros-emotion-glyph [glyph]="meta.defaultGlyph" size="sm" />
              </span>
              <span>{{ "domain.emotions.quadrants." + quadrant + ".title" | transloco }}</span>
            </button>
          }
        </div>
      </div>

      <div class="flex flex-col gap-2">
        <span class="text-sm font-medium text-primary" [id]="colorLabelId()">
          {{ "domain.emotions.colorGlyph.colorLabel" | transloco }}
        </span>

        <div class="flex flex-wrap items-center gap-2" role="group" [attr.aria-labelledby]="colorLabelId()">
          @for (swatch of swatches; track swatch.colorHex) {
            <button
              type="button"
              class="flex min-h-11 min-w-11 items-center justify-center rounded-organic-sm border bg-surface transition-colors disabled:cursor-not-allowed disabled:opacity-60"
              [disabled]="isDisabled()"
              [attr.aria-pressed]="value().colorHex === swatch.colorHex"
              [attr.aria-label]="swatch.colorHex + ' ' + ('domain.emotions.glyphs.' + swatch.glyph | transloco)"
              [ngClass]="{
                'border-accent-primary ring-2 ring-accent-primary/40': value().colorHex === swatch.colorHex,
                'border-border-subtle hover:bg-elevated': value().colorHex !== swatch.colorHex,
              }"
              (click)="selectSwatch(swatch)">
              <span
                class="flex h-6 w-6 items-center justify-center rounded-full text-canvas"
                [ngClass]="swatch.tokenClass">
                <oneiros-emotion-glyph [glyph]="swatch.glyph" size="sm" />
              </span>
            </button>
          }
        </div>

        <div class="flex items-center gap-2.5">
          <input
            type="color"
            class="h-11 w-11 shrink-0 cursor-pointer rounded-organic-sm border border-border-subtle bg-surface p-1 disabled:cursor-not-allowed disabled:opacity-60"
            [disabled]="isDisabled() || readonly()"
            [value]="validPreviewColor()"
            [attr.aria-label]="'domain.emotions.colorGlyph.colorLabel' | transloco"
            (input)="onColorPickerInput($event)" />

          <div class="flex flex-1 flex-col gap-1">
            <label class="sr-only" [attr.for]="hexInputId()">
              {{ "domain.emotions.colorGlyph.customHexLabel" | transloco }}
            </label>
            <input
              type="text"
              maxlength="7"
              class="min-h-11 w-full rounded-organic-sm border bg-surface px-3.5 text-sm font-mono uppercase text-primary placeholder:text-secondary/70 focus:outline-none disabled:cursor-not-allowed disabled:opacity-60"
              [id]="hexInputId()"
              [value]="hexDraft()"
              [disabled]="isDisabled()"
              [readOnly]="readonly()"
              [attr.aria-invalid]="hexInvalid() || !!error()"
              [ngClass]="{
                'border-status-error': hexInvalid() || !!error(),
                'border-border-subtle focus:border-accent-primary': !hexInvalid() && !error(),
              }"
              placeholder="#67C9B1"
              (input)="onHexInput($event)"
              (blur)="onBlur()" />
          </div>
        </div>

        @if (hexInvalid()) {
          <span class="text-xs text-status-error" role="alert">
            {{ "domain.emotions.colorGlyph.invalidHex" | transloco }}
          </span>
        }
      </div>

      <div class="flex flex-col gap-2">
        <span class="text-sm font-medium text-primary" [id]="glyphLabelId()">
          {{ "domain.emotions.colorGlyph.glyphLabel" | transloco }}
        </span>

        <div class="grid grid-cols-3 gap-2 sm:grid-cols-5" role="group" [attr.aria-labelledby]="glyphLabelId()">
          @for (glyph of glyphs; track glyph) {
            <button
              type="button"
              class="flex min-h-11 items-center justify-center gap-1.5 rounded-organic-sm border px-2.5 text-xs font-medium transition-colors disabled:cursor-not-allowed disabled:opacity-60"
              [disabled]="isDisabled()"
              [attr.aria-pressed]="value().glyph === glyph"
              [ngClass]="{
                'border-accent-primary bg-accent-primary/20 text-primary': value().glyph === glyph,
                'border-border-subtle bg-surface text-secondary hover:text-primary': value().glyph !== glyph,
              }"
              (click)="selectGlyph(glyph)">
              <oneiros-emotion-glyph [glyph]="glyph" size="md" />
              <span class="truncate">{{ "domain.emotions.glyphs." + glyph | transloco }}</span>
            </button>
          }

          <button
            type="button"
            class="flex min-h-11 items-center justify-center rounded-organic-sm border px-2.5 text-xs font-medium transition-colors disabled:cursor-not-allowed disabled:opacity-60"
            [disabled]="isDisabled()"
            [attr.aria-pressed]="value().glyph === null"
            [ngClass]="{
              'border-accent-primary bg-accent-primary/20 text-primary': value().glyph === null,
              'border-border-subtle bg-surface text-secondary hover:text-primary': value().glyph !== null,
            }"
            (click)="selectGlyph(null)">
            {{ "domain.emotions.colorGlyph.noGlyph" | transloco }}
          </button>
        </div>
      </div>

      <div class="flex flex-col gap-1.5 rounded-organic-md border border-border-subtle bg-elevated p-3">
        <span class="text-xs font-medium text-secondary">
          {{ "domain.emotions.colorGlyph.previewLabel" | transloco }}
        </span>
        <div class="flex items-center">
          <span
            class="inline-flex min-h-11 items-center gap-2 rounded-organic-pill border bg-surface px-3.5 py-2 text-sm font-medium text-primary"
            [style.border-color]="validPreviewColor()">
            <span [style.color]="validPreviewColor()">
              <oneiros-emotion-glyph [glyph]="value().glyph" size="md" />
            </span>
            <span>{{ previewName() || ("domain.emotions.colorGlyph.previewFallback" | transloco) }}</span>
          </span>
        </div>
      </div>

      @if (error(); as errorText) {
        <span class="text-xs text-status-error" role="alert">{{ errorText }}</span>
      }
    </div>
  `,
  host: {
    class: "block w-full",
  },
})
export class ColorGlyphPickerComponent implements ControlValueAccessor {
  readonly quadrants = EMOTION_QUADRANTS;
  readonly quadrantMeta = QUADRANT_META;
  readonly swatches = CALIBRATED_EMOTION_SWATCHES;
  readonly glyphs = EMOTION_GLYPHS;

  inputId = input<string>(nextUiId("color-glyph-picker"));
  previewName = input<string>("");
  error = input<string | null>(null);
  readonly = input<boolean, unknown>(false, { transform: booleanAttribute });
  disabled = input<boolean, unknown>(false, { transform: booleanAttribute });

  valueChange = output<IColorGlyphValue>();

  #value = signal<IColorGlyphValue>({
    quadrant: null,
    colorHex: DEFAULT_COLOR_HEX,
    glyph: null,
  });
  value = this.#value.asReadonly();

  hexDraft = signal<string>(DEFAULT_COLOR_HEX);
  hexInvalid = computed<boolean>(() => !isValidHexColor(this.hexDraft()));
  validPreviewColor = computed<string>(() =>
    isValidHexColor(this.#value().colorHex) ? this.#value().colorHex : DEFAULT_COLOR_HEX
  );

  #cvaDisabled = signal<boolean>(false);
  isDisabled = computed<boolean>(() => this.disabled() || this.#cvaDisabled());

  quadrantLabelId = computed<string>(() => `${this.inputId()}-quadrant`);
  colorLabelId = computed<string>(() => `${this.inputId()}-color`);
  glyphLabelId = computed<string>(() => `${this.inputId()}-glyph`);
  hexInputId = computed<string>(() => `${this.inputId()}-hex`);

  #onChange: (value: IColorGlyphValue) => void = () => {};
  #onTouched: () => void = () => {};

  writeValue(value: IColorGlyphValue | null): void {
    const colorHex =
      value?.colorHex && isValidHexColor(value.colorHex) ? normalizeHexColor(value.colorHex) : DEFAULT_COLOR_HEX;
    const glyph = value?.glyph && isEmotionGlyphName(value.glyph) ? value.glyph : null;
    const next: IColorGlyphValue = {
      quadrant: value?.quadrant ?? null,
      colorHex,
      glyph,
    };

    this.#value.set(next);
    this.hexDraft.set(colorHex);
  }

  registerOnChange(fn: (value: IColorGlyphValue) => void): void {
    this.#onChange = fn;
  }

  registerOnTouched(fn: () => void): void {
    this.#onTouched = fn;
  }

  setDisabledState(isDisabled: boolean): void {
    this.#cvaDisabled.set(isDisabled);
  }

  selectQuadrant(quadrant: EmotionQuadrant | null): void {
    if (this.isDisabled() || this.readonly()) return;

    if (!quadrant) {
      this.#commit({ ...this.#value(), quadrant: null });
      return;
    }

    const meta = QUADRANT_META[quadrant];
    this.hexDraft.set(meta.defaultColorHex);
    this.#commit({
      quadrant,
      colorHex: meta.defaultColorHex,
      glyph: meta.defaultGlyph,
    });
  }

  selectSwatch(swatch: IColorSwatch): void {
    if (this.isDisabled() || this.readonly()) return;

    this.hexDraft.set(swatch.colorHex);
    this.#commit({
      quadrant: this.#value().quadrant ?? swatch.quadrant,
      colorHex: swatch.colorHex,
      glyph: this.#value().glyph ?? swatch.glyph,
    });
  }

  onColorPickerInput(event: Event): void {
    if (this.isDisabled() || this.readonly()) return;

    const hex = normalizeHexColor((event.target as HTMLInputElement).value);
    this.hexDraft.set(hex);
    if (isValidHexColor(hex)) {
      this.#commit({ ...this.#value(), colorHex: hex });
    }
  }

  onHexInput(event: Event): void {
    if (this.isDisabled() || this.readonly()) return;

    const raw = (event.target as HTMLInputElement).value;
    this.hexDraft.set(raw);
    if (isValidHexColor(raw)) {
      this.#commit({ ...this.#value(), colorHex: normalizeHexColor(raw) });
    }
  }

  selectGlyph(glyph: EmotionGlyphName | null): void {
    if (this.isDisabled() || this.readonly()) return;

    this.#commit({ ...this.#value(), glyph });
  }

  onBlur(): void {
    this.#onTouched();
  }

  #commit(next: IColorGlyphValue): void {
    this.#value.set(next);
    this.#onChange(next);
    this.#onTouched();
    this.valueChange.emit(next);
  }
}
