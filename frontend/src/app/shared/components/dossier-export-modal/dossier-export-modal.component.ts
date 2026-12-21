import { NgClass } from "@angular/common";
import { Component, computed, DestroyRef, effect, inject, input, model, output, signal } from "@angular/core";
import { takeUntilDestroyed, toSignal } from "@angular/core/rxjs-interop";
import { ReactiveFormsModule } from "@angular/forms";
import { TranslocoPipe, TranslocoService } from "@jsverse/transloco";
import { finalize } from "rxjs";
import { ExportService } from "../../../core/export/export.service";
import { EntryType } from "../../../features/entries/models/entry-dto";
import { BaseComponent } from "../../base.component";
import { DateRangePickerComponent } from "../../ui/date-range-picker/date-range-picker.component";
import { IDateRangeValue, ISegmentedOption } from "../../ui/models/ui-input.types";
import { SegmentedControlComponent } from "../../ui/segmented-control/segmented-control.component";
import { ToggleSwitchComponent } from "../../ui/toggle-switch/toggle-switch.component";
import { ModalContentComponent } from "../modal-content/modal-content.component";

type DossierEntryTypeOption = "ALL" | EntryType;
type PeriodPreset = "30d" | "90d" | "all";

function formatLocalIsoDate(date: Date): string {
  const year = date.getFullYear();
  const month = String(date.getMonth() + 1).padStart(2, "0");
  const day = String(date.getDate()).padStart(2, "0");
  return `${year}-${month}-${day}`;
}

function buildRecentRange(days: number): IDateRangeValue {
  const end = new Date();
  const start = new Date(end.getFullYear(), end.getMonth(), end.getDate() - (days - 1));
  return {
    start: formatLocalIsoDate(start),
    end: formatLocalIsoDate(end),
  };
}

