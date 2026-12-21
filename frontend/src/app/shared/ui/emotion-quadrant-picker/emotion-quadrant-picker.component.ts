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
import { EmotionGlyphComponent } from "../emotion-glyph/emotion-glyph.component";
import { EmotionQuadrant, IEmotionItem } from "../models/domain-ui.types";
import { nextUiId } from "../utils/calendar.util";
import { EMOTION_QUADRANTS, QUADRANT_META } from "../utils/emotion-palette.util";

type ActiveRegion = EmotionQuadrant | "UNCATEGORIZED" | null;

@Component({
  selector: "oneiros-emotion-quadrant-picker",
  standalone: true,
  imports: [NgClass, TranslocoPipe, EmotionGlyphComponent],
  providers: [
    {
      provide: NG_VALUE_ACCESSOR,
      useExisting: forwardRef(() => EmotionQuadrantPickerComponent),
      multi: true,
    },
  ],
  template: `
    <div class="flex flex-col gap-3 font-sans">
      <div class="flex flex-wrap items-baseline justify-between gap-2">
        <div class="flex flex-col gap-0.5">
          <span class="text-sm font-medium text-primary" [id]="labelId()">
            {{ label() || ("domain.emotions.picker.title" | transloco) }}
            @if (required()) {
              <span class="text-status-error" aria-hidden="true">*</span>
            }
          </span>
          <span class="text-xs text-secondary">
            {{ hint() || ("domain.emotions.picker.subtitle" | transloco) }}
          </span>
        </div>

        @if (selectedIds().length > 0) {
          <span class="rounded-organic-pill bg-elevated px-2.5 py-1 text-xs font-medium text-primary">
            {{ "domain.emotions.picker.selectedCount" | transloco: { count: selectedIds().length } }}
          </span>
        }
      </div>

      @if (selectedEmotions().length > 0) {
        <div class="flex flex-wrap gap-1.5" aria-live="polite">
          @for (emotion of selectedEmotions(); track emotion.id) {
            <span
              class="inline-flex min-h-11 items-center gap-1.5 rounded-organic-pill border border-border-subtle bg-elevated pl-3 pr-1 text-xs font-medium text-primary">
              <span [style.color]="emotion.colorHex">
                <oneiros-emotion-glyph [glyph]="emotion.glyph" size="sm" />
              </span>
              <span>{{ emotion.name }}</span>
              @if (!isDisabled() && !readonly()) {
                <button
                  type="button"
                  class="inline-flex min-h-11 min-w-11 items-center justify-center rounded-full text-secondary transition-colors hover:text-primary"
                  [attr.aria-label]="'ui.removeItem' | transloco: { label: emotion.name }"
                  (click)="toggleEmotion(emotion.id)">
                  <svg class="h-3.5 w-3.5" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2">
                    <path d="M18 6 6 18M6 6l12 12" stroke-linecap="round" />
                  </svg>
                </button>
              }
            </span>
          }
        </div>
      }

      <div
        role="group"
        class="grid grid-cols-1 gap-2.5 sm:grid-cols-2"
        [attr.aria-labelledby]="labelId()"
        [attr.aria-invalid]="!!error()"
        [attr.aria-describedby]="describedBy()"
        (keydown)="onQuadrantGridKeydown($event)">
        @for (quadrant of quadrants; track quadrant; let idx = $index) {
          @let meta = quadrantMeta[quadrant];
          @let count = countForQuadrant(quadrant);
          @let selectedInQuadrant = selectedCountForQuadrant(quadrant);
          <button
            #quadrantBtn
            type="button"
            class="flex min-h-24 flex-col justify-between gap-2 rounded-organic-md border bg-surface p-3.5 text-left transition-colors disabled:cursor-not-allowed disabled:opacity-60"
            [disabled]="isDisabled()"
            [attr.aria-expanded]="activeRegion() === quadrant"
            [attr.aria-controls]="activeRegion() === quadrant ? panelId() : null"
            [ngClass]="quadrantCardClasses(quadrant)"
            (click)="toggleRegion(quadrant)">
            <div class="flex items-start justify-between gap-2">
              <div class="flex items-center gap-1.5" [ngClass]="meta.accentTextClass">
                <oneiros-emotion-glyph [glyph]="meta.glyphs[0]" size="md" />
                <oneiros-emotion-glyph [glyph]="meta.glyphs[1]" size="md" />
              </div>

              <span class="rounded-organic-pill bg-elevated px-2 py-0.5 text-[11px] font-medium text-secondary">
                @if (selectedInQuadrant > 0) {
                  {{ selectedInQuadrant }}/{{ count }}
                } @else {
                  {{ count }}
                }
              </span>
            </div>

            <div class="flex flex-col gap-0.5">
              <span class="text-sm font-semibold text-primary">
                {{ "domain.emotions.quadrants." + quadrant + ".title" | transloco }}
              </span>
              <span class="text-xs text-secondary">
                {{ "domain.emotions.quadrants." + quadrant + ".description" | transloco }}
              </span>
            </div>
          </button>
        }
      </div>

      @if (uncategorizedEmotions().length > 0) {
        <div class="flex flex-wrap items-center gap-2">
          <button
            type="button"
            class="inline-flex min-h-11 items-center gap-2 rounded-organic-pill border px-3.5 text-xs font-medium transition-colors disabled:cursor-not-allowed disabled:opacity-60"
            [disabled]="isDisabled()"
            [attr.aria-expanded]="activeRegion() === 'UNCATEGORIZED'"
            [ngClass]="{
              'border-accent-primary bg-accent-primary/15 text-primary': activeRegion() === 'UNCATEGORIZED',
              'border-border-subtle bg-surface text-secondary hover:text-primary': activeRegion() !== 'UNCATEGORIZED',
            }"
            (click)="toggleRegion('UNCATEGORIZED')">
            <oneiros-emotion-glyph [glyph]="null" size="sm" />
            <span>{{ "domain.emotions.picker.uncategorized" | transloco }}</span>
            <span class="rounded-full bg-elevated px-1.5 py-0.5 text-[11px]">
              {{ uncategorizedEmotions().length }}
            </span>
          </button>
        </div>
      }

      @if (activeRegion(); as region) {
        <div
          [id]="panelId()"
          class="flex flex-col gap-3 rounded-organic-md border border-border-subtle bg-elevated p-3.5">
          <div class="flex flex-wrap items-center justify-between gap-2">
            <span class="text-xs font-semibold uppercase tracking-wide text-secondary">
              @if (region === "UNCATEGORIZED") {
                {{ "domain.emotions.picker.uncategorized" | transloco }}
              } @else {
                {{ "domain.emotions.quadrants." + region + ".title" | transloco }}
              }
            </span>

            <div class="flex flex-wrap items-center gap-1.5">
              @if (allowQuickCreate() && !isDisabled() && !readonly() && region !== "UNCATEGORIZED") {
                <button
                  type="button"
                  class="inline-flex min-h-11 items-center gap-1.5 rounded-organic-sm border border-border-subtle bg-surface px-3 text-xs font-medium text-accent-primary transition-colors hover:bg-canvas/40"
                  (click)="quickCreate.emit(region)">
                  <span>+ {{ "domain.emotions.picker.quickCreate" | transloco }}</span>
                </button>
              }
              @if (allowImportPresets() && !isDisabled() && !readonly() && visibleEmotions().length === 0) {
                <button
                  type="button"
                  class="inline-flex min-h-11 items-center gap-1.5 rounded-organic-sm bg-accent-primary px-3 text-xs font-medium text-canvas transition-colors"
                  (click)="importPresets.emit()">
                  {{ "domain.emotions.picker.importPresets" | transloco }}
                </button>
              }
            </div>
          </div>

          @if (visibleEmotions().length > 0) {
            <div class="flex flex-wrap gap-2" role="listbox" [attr.aria-multiselectable]="multiple()">
              @for (emotion of visibleEmotions(); track emotion.id) {
                @let selected = isSelected(emotion.id);
                <button
                  type="button"
                  role="option"
                  class="inline-flex min-h-11 items-center gap-2 rounded-organic-pill border px-3.5 py-2 text-sm font-medium transition-colors disabled:cursor-not-allowed disabled:opacity-60"
                  [disabled]="isDisabled()"
                  [attr.aria-selected]="selected"
                  [ngClass]="{
                    'border-accent-primary bg-accent-primary/20 text-primary': selected,
                    'border-border-subtle bg-surface text-primary hover:bg-canvas/40': !selected,
                  }"
                  (click)="toggleEmotion(emotion.id)">
                  <span [style.color]="emotion.colorHex">
                    <oneiros-emotion-glyph [glyph]="emotion.glyph" size="md" />
                  </span>
                  <span>{{ emotion.name }}</span>
                  @if (selected) {
                    <svg
                      class="h-3.5 w-3.5 text-accent-primary"
                      viewBox="0 0 24 24"
                      fill="none"
                      stroke="currentColor"
                      stroke-width="2.5"
                      aria-hidden="true">
                      <path d="M5 13l4 4L19 7" stroke-linecap="round" stroke-linejoin="round" />
                    </svg>
                  }
                </button>
              }
            </div>
          } @else {
            <p class="text-sm text-secondary">{{ "domain.emotions.picker.emptyQuadrant" | transloco }}</p>
          }
        </div>
      }

      @if (error(); as errorText) {
        <span class="text-xs text-status-error" role="alert" [id]="errorId()">{{ errorText }}</span>
      }
    </div>
  `,
  host: {
    class: "block w-full",
  },
})
export class EmotionQuadrantPickerComponent implements ControlValueAccessor {
  readonly quadrants = EMOTION_QUADRANTS;
  readonly quadrantMeta = QUADRANT_META;

