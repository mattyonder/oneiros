import { NgClass } from "@angular/common";
import { Component, DestroyRef, inject, signal } from "@angular/core";
import { takeUntilDestroyed } from "@angular/core/rxjs-interop";
import { TranslocoPipe } from "@jsverse/transloco";
import { finalize } from "rxjs";
import { LanguageService } from "../../../core/i18n/language.service";
import { SupportedLanguage } from "../../../core/i18n/supported-language.type";

interface ILanguageOption {
  code: SupportedLanguage;
  shortKey: string;
  labelKey: string;
}

@Component({
  selector: "oneiros-language-selector",
  standalone: true,
  imports: [NgClass, TranslocoPipe],
  template: `
    <div class="flex flex-col items-end gap-1">
      <div
        class="inline-flex items-center rounded-organic-sm border border-border-subtle bg-elevated/80 p-0.5"
        role="group"
        [attr.aria-label]="'language.ariaLabel' | transloco">
        @for (option of languageOptions; track option.code) {
          <button
            type="button"
            class="min-h-11 min-w-11 rounded-organic-sm px-3 py-1.5 text-xs font-medium transition-colors disabled:cursor-not-allowed disabled:opacity-50"
            [ngClass]="{
              'bg-accent-primary text-canvas font-semibold': currentLanguage() === option.code,
              'text-secondary hover:bg-surface hover:text-primary': currentLanguage() !== option.code,
            }"
            [disabled]="loading()"
            [attr.aria-pressed]="currentLanguage() === option.code"
            [attr.title]="option.labelKey | transloco"
            (click)="onSelectLanguage(option.code)">
            {{ option.shortKey | transloco }}
          </button>
        }
      </div>

      @if (syncError()) {
        <span class="text-xs text-status-warning" role="alert">
          {{ "language.syncError" | transloco }}
        </span>
      }
    </div>
  `,
  host: {
    class: "block",
  },
})
export class LanguageSelectorComponent {
  readonly languageOptions: readonly ILanguageOption[] = [
    { code: "pt-BR", shortKey: "language.shortPt", labelKey: "language.ptBR" },
    { code: "en-US", shortKey: "language.shortEn", labelKey: "language.enUS" },
  ];

  loading = signal<boolean>(false);
  syncError = signal<boolean>(false);

  readonly #languageService = inject(LanguageService);
  readonly #destroyRef = inject(DestroyRef);

  currentLanguage = this.#languageService.currentLanguage;

  onSelectLanguage(language: SupportedLanguage): void {
    if (this.loading() || this.currentLanguage() === language) return;

    this.loading.set(true);
    this.syncError.set(false);

    this.#languageService
      .changeLanguage$(language)
      .pipe(
        finalize(() => this.loading.set(false)),
        takeUntilDestroyed(this.#destroyRef)
      )
      .subscribe({
        next: () => this.syncError.set(false),
        error: () => this.syncError.set(true),
      });
  }
}