@Component({
  selector: "oneiros-dossier-export-modal",
  standalone: true,
  imports: [
    NgClass,
    ReactiveFormsModule,
    TranslocoPipe,
    ModalContentComponent,
    DateRangePickerComponent,
    SegmentedControlComponent,
    ToggleSwitchComponent,
  ],
  template: `
    <oneiros-modal-content
      [title]="'export.dossier.modalTitle' | transloco"
      widthClass="max-w-xl"
      [(open)]="open"
      (closedModal)="onClose()">
      <form
        class="flex flex-col gap-5"
        data-testid="dossier-export-form"
        [formGroup]="dossierFg"
        (ngSubmit)="onGeneratePdf()">
        <p class="text-sm text-secondary">
          {{ "export.dossier.modalDescription" | transloco }}
        </p>

        <div class="flex flex-col gap-2.5">
          <span class="text-xs font-medium text-secondary">
            {{ "export.dossier.quickPeriod" | transloco }}
          </span>

          <div class="flex flex-wrap gap-2">
            <button
              type="button"
              data-testid="dossier-preset-30"
              class="min-h-11 rounded-organic-sm border px-3.5 py-2 text-xs font-medium transition-colors"
              [ngClass]="{
                'border-accent-primary bg-accent-primary/15 text-primary': activePreset() === '30d',
                'border-border-subtle bg-elevated/60 text-secondary hover:bg-elevated hover:text-primary':
                  activePreset() !== '30d',
              }"
              (click)="onSelectPreset('30d')">
              {{ "export.dossier.last30Days" | transloco }}
            </button>

            <button
              type="button"
              data-testid="dossier-preset-90"
              class="min-h-11 rounded-organic-sm border px-3.5 py-2 text-xs font-medium transition-colors"
              [ngClass]="{
                'border-accent-primary bg-accent-primary/15 text-primary': activePreset() === '90d',
                'border-border-subtle bg-elevated/60 text-secondary hover:bg-elevated hover:text-primary':
                  activePreset() !== '90d',
              }"
              (click)="onSelectPreset('90d')">
              {{ "export.dossier.last90Days" | transloco }}
            </button>

            <button
              type="button"
              data-testid="dossier-preset-all"
              class="min-h-11 rounded-organic-sm border px-3.5 py-2 text-xs font-medium transition-colors"
              [ngClass]="{
                'border-accent-primary bg-accent-primary/15 text-primary': activePreset() === 'all',
                'border-border-subtle bg-elevated/60 text-secondary hover:bg-elevated hover:text-primary':
                  activePreset() !== 'all',
              }"
              (click)="onSelectPreset('all')">
              {{ "export.dossier.allTime" | transloco }}
            </button>
          </div>

          <oneiros-date-range-picker
            inputId="dossier-date-range"
            data-testid="dossier-date-range"
            formControlName="dateRange"
            [label]="'export.dossier.periodLabel' | transloco"
            [hint]="'export.dossier.periodHint' | transloco"
            (valueChange)="onManualRangeChange()" />
        </div>

        <div class="flex flex-col gap-1.5">
          <span class="text-sm font-medium text-primary">
            {{ "export.dossier.entryTypeLabel" | transloco }}
          </span>
          <oneiros-segmented-control
            data-testid="dossier-entry-type-control"
            [options]="entryTypeOptions()"
            [value]="selectedEntryType()"
            [ariaLabel]="'export.dossier.entryTypeLabel' | transloco"
            (valueChange)="onSelectEntryType($event)" />
        </div>

        <div class="flex flex-col gap-3 rounded-organic-md border border-border-subtle bg-elevated/50 p-4">
          <oneiros-toggle-switch
            inputId="dossier-include-associations"
            data-testid="dossier-include-associations"
            formControlName="includeFreeAssociations"
            [label]="'export.dossier.includeAssociationsLabel' | transloco"
            [description]="'export.dossier.includeAssociationsHint' | transloco" />

          <div class="border-t border-border-subtle/70 pt-3">
            <oneiros-toggle-switch
              inputId="dossier-include-drafts"
              data-testid="dossier-include-drafts"
              formControlName="includeDrafts"
              [label]="'export.dossier.includeDraftsLabel' | transloco"
              [description]="'export.dossier.includeDraftsHint' | transloco" />
          </div>
        </div>

        <div
          data-testid="dossier-neutrality-note"
          class="rounded-organic-md border border-accent-primary/35 bg-surface px-4 py-3 text-xs leading-relaxed text-secondary">
          {{ "export.dossier.neutralityNote" | transloco }}
        </div>

        @if (errorMessage(); as error) {
          <p
            data-testid="dossier-error-message"
            role="alert"
            class="rounded-organic-sm border border-status-error/50 bg-status-error-bg px-3.5 py-2.5 text-xs text-status-error">
            {{ error }}
          </p>
        }

        <div class="flex flex-col-reverse gap-2.5 border-t border-border-subtle/70 pt-4 sm:flex-row sm:justify-end">
          <button
            type="button"
            class="min-h-11 rounded-organic-md border border-border-subtle bg-elevated px-4 py-2.5 text-sm font-medium text-primary transition-colors hover:border-accent-primary/50"
            [disabled]="exporting()"
            (click)="onClose()">
            {{ "common.cancel" | transloco }}
          </button>

          <button
            type="submit"
            data-testid="dossier-submit-button"
            class="min-h-11 rounded-organic-md bg-accent-primary px-5 py-2.5 text-sm font-semibold text-canvas transition-opacity hover:opacity-90 disabled:cursor-not-allowed disabled:opacity-50"
            [disabled]="exporting() || hasInvalidDateRange()">
            {{ (exporting() ? "export.exporting" : "export.dossier.generateAction") | transloco }}
          </button>
        </div>
      </form>
    </oneiros-modal-content>
  `,
  host: {
    class: "contents",
  },
})
export class DossierExportModalComponent extends BaseComponent {
  open = model<boolean>(false);
  initialDateRange = input<IDateRangeValue | null>({ start: null, end: null });
  initialEntryType = input<EntryType | null>(null);

  exported = output<string>();