  inputId = input<string>(nextUiId("emotion-quadrant-picker"));
  label = input<string | null>(null);
  hint = input<string | null>(null);
  error = input<string | null>(null);
  emotions = input<readonly IEmotionItem[]>([]);
  multiple = input<boolean, unknown>(true, { transform: booleanAttribute });
  allowQuickCreate = input<boolean, unknown>(false, { transform: booleanAttribute });
  allowImportPresets = input<boolean, unknown>(false, { transform: booleanAttribute });
  required = input<boolean, unknown>(false, { transform: booleanAttribute });
  readonly = input<boolean, unknown>(false, { transform: booleanAttribute });
  disabled = input<boolean, unknown>(false, { transform: booleanAttribute });

  selectionChange = output<string[]>();
  quickCreate = output<EmotionQuadrant>();
  importPresets = output<void>();

  quadrantButtons = viewChildren<ElementRef<HTMLButtonElement>>("quadrantBtn");

  #selectedIds = signal<string[]>([]);
  selectedIds = this.#selectedIds.asReadonly();

  activeRegion = signal<ActiveRegion>(null);

  #cvaDisabled = signal<boolean>(false);
  isDisabled = computed<boolean>(() => this.disabled() || this.#cvaDisabled());

  selectedEmotions = computed<IEmotionItem[]>(() => {
    const selectedSet = new Set(this.#selectedIds());

    return this.emotions().filter((emotion) => selectedSet.has(emotion.id));
  });

  uncategorizedEmotions = computed<IEmotionItem[]>(() => this.emotions().filter((emotion) => !emotion.quadrant));

  visibleEmotions = computed<IEmotionItem[]>(() => {
    const region = this.activeRegion();
    if (!region) return [];
    if (region === "UNCATEGORIZED") return this.uncategorizedEmotions();

    return this.emotions().filter((emotion) => emotion.quadrant === region);
  });

  labelId = computed<string>(() => `${this.inputId()}-label`);
  panelId = computed<string>(() => `${this.inputId()}-panel`);
  errorId = computed<string>(() => `${this.inputId()}-error`);
  describedBy = computed<string | null>(() => (this.error() ? this.errorId() : null));

  #onChange: (value: string[] | string | null) => void = () => {};
  #onTouched: () => void = () => {};

  writeValue(value: string[] | string | null): void {
    if (Array.isArray(value)) {
      this.#selectedIds.set([...value]);
      return;
    }

    if (typeof value === "string" && value.length > 0) {
      this.#selectedIds.set([value]);
      return;
    }

    this.#selectedIds.set([]);
  }

  registerOnChange(fn: (value: string[] | string | null) => void): void {
    this.#onChange = fn;
  }

  registerOnTouched(fn: () => void): void {
    this.#onTouched = fn;
  }

  setDisabledState(isDisabled: boolean): void {
    this.#cvaDisabled.set(isDisabled);
  }

  quadrantCardClasses(quadrant: EmotionQuadrant): Record<string, boolean> {
    const isActive = this.activeRegion() === quadrant;
    const meta = this.quadrantMeta[quadrant];

    return {
      [meta.accentBorderClass]: isActive,
      [meta.accentBgClass]: isActive,
      "border-border-subtle hover:bg-elevated": !isActive && !this.error(),
      "border-status-error": !isActive && Boolean(this.error()),
    };
  }

  toggleRegion(region: Exclude<ActiveRegion, null>): void {
    if (this.isDisabled()) return;

    this.activeRegion.update((current) => (current === region ? null : region));
  }

  isSelected(emotionId: string): boolean {
    return this.#selectedIds().includes(emotionId);
  }

  toggleEmotion(emotionId: string): void {
    if (this.isDisabled() || this.readonly()) return;

    const current = this.#selectedIds();
    let next: string[];

    if (this.multiple()) {
      next = current.includes(emotionId) ? current.filter((id) => id !== emotionId) : [...current, emotionId];
    } else {
      next = current.includes(emotionId) ? [] : [emotionId];
    }

    this.#selectedIds.set(next);
    this.#onChange(this.multiple() ? next : (next[0] ?? null));
    this.#onTouched();
    this.selectionChange.emit(next);
  }

  countForQuadrant(quadrant: EmotionQuadrant): number {
    return this.emotions().filter((emotion) => emotion.quadrant === quadrant).length;
  }

  selectedCountForQuadrant(quadrant: EmotionQuadrant): number {
    const selectedSet = new Set(this.#selectedIds());

    return this.emotions().filter((emotion) => emotion.quadrant === quadrant && selectedSet.has(emotion.id)).length;
  }

  onQuadrantGridKeydown(event: KeyboardEvent): void {
    const buttons = this.quadrantButtons();
    const target = event.target as HTMLElement | null;
    const currentIdx = buttons.findIndex((ref) => ref.nativeElement === target);
    if (currentIdx < 0) return;

    let nextIdx = -1;
    if (event.key === "ArrowRight") nextIdx = (currentIdx + 1) % buttons.length;
    else if (event.key === "ArrowLeft") nextIdx = (currentIdx - 1 + buttons.length) % buttons.length;
    else if (event.key === "ArrowDown") nextIdx = (currentIdx + 2) % buttons.length;
    else if (event.key === "ArrowUp") nextIdx = (currentIdx - 2 + buttons.length) % buttons.length;
    else if (event.key === "Enter" || event.key === " ") {
      event.preventDefault();
      this.toggleRegion(this.quadrants[currentIdx]);
      return;
    }

    if (nextIdx >= 0) {
      event.preventDefault();
      buttons[nextIdx]?.nativeElement.focus();
    }
  }
}
