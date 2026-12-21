import { Component, DestroyRef, inject, input, OnInit, output, signal } from "@angular/core";
import { takeUntilDestroyed } from "@angular/core/rxjs-interop";
import { ReactiveFormsModule, Validators } from "@angular/forms";
import { TranslocoPipe, TranslocoService } from "@jsverse/transloco";
import { finalize } from "rxjs";
import { BaseComponent } from "../../../../shared/base.component";
import { FormGroupOf } from "../../../../shared/types/form-group-of.type";
import { InputTextComponent, TextareaEditorialComponent } from "../../../../shared/ui";
import { CustomValidators } from "../../../../shared/utils/custom-validators.util";
import { ISymbolCategoryDto } from "../models/symbol-category-dto";
import { ISymbolCategoryForm } from "../models/symbol-category-form";
import { SymbolCategoryService } from "../symbol-category.service";

@Component({
  selector: "oneiros-symbol-category-form",
  standalone: true,
  imports: [ReactiveFormsModule, TranslocoPipe, InputTextComponent, TextareaEditorialComponent],
  template: `
    <form class="grid gap-4" [formGroup]="symbolCategoryFg" (ngSubmit)="onSubmit()">
      <oneiros-input-text
        inputId="category-name"
        formControlName="name"
        [maxLength]="80"
        [label]="'taxonomy.categories.name' | transloco"
        [placeholder]="'taxonomy.categories.namePlaceholder' | transloco"
        [error]="errorHandler.showErrorMessageForKey(symbolCategoryFg, 'name')"
        [required]="true" />

      <oneiros-textarea-editorial
        inputId="category-description"
        formControlName="description"
        [minRows]="3"
        [maxLength]="255"
        [showCounter]="true"
        [label]="'taxonomy.categories.description' | transloco"
        [placeholder]="'taxonomy.categories.descriptionPlaceholder' | transloco"
        [error]="errorHandler.showErrorMessageForKey(symbolCategoryFg, 'description')" />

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
export class SymbolCategoryFormComponent extends BaseComponent implements OnInit {
  loading = signal<boolean>(false);

  categoryToEdit = input<ISymbolCategoryDto | null>(null);
  emitCloseModal = output<void>();
  emitCloseModalAfterSuccess = output<boolean>();
  saved = output<ISymbolCategoryDto>();

  readonly #symbolCategoryService = inject(SymbolCategoryService);
  readonly #transloco = inject(TranslocoService);
  readonly #destroyRef = inject(DestroyRef);

  symbolCategoryFg = this.fb.group<FormGroupOf<ISymbolCategoryForm>>({
    name: this.fb.control(null, [CustomValidators.notBlank, Validators.maxLength(80)]),
    description: this.fb.control(null, Validators.maxLength(255)),
  });

  ngOnInit(): void {
    this.#setupInitialValue();
  }

  onCancel(): void {
    this.emitCloseModal.emit();
  }

  onSubmit(): void {
    if (this.symbolCategoryFg.invalid) return this.symbolCategoryFg.markAllAsTouched();
    if (this.loading()) return;

    this.loading.set(true);

    const raw = this.symbolCategoryFg.getRawValue() as ISymbolCategoryForm;
    const payload: ISymbolCategoryForm = {
      name: raw.name.trim(),
      description: raw.description?.trim() ? raw.description.trim() : null,
    };

    const editing = this.categoryToEdit();
    const request$ = editing
      ? this.#symbolCategoryService.update$(editing.id, payload)
      : this.#symbolCategoryService.create$(payload);

    request$
      .pipe(
        finalize(() => this.loading.set(false)),
        takeUntilDestroyed(this.#destroyRef)
      )
      .subscribe({
        next: (res) => {
          const messageKey = editing ? "taxonomy.categories.updated" : "taxonomy.categories.created";
          this.messageService.showSuccessMessage(this.#transloco.translate(messageKey));
          this.saved.emit(res);
          this.emitCloseModalAfterSuccess.emit(true);
        },
        error: (error) => this.errorHandler.handleError(error),
      });
  }

  #setupInitialValue(): void {
    const editing = this.categoryToEdit();
    if (!editing) return;

    this.symbolCategoryFg.patchValue({
      name: editing.name,
      description: editing.description,
    });
  }
}
