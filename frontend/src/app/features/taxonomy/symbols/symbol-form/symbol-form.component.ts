import { Component, computed, DestroyRef, inject, input, OnInit, output, signal } from "@angular/core";
import { takeUntilDestroyed } from "@angular/core/rxjs-interop";
import { ReactiveFormsModule, Validators } from "@angular/forms";
import { TranslocoPipe, TranslocoService } from "@jsverse/transloco";
import { finalize } from "rxjs";
import { BaseComponent } from "../../../../shared/base.component";
import { FormGroupOf } from "../../../../shared/types/form-group-of.type";
import {
  InputTextComponent,
  ISelectOption,
  SelectDropdownComponent,
  TextareaEditorialComponent,
} from "../../../../shared/ui";
import { CustomValidators } from "../../../../shared/utils/custom-validators.util";
import { ISymbolCategoryDto } from "../../symbol-categories/models/symbol-category-dto";
import { ISymbolDto } from "../models/symbol-dto";
import { ISymbolForm } from "../models/symbol-form";
import { SymbolService } from "../symbol.service";

@Component({
  selector: "oneiros-symbol-form",
  standalone: true,
  imports: [
    ReactiveFormsModule,
    TranslocoPipe,
    InputTextComponent,
    SelectDropdownComponent,
    TextareaEditorialComponent,
  ],
  template: `
    <form class="grid gap-4" [formGroup]="symbolFg" (ngSubmit)="onSubmit()">
      <oneiros-input-text
        inputId="symbol-name"
        formControlName="name"
        [maxLength]="100"
        [label]="'taxonomy.symbol.name' | transloco"
        [placeholder]="'taxonomy.symbol.namePlaceholder' | transloco"
        [error]="errorHandler.showErrorMessageForKey(symbolFg, 'name')"
        [required]="true" />

      <div class="flex flex-col gap-1">
        <oneiros-select-dropdown
          inputId="symbol-category"
          formControlName="categoryId"
          [label]="'taxonomy.symbol.category' | transloco"
          [placeholder]="'taxonomy.symbol.selectCategory' | transloco"
          [options]="categoryOptions()"
          [searchable]="true"
          [required]="true"
          [error]="errorHandler.showErrorMessageForKey(symbolFg, 'categoryId')" />
        @if (categories().length === 0) {
          <span class="text-xs text-status-warning">{{ "taxonomy.symbol.noCategoriesHint" | transloco }}</span>
        }
      </div>

      <oneiros-textarea-editorial
        inputId="symbol-notes"
        formControlName="personalNotes"
        [minRows]="4"
        [autoResize]="true"
        [label]="'taxonomy.symbol.personalNotes' | transloco"
        [placeholder]="'taxonomy.symbol.personalNotesPlaceholder' | transloco" />

      <div class="mt-2 flex items-center justify-end gap-2.5">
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
export class SymbolFormComponent extends BaseComponent implements OnInit {
  loading = signal<boolean>(false);

  categories = input.required<ISymbolCategoryDto[]>();
  symbolToEdit = input<ISymbolDto | null>(null);
  initialName = input<string | null>(null);
  emitCloseModal = output<void>();
  emitCloseModalAfterSuccess = output<boolean>();
  saved = output<ISymbolDto>();

  categoryOptions = computed<ISelectOption<string>[]>(() =>
    this.categories().map((category) => ({
      value: category.id,
      label: category.name,
    }))
  );

  readonly #symbolService = inject(SymbolService);
  readonly #transloco = inject(TranslocoService);
  readonly #destroyRef = inject(DestroyRef);

  symbolFg = this.fb.group<FormGroupOf<ISymbolForm>>({
    categoryId: this.fb.control(null, Validators.required),
    name: this.fb.control(null, [CustomValidators.notBlank, Validators.maxLength(100)]),
    personalNotes: this.fb.control(null),
  });

  ngOnInit(): void {
    this.#setupInitialValue();
  }

  onCancel(): void {
    this.emitCloseModal.emit();
  }

  onSubmit(): void {
    if (this.symbolFg.invalid) return this.symbolFg.markAllAsTouched();
    if (this.loading()) return;

    this.loading.set(true);

    const raw = this.symbolFg.getRawValue() as ISymbolForm;
    const payload: ISymbolForm = {
      categoryId: raw.categoryId,
      name: raw.name.trim(),
      personalNotes: raw.personalNotes?.trim() ? raw.personalNotes.trim() : null,
    };

    const editing = this.symbolToEdit();
    const request$ = editing ? this.#symbolService.update$(editing.id, payload) : this.#symbolService.create$(payload);

    request$
      .pipe(
        finalize(() => this.loading.set(false)),
        takeUntilDestroyed(this.#destroyRef)
      )
      .subscribe({
        next: (res) => {
          const messageKey = editing ? "taxonomy.symbol.updated" : "taxonomy.symbol.created";
          this.messageService.showSuccessMessage(this.#transloco.translate(messageKey));
          this.saved.emit(res);
          this.emitCloseModalAfterSuccess.emit(true);
        },
        error: (error) => this.errorHandler.handleError(error),
      });
  }

  #setupInitialValue(): void {
    const editing = this.symbolToEdit();
    if (editing) {
      this.symbolFg.patchValue({
        categoryId: editing.categoryId,
        name: editing.name,
        personalNotes: editing.personalNotes,
      });
      return;
    }

    const suggestedName = this.initialName()?.trim();
    if (suggestedName) {
      this.symbolFg.patchValue({
        name: suggestedName,
      });
    }
  }
}