  exporting = signal<boolean>(false);
  errorMessage = signal<string | null>(null);
  activePreset = signal<PeriodPreset | null>("all");
  selectedEntryType = signal<DossierEntryTypeOption>("ALL");

  readonly #exportService = inject(ExportService);
  readonly #transloco = inject(TranslocoService);
  readonly #destroyRef = inject(DestroyRef);

  #activeLang = toSignal(this.#transloco.langChanges$, {
    initialValue: this.#transloco.getActiveLang() || "pt-BR",
  });

  entryTypeOptions = computed<ISegmentedOption<DossierEntryTypeOption>[]>(() => {
    this.#activeLang();

    return [
      { value: "ALL", label: this.#transloco.translate("entry.allTypes") },
      { value: "DREAM", label: this.#transloco.translate("entry.dream") },
      { value: "REFLECTION", label: this.#transloco.translate("entry.reflection") },
    ];
  });

  dossierFg = this.fb.group({
    dateRange: this.fb.control<IDateRangeValue>({ start: null, end: null }, { nonNullable: true }),
    includeFreeAssociations: this.fb.control<boolean>(true, { nonNullable: true }),
    includeDrafts: this.fb.control<boolean>(false, { nonNullable: true }),
  });

  constructor() {
    super();

    effect(() => {
      if (!this.open()) return;

      const range = this.initialDateRange();
      const hasPresetRange = Boolean(range?.start || range?.end);
      this.dossierFg.patchValue(
        {
          dateRange: {
            start: range?.start ?? null,
            end: range?.end ?? null,
          },
          includeFreeAssociations: true,
          includeDrafts: false,
        },
        { emitEvent: false }
      );
      this.activePreset.set(hasPresetRange ? null : "all");
      this.selectedEntryType.set(this.initialEntryType() ?? "ALL");
      this.errorMessage.set(null);
    });
  }

  hasInvalidDateRange(): boolean {
    const range = this.dossierFg.controls.dateRange.value;
    return Boolean(range.start && range.end && range.start > range.end);
  }

  onSelectPreset(preset: PeriodPreset): void {
    this.activePreset.set(preset);
    this.errorMessage.set(null);

    if (preset === "all") {
      this.dossierFg.controls.dateRange.setValue({ start: null, end: null });
      return;
    }

    const days = preset === "30d" ? 30 : 90;
    this.dossierFg.controls.dateRange.setValue(buildRecentRange(days));
  }

  onManualRangeChange(): void {
    const range = this.dossierFg.controls.dateRange.value;
    this.activePreset.set(!range.start && !range.end ? "all" : null);
    this.errorMessage.set(null);
  }

  onSelectEntryType(entryType: DossierEntryTypeOption): void {
    this.selectedEntryType.set(entryType);
  }

  onClose(): void {
    if (this.exporting()) return;

    this.errorMessage.set(null);
    this.open.set(false);
  }

  onGeneratePdf(): void {
    if (this.exporting() || this.hasInvalidDateRange()) return;

    const { dateRange, includeFreeAssociations, includeDrafts } = this.dossierFg.getRawValue();
    const selectedType = this.selectedEntryType();

    this.exporting.set(true);
    this.errorMessage.set(null);

    this.#exportService
      .exportDossierPdf$({
        startDate: dateRange.start,
        endDate: dateRange.end,
        includeFreeAssociations,
        includeDrafts,
        entryType: selectedType === "ALL" ? null : selectedType,
      })
      .pipe(
        finalize(() => this.exporting.set(false)),
        takeUntilDestroyed(this.#destroyRef)
      )
      .subscribe({
        next: (filename) => {
          this.messageService.showSuccessMessage(this.#transloco.translate("export.dossier.success"));
          this.exported.emit(filename);
          this.open.set(false);
        },
        error: () => {
          const message = this.#transloco.translate("export.dossier.error");
          this.errorMessage.set(message);
          this.messageService.showErrorMessage(message);
        },
      });
  }
}
