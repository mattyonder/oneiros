import { NgClass } from "@angular/common";
import { Component, DestroyRef, inject, input, OnInit, output, signal } from "@angular/core";
import { takeUntilDestroyed } from "@angular/core/rxjs-interop";
import { ReactiveFormsModule, Validators } from "@angular/forms";
import { TranslocoPipe, TranslocoService } from "@jsverse/transloco";
import { finalize } from "rxjs";
import { BaseComponent } from "../../../../shared/base.component";
import { FormGroupOf } from "../../../../shared/types/form-group-of.type";
import { CustomValidators } from "../../../../shared/utils/custom-validators.util";
import { ISymbolCategoryDto } from "../models/symbol-category-dto";
import { ISymbolCategoryForm } from "../models/symbol-category-form";
import { SymbolCategoryService } from "../symbol-category.service";

@Component({
  selector: "oneiros-symbol-category-form",
  standalone: true,
  imports: [NgClass, ReactiveFormsModule, TranslocoPipe],
  template: `
    <form class="grid gap-4" [formGroup]="symbolCategoryFg" (ngSubmit)="onSubmit()">
      <div class="flex flex-col gap-1.5">
        <label class="text-sm font-medium text-slate-200" for="category-name">
          {{ "taxonomy.categories.name" | transloco }}
        </label>
        <input
          id="category-name"
          type="text"
          formControlName="name"
          class="w-full rounded-lg border bg-slate-950 px-3.5 py-2.5 text-sm text-slate-100 placeholder:text-slate-500 focus:outline-none focus:ring-2 focus:ring-indigo-500"
          [ngClass]="{
            'border-rose-500': !!errorHandler.showErrorMessageForKey(symbolCategoryFg, 'name'),
            'border-slate-700': !errorHandler.showErrorMessageForKey(symbolCategoryFg, 'name'),
          }"
          [placeholder]="'taxonomy.categories.namePlaceholder' | transloco" />
        @if (errorHandler.showErrorMessageForKey(symbolCategoryFg, "name"); as nameError) {
          <span class="text-xs text-rose-400" role="alert">{{ nameError }}</span>
        }
      </div>

      <div class="flex flex-col gap-1.5">
        <label class="text-sm font-medium text-slate-200" for="category-description">
          {{ "taxonomy.categories.description" | transloco }}
        </label>
        <textarea
          id="category-description"
          rows="3"
          formControlName="description"
          class="w-full rounded-lg border bg-slate-950 px-3.5 py-2.5 text-sm text-slate-100 placeholder:text-slate-500 focus:outline-none focus:ring-2 focus:ring-indigo-500"
          [ngClass]="{
            'border-rose-500': !!errorHandler.showErrorMessageForKey(symbolCategoryFg, 'description'),
            'border-slate-700': !errorHandler.showErrorMessageForKey(symbolCategoryFg, 'description'),
          }"
          [placeholder]="'taxonomy.categories.descriptionPlaceholder' | transloco"></textarea>
        @if (errorHandler.showErrorMessageForKey(symbolCategoryFg, "description"); as descriptionError) {
          <span class="text-xs text-rose-400" role="alert">{{ descriptionError }}</span>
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
